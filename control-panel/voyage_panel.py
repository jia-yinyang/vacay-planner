import atexit
from collections import deque
import ctypes
import json
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import tkinter as tk
from tkinter import scrolledtext
import urllib.error
import urllib.request
import webbrowser

# ─── Paths & Constants ───────────────────────────────────────────────────────
PANEL_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(PANEL_DIR, ".."))
ICON_PATH = os.path.join(PANEL_DIR, "voyage.ico")
LOG_FILE = os.path.join(PANEL_DIR, "panel.log")
SETTINGS_PATH = os.path.join(PANEL_DIR, "settings.json")
BUILD_ID_PATH = os.path.join(PROJECT_DIR, ".next", "BUILD_ID")

APP_PORT = 3800
COLLAB_PORT = 3801
APP_URL = f"http://127.0.0.1:{APP_PORT}"
STATUS_URL = f"{APP_URL}/__status"
SHUTDOWN_URL = f"{APP_URL}/__shutdown"

CREATE_NO_WINDOW = 0x08000000
BELOW_NORMAL_PRIORITY_CLASS = 0x00004000
WIN_SPAWN_FLAGS = CREATE_NO_WINDOW | BELOW_NORMAL_PRIORITY_CLASS

STATUS_POLL_MS = 5000
LOG_POLL_MS = 250
MAX_LOG_LINES = 200

MEMORY_OPTIONS = [128, 256, 384, 512, 768, 1024]
IDLE_OPTIONS = [
    ("Off", 0),
    ("5 min", 5),
    ("15 min", 15),
    ("30 min", 30),
]

DEFAULT_SETTINGS = {
    "memory_limit_mb": 256,
    "idle_timeout_min": 15,
    "enable_collab": False,
    "stop_on_exit": True,
    "bg_checks_enabled": True,
}

# ─── Theme Tokens (Matching Voyage Dark UI) ──────────────────────────────────
BG = "#0e0e0d"
SURFACE = "#161614"
SURFACE_HOVER = "#1e1d1a"
BORDER = "#292723"
TEXT = "#f4f1ea"
MUTED = "#9a958b"
ACCENT = "#d97745"
ACCENT_HOVER = "#c46535"
EMERALD = "#6ca67c"
EMERALD_BG = "#142219"
ROSE = "#c47a8a"
ROSE_BG = "#26161a"
AMBER = "#d4a259"

WINDOW_TITLE = "Voyage Control Panel"
COLLAPSED_W = 460
COLLAPSED_H = 448
EXPANDED_H = 610

_MUTEX_HANDLE = None


def acquire_single_instance_or_focus():
    """Ensure only one Control Panel window runs at a time on Windows."""
    global _MUTEX_HANDLE
    if sys.platform != "win32":
        return True
    try:
        kernel32 = ctypes.windll.kernel32
        user32 = ctypes.windll.user32
        _MUTEX_HANDLE = kernel32.CreateMutexW(
            None, False, "Local\\VoyageControlPanelSingleInstance"
        )
        last_err = kernel32.GetLastError()
        if last_err == 183:  # ERROR_ALREADY_EXISTS
            hwnd = user32.FindWindowW(None, WINDOW_TITLE)
            if hwnd:
                user32.ShowWindow(hwnd, 9)  # SW_RESTORE
                user32.SetForegroundWindow(hwnd)
            return False
    except Exception:
        pass
    return True


def setup_windows_shell():
    if sys.platform != "win32":
        return
    try:
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
            "Voyage.ControlPanel.1"
        )
    except Exception:
        pass
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(1)
    except Exception:
        try:
            ctypes.windll.user32.SetProcessDPIAware()
        except Exception:
            pass


def load_settings():
    data = dict(DEFAULT_SETTINGS)
    try:
        if os.path.isfile(SETTINGS_PATH):
            with open(SETTINGS_PATH, "r", encoding="utf-8") as f:
                loaded = json.load(f)
            if isinstance(loaded, dict):
                mem = loaded.get("memory_limit_mb")
                if isinstance(mem, int) and 100 <= mem <= 1024:
                    data["memory_limit_mb"] = mem
                idle = loaded.get("idle_timeout_min")
                if isinstance(idle, int) and idle >= 0:
                    data["idle_timeout_min"] = idle
                for key in ("enable_collab", "stop_on_exit", "bg_checks_enabled"):
                    if isinstance(loaded.get(key), bool):
                        data[key] = loaded[key]
    except Exception:
        pass
    return data


def save_settings(settings):
    try:
        os.makedirs(PANEL_DIR, exist_ok=True)
        with open(SETTINGS_PATH, "w", encoding="utf-8") as f:
            json.dump(settings, f, indent=2)
    except Exception:
        pass


def is_port_open(port, host="127.0.0.1", timeout=0.25):
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def fetch_app_status(timeout=0.4):
    """Query the lightweight /__status JSON endpoint without spawning subprocesses."""
    try:
        req = urllib.request.Request(STATUS_URL, method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status == 200:
                payload = json.loads(resp.read().decode("utf-8"))
                return True, payload
    except (urllib.error.URLError, TimeoutError, ValueError, OSError):
        pass
    if is_port_open(APP_PORT, timeout=0.2):
        return True, None
    return False, None


def find_node_exe():
    return shutil.which("node") or shutil.which("node.exe")


def find_npm_cmd():
    return shutil.which("npm.cmd") or shutil.which("npm")


def find_app_browser():
    """Find Microsoft Edge or Google Chrome executable for --app mode."""
    candidates = [
        shutil.which("msedge"),
        shutil.which("chrome"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe"),
    ]
    for path in candidates:
        if path and os.path.isfile(path):
            return path
    return None


def kill_port_listeners(ports):
    """Fallback cleanup: terminate any Windows processes listening on the given TCP ports."""
    if sys.platform != "win32":
        return
    try:
        out = subprocess.check_output(
            ["netstat", "-aon"],
            creationflags=CREATE_NO_WINDOW,
            text=True,
            stderr=subprocess.DEVNULL,
        )
        pids = set()
        for line in out.splitlines():
            parts = line.split()
            if len(parts) >= 5 and parts[3] == "LISTENING":
                local_addr = parts[1]
                for p in ports:
                    if local_addr.endswith(f":{p}"):
                        try:
                            pid = int(parts[4])
                            if pid > 0:
                                pids.add(pid)
                        except ValueError:
                            pass
        for pid in pids:
            subprocess.run(
                ["taskkill", "/PID", str(pid), "/T", "/F"],
                creationflags=CREATE_NO_WINDOW,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
    except Exception:
        pass


class FlatButton(tk.Label):
    """Crisp flat dark-mode button with 1px border and hover state."""

    def __init__(
        self,
        parent,
        text,
        command,
        bg=SURFACE_HOVER,
        hover_bg="#262c3d",
        fg=TEXT,
        border=BORDER,
        font=("Segoe UI", 9, "bold"),
        padx=12,
        pady=7,
        **kwargs,
    ):
        super().__init__(
            parent,
            text=text,
            bg=bg,
            fg=fg,
            font=font,
            padx=padx,
            pady=pady,
            cursor="hand2",
            highlightthickness=1,
            highlightbackground=border,
            highlightcolor=border,
            **kwargs,
        )
        self._bg = bg
        self._hover_bg = hover_bg
        self._fg = fg
        self._border = border
        self._command = command
        self._enabled = True

        self.bind("<Enter>", self._on_enter)
        self.bind("<Leave>", self._on_leave)
        self.bind("<Button-1>", self._on_click)

    def _on_enter(self, _):
        if self._enabled:
            self.configure(bg=self._hover_bg)

    def _on_leave(self, _):
        self.configure(bg=self._bg)

    def _on_click(self, _):
        if self._enabled and self._command:
            self._command()

    def set_enabled(self, enabled):
        self._enabled = enabled
        self.configure(
            cursor="hand2" if enabled else "arrow",
            fg=self._fg if enabled else MUTED,
        )

    def set_style(self, text=None, bg=None, hover_bg=None, fg=None, border=None):
        if text is not None:
            self.configure(text=text)
        if bg is not None:
            self._bg = bg
            self.configure(bg=bg)
        if hover_bg is not None:
            self._hover_bg = hover_bg
        if fg is not None:
            self._fg = fg
            self.configure(fg=fg)
        if border is not None:
            self._border = border
            self.configure(highlightbackground=border, highlightcolor=border)


class VoyageControlPanel:
    def __init__(self, root):
        self.root = root
        self.root.title(WINDOW_TITLE)
        self.root.configure(bg=BG)
        self.root.resizable(False, False)

        if os.path.isfile(ICON_PATH):
            try:
                self.root.iconbitmap(ICON_PATH)
            except Exception:
                pass

        self.settings = load_settings()
        self.next_proc = None
        self.collab_proc = None

        self._log_buffer = deque(maxlen=MAX_LOG_LINES)
        self._log_lock = threading.Lock()
        self._log_dirty = False
        self._log_timer = None
        self._status_timer = None
        self._status_inflight = False

        self.logs_visible = False
        self.is_starting = False
        self.is_building = False
        self._is_mapped = True
        self._closing = False

        self.mem_var = tk.StringVar(value=f"{self.settings['memory_limit_mb']} MB")
        idle_label = next(
            (lbl for lbl, val in IDLE_OPTIONS if val == self.settings["idle_timeout_min"]),
            "15 min",
        )
        self.idle_var = tk.StringVar(value=idle_label)
        self.collab_var = tk.BooleanVar(value=self.settings["enable_collab"])
        self.stop_on_exit_var = tk.BooleanVar(value=self.settings["stop_on_exit"])
        self.bg_checks_enabled = self.settings["bg_checks_enabled"]

        self._build_ui()
        self._center_window(COLLAPSED_W, COLLAPSED_H)
        self._update_checks_ui()
        self.refresh_status_once()

        if self.bg_checks_enabled:
            self._schedule_status_poll()

        self.root.bind("<Unmap>", self._on_unmap)
        self.root.bind("<Map>", self._on_map)
        self.root.protocol("WM_DELETE_WINDOW", self._on_close)
        atexit.register(self._atexit_cleanup)

    def _center_window(self, width, height):
        self.root.update_idletasks()
        sw = self.root.winfo_screenwidth()
        sh = self.root.winfo_screenheight()
        x = (sw - width) // 2
        y = (sh - height) // 2
        self.root.geometry(f"{width}x{height}+{x}+{y}")

    def _style_option_menu(self, menu_widget):
        menu_widget.configure(
            bg=SURFACE_HOVER,
            fg=TEXT,
            activebackground="#262c3d",
            activeforeground=TEXT,
            highlightthickness=1,
            highlightbackground=BORDER,
            bd=0,
            relief="flat",
            font=("Segoe UI", 8, "bold"),
            cursor="hand2",
        )
        menu_widget["menu"].configure(
            bg=SURFACE,
            fg=TEXT,
            activebackground=ACCENT,
            activeforeground="#ffffff",
            bd=0,
            font=("Segoe UI", 8),
        )

    def _build_ui(self):
        container = tk.Frame(self.root, bg=BG, padx=18, pady=14)
        container.pack(fill="both", expand=True)

        # ── Header ──
        header = tk.Frame(container, bg=BG)
        header.pack(fill="x", pady=(0, 10))

        title_col = tk.Frame(header, bg=BG)
        title_col.pack(side="left")

        tk.Label(
            title_col,
            text="Voyage Control Panel",
            bg=BG,
            fg=TEXT,
            font=("Segoe UI", 13, "bold"),
        ).pack(anchor="w")

        tk.Label(
            title_col,
            text=f"Production Mode  •  {APP_URL}",
            bg=BG,
            fg=MUTED,
            font=("Segoe UI", 8),
        ).pack(anchor="w", pady=(1, 0))

        self.overall_badge = tk.Label(
            header,
            text="CHECKING",
            bg=SURFACE,
            fg=MUTED,
            font=("Segoe UI", 8, "bold"),
            padx=9,
            pady=4,
            highlightthickness=1,
            highlightbackground=BORDER,
        )
        self.overall_badge.pack(side="right", anchor="center")

        # ── Service Status Card ──
        status_card = tk.Frame(
            container,
            bg=SURFACE,
            padx=12,
            pady=10,
            highlightthickness=1,
            highlightbackground=BORDER,
        )
        status_card.pack(fill="x", pady=(0, 10))

        self.app_dot, self.app_status_lbl = self._make_status_row(
            status_card, "Next.js App", f"127.0.0.1:{APP_PORT}"
        )
        tk.Frame(status_card, bg=BORDER, height=1).pack(fill="x", pady=7)
        self.collab_dot, self.collab_status_lbl = self._make_status_row(
            status_card, "Collab Sync", f"ws://127.0.0.1:{COLLAB_PORT}"
        )

        # ── Resource Limits & Background Checks Card ──
        limits_card = tk.Frame(
            container,
            bg=SURFACE,
            padx=12,
            pady=10,
            highlightthickness=1,
            highlightbackground=BORDER,
        )
        limits_card.pack(fill="x", pady=(0, 10))

        # Row 1: Memory limit & Idle auto-stop
        row1 = tk.Frame(limits_card, bg=SURFACE)
        row1.pack(fill="x", pady=(0, 8))

        mem_col = tk.Frame(row1, bg=SURFACE)
        mem_col.pack(side="left", fill="x", expand=True)
        tk.Label(
            mem_col, text="Memory Limit", bg=SURFACE, fg=MUTED, font=("Segoe UI", 8)
        ).pack(anchor="w", pady=(0, 2))
        mem_menu = tk.OptionMenu(
            mem_col,
            self.mem_var,
            *[f"{m} MB" for m in MEMORY_OPTIONS],
            command=self._on_memory_change,
        )
        self._style_option_menu(mem_menu)
        mem_menu.pack(fill="x", padx=(0, 6))

        idle_col = tk.Frame(row1, bg=SURFACE)
        idle_col.pack(side="left", fill="x", expand=True)
        tk.Label(
            idle_col, text="Idle Auto-Stop", bg=SURFACE, fg=MUTED, font=("Segoe UI", 8)
        ).pack(anchor="w", pady=(0, 2))
        idle_menu = tk.OptionMenu(
            idle_col,
            self.idle_var,
            *[lbl for lbl, _ in IDLE_OPTIONS],
            command=self._on_idle_change,
        )
        self._style_option_menu(idle_menu)
        idle_menu.pack(fill="x", padx=(6, 0))

        # Row 2: Background Checks toggle + Refresh + Checkboxes
        row2 = tk.Frame(limits_card, bg=SURFACE)
        row2.pack(fill="x", pady=(0, 6))

        self.checks_btn = FlatButton(
            row2,
            text="Stop Checks",
            command=self.toggle_bg_checks,
            bg=SURFACE_HOVER,
            hover_bg="#262c3d",
            fg=EMERALD,
            border=BORDER,
            font=("Segoe UI", 8, "bold"),
            padx=10,
            pady=4,
        )
        self.checks_btn.pack(side="left")

        self.refresh_btn = FlatButton(
            row2,
            text="Refresh",
            command=self.manual_refresh,
            bg=SURFACE_HOVER,
            hover_bg="#262c3d",
            fg=TEXT,
            border=BORDER,
            font=("Segoe UI", 8, "bold"),
            padx=10,
            pady=4,
        )
        self.refresh_btn.pack(side="left", padx=(6, 0))

        self.checks_hint_lbl = tk.Label(
            row2,
            text="Checks: 5s",
            bg=SURFACE,
            fg=MUTED,
            font=("Segoe UI", 8),
        )
        self.checks_hint_lbl.pack(side="right")

        # Row 3: Collab & Stop on exit toggles
        row3 = tk.Frame(limits_card, bg=SURFACE)
        row3.pack(fill="x")

        tk.Checkbutton(
            row3,
            text="Enable Collab Sync (:3801)",
            variable=self.collab_var,
            command=self._on_toggle_setting,
            bg=SURFACE,
            fg=MUTED,
            activebackground=SURFACE,
            activeforeground=TEXT,
            selectcolor=BG,
            font=("Segoe UI", 8),
            bd=0,
            highlightthickness=0,
            cursor="hand2",
        ).pack(side="left")

        tk.Checkbutton(
            row3,
            text="Stop on close",
            variable=self.stop_on_exit_var,
            command=self._on_toggle_setting,
            bg=SURFACE,
            fg=MUTED,
            activebackground=SURFACE,
            activeforeground=TEXT,
            selectcolor=BG,
            font=("Segoe UI", 8),
            bd=0,
            highlightthickness=0,
            cursor="hand2",
        ).pack(side="right")

        # ── Primary Server Action ──
        server_row = tk.Frame(container, bg=BG)
        server_row.pack(fill="x", pady=(0, 8))

        self.server_btn = FlatButton(
            server_row,
            text="Start Server",
            command=self.toggle_server,
            bg=ACCENT,
            hover_bg=ACCENT_HOVER,
            fg="#0e0e0d",
            border="#e8956a",
            font=("Segoe UI", 10, "bold"),
            pady=8,
        )
        self.server_btn.pack(side="left", fill="x", expand=True)

        self.restart_btn = FlatButton(
            server_row,
            text="Restart",
            command=self.restart_server,
            bg=SURFACE,
            hover_bg=SURFACE_HOVER,
            fg=TEXT,
            border=BORDER,
            font=("Segoe UI", 9, "bold"),
            padx=12,
            pady=8,
        )
        self.restart_btn.pack(side="left", padx=(8, 0))

        # ── Launch Interface Buttons ──
        launch_row = tk.Frame(container, bg=BG)
        launch_row.pack(fill="x", pady=(0, 8))

        self.browser_btn = FlatButton(
            launch_row,
            text="Open in Browser",
            command=lambda: self.open_ui(app_mode=False),
            bg=SURFACE,
            hover_bg=SURFACE_HOVER,
            fg=TEXT,
            border=BORDER,
            font=("Segoe UI", 9, "bold"),
            pady=7,
        )
        self.browser_btn.pack(side="left", fill="x", expand=True)

        self.app_btn = FlatButton(
            launch_row,
            text="Open as App",
            command=lambda: self.open_ui(app_mode=True),
            bg=SURFACE,
            hover_bg=SURFACE_HOVER,
            fg=TEXT,
            border=BORDER,
            font=("Segoe UI", 9, "bold"),
            pady=7,
        )
        self.app_btn.pack(side="left", fill="x", expand=True, padx=(8, 0))

        # ── Footer Row: Status + Rebuild + Logs Toggle ──
        footer = tk.Frame(container, bg=BG)
        footer.pack(fill="x")

        self.message_lbl = tk.Label(
            footer,
            text="Ready.",
            bg=BG,
            fg=MUTED,
            font=("Segoe UI", 8),
            anchor="w",
        )
        self.message_lbl.pack(side="left", fill="x", expand=True)

        self.rebuild_lbl = tk.Label(
            footer,
            text="Rebuild",
            bg=BG,
            fg=MUTED,
            font=("Segoe UI", 8, "bold"),
            cursor="hand2",
            padx=8,
        )
        self.rebuild_lbl.pack(side="right")
        self.rebuild_lbl.bind("<Button-1>", lambda _: self.rebuild_app())
        self.rebuild_lbl.bind("<Enter>", lambda _: self.rebuild_lbl.configure(fg=TEXT))
        self.rebuild_lbl.bind("<Leave>", lambda _: self.rebuild_lbl.configure(fg=MUTED))

        self.logs_toggle = tk.Label(
            footer,
            text="Show Logs ▾",
            bg=BG,
            fg=MUTED,
            font=("Segoe UI", 8, "bold"),
            cursor="hand2",
        )
        self.logs_toggle.pack(side="right")
        self.logs_toggle.bind("<Button-1>", lambda _: self.toggle_logs())
        self.logs_toggle.bind("<Enter>", lambda _: self.logs_toggle.configure(fg=TEXT))
        self.logs_toggle.bind("<Leave>", lambda _: self.logs_toggle.configure(fg=MUTED))

        # ── Collapsible Logs Frame ──
        self.log_frame = tk.Frame(
            container,
            bg=SURFACE,
            highlightthickness=1,
            highlightbackground=BORDER,
        )
        self.log_text = scrolledtext.ScrolledText(
            self.log_frame,
            height=9,
            bg=SURFACE,
            fg=MUTED,
            font=("Consolas", 8),
            relief="flat",
            borderwidth=0,
            state="disabled",
            wrap="word",
        )
        self.log_text.pack(fill="both", expand=True, padx=6, pady=6)

    def _make_status_row(self, parent, name, endpoint):
        row = tk.Frame(parent, bg=SURFACE)
        row.pack(fill="x")

        dot = tk.Canvas(row, width=10, height=10, bg=SURFACE, highlightthickness=0)
        dot.pack(side="left", padx=(0, 8))
        dot.create_oval(1, 1, 9, 9, fill=MUTED, outline="", tags="dot")

        tk.Label(
            row,
            text=name,
            bg=SURFACE,
            fg=TEXT,
            font=("Segoe UI", 9, "bold"),
        ).pack(side="left")

        tk.Label(
            row,
            text=f"  {endpoint}",
            bg=SURFACE,
            fg=MUTED,
            font=("Consolas", 8),
        ).pack(side="left")

        lbl = tk.Label(
            row,
            text="Stopped",
            bg=SURFACE,
            fg=MUTED,
            font=("Segoe UI", 8, "bold"),
        )
        lbl.pack(side="right")
        return dot, lbl

    def _set_dot(self, canvas, color):
        canvas.itemconfig("dot", fill=color)

    def _persist_settings(self):
        self.settings["memory_limit_mb"] = int(self.mem_var.get().split()[0])
        self.settings["idle_timeout_min"] = next(
            (val for lbl, val in IDLE_OPTIONS if lbl == self.idle_var.get()), 15
        )
        self.settings["enable_collab"] = bool(self.collab_var.get())
        self.settings["stop_on_exit"] = bool(self.stop_on_exit_var.get())
        self.settings["bg_checks_enabled"] = bool(self.bg_checks_enabled)
        save_settings(self.settings)

    def _on_memory_change(self, _value):
        self._persist_settings()
        self.message_lbl.configure(
            text=f"Memory limit set to {self.settings['memory_limit_mb']} MB (applies on start/restart).",
            fg=MUTED,
        )

    def _on_idle_change(self, _value):
        self._persist_settings()
        idle = self.settings["idle_timeout_min"]
        msg = "Idle auto-stop disabled." if idle == 0 else f"Idle auto-stop set to {idle}m."
        self.message_lbl.configure(text=msg, fg=MUTED)

    def _on_toggle_setting(self):
        self._persist_settings()

    def _update_checks_ui(self):
        if self.bg_checks_enabled:
            self.checks_btn.set_style(
                text="Stop Checks",
                bg=SURFACE_HOVER,
                hover_bg="#262c3d",
                fg=EMERALD,
                border=BORDER,
            )
            self.checks_hint_lbl.configure(text="Checks: 5s", fg=MUTED)
        else:
            self.checks_btn.set_style(
                text="Start Checks",
                bg=ROSE_BG,
                hover_bg="#3f1a26",
                fg=ROSE,
                border="#6e2438",
            )
            self.checks_hint_lbl.configure(text="Checks: Paused", fg=AMBER)

    def toggle_bg_checks(self):
        self.bg_checks_enabled = not self.bg_checks_enabled
        self._persist_settings()
        self._update_checks_ui()

        if self.bg_checks_enabled:
            self.message_lbl.configure(text="Background checks resumed (every 5s).", fg=MUTED)
            self.refresh_status_once()
            self._schedule_status_poll()
        else:
            if self._status_timer is not None:
                try:
                    self.root.after_cancel(self._status_timer)
                except Exception:
                    pass
                self._status_timer = None
            self.message_lbl.configure(text="Background checks paused.", fg=AMBER)

    def manual_refresh(self):
        self.message_lbl.configure(text="Checking server status...", fg=MUTED)
        self.refresh_status_once()

    def _on_unmap(self, event):
        if event.widget is self.root:
            self._is_mapped = False
            if self._status_timer is not None:
                try:
                    self.root.after_cancel(self._status_timer)
                except Exception:
                    pass
                self._status_timer = None

    def _on_map(self, event):
        if event.widget is self.root and not self._is_mapped:
            self._is_mapped = True
            if self.bg_checks_enabled:
                self.refresh_status_once()
                self._schedule_status_poll()

    def _schedule_status_poll(self):
        if self._closing or not self.bg_checks_enabled or not self._is_mapped:
            return
        if self._status_timer is not None:
            try:
                self.root.after_cancel(self._status_timer)
            except Exception:
                pass
        self._status_timer = self.root.after(STATUS_POLL_MS, self._poll_status_tick)

    def _poll_status_tick(self):
        self._status_timer = None
        if self._closing or not self.bg_checks_enabled or not self._is_mapped:
            return
        self.refresh_status_once()
        self._schedule_status_poll()

    def refresh_status_once(self):
        if self._status_inflight or self._closing:
            return
        self._status_inflight = True
        collab_enabled = bool(self.collab_var.get())

        def worker():
            app_up, status_data = fetch_app_status()
            collab_up = False
            if collab_enabled or (self.collab_proc and self.collab_proc.poll() is None):
                collab_up = is_port_open(COLLAB_PORT, timeout=0.2)
            if not self._closing:
                self.root.after(
                    0, lambda: self._apply_status(app_up, status_data, collab_up)
                )

        threading.Thread(target=worker, daemon=True).start()

    def _apply_status(self, app_up, status_data, collab_up):
        self._status_inflight = False
        if self._closing:
            return

        limit_mb = self.settings["memory_limit_mb"]

        if app_up:
            self._set_dot(self.app_dot, EMERALD)
            if status_data and "rssMB" in status_data:
                rss = status_data["rssMB"]
                max_mb = status_data.get("maxMemoryMB", limit_mb)
                ratio = rss / max(1, max_mb)
                color = ROSE if ratio >= 0.9 else (AMBER if ratio >= 0.75 else EMERALD)
                self.app_status_lbl.configure(
                    text=f"Running • {rss:.0f} / {max_mb} MB", fg=color
                )
            else:
                self.app_status_lbl.configure(text="Running", fg=EMERALD)
        elif self.is_building:
            self._set_dot(self.app_dot, AMBER)
            self.app_status_lbl.configure(text="Building...", fg=AMBER)
        elif self.is_starting:
            self._set_dot(self.app_dot, AMBER)
            self.app_status_lbl.configure(text="Starting...", fg=AMBER)
        else:
            self._set_dot(self.app_dot, MUTED)
            self.app_status_lbl.configure(text="Stopped", fg=MUTED)

        if collab_up:
            self._set_dot(self.collab_dot, EMERALD)
            self.collab_status_lbl.configure(text="Running", fg=EMERALD)
        elif self.is_starting and self.collab_var.get():
            self._set_dot(self.collab_dot, AMBER)
            self.collab_status_lbl.configure(text="Starting...", fg=AMBER)
        elif not self.collab_var.get():
            self._set_dot(self.collab_dot, MUTED)
            self.collab_status_lbl.configure(text="Disabled", fg=MUTED)
        else:
            self._set_dot(self.collab_dot, MUTED)
            self.collab_status_lbl.configure(text="Stopped", fg=MUTED)

        if self.is_building:
            self.overall_badge.configure(
                text="BUILDING", bg=SURFACE, fg=AMBER, highlightbackground=BORDER
            )
            self.server_btn.set_style(
                text="Building...",
                bg=SURFACE_HOVER,
                hover_bg=SURFACE_HOVER,
                fg=AMBER,
                border=BORDER,
            )
            self.restart_btn.set_enabled(False)
        elif self.is_starting:
            self.overall_badge.configure(
                text="STARTING", bg=SURFACE, fg=AMBER, highlightbackground=BORDER
            )
            self.server_btn.set_style(
                text="Starting...",
                bg=SURFACE_HOVER,
                hover_bg=SURFACE_HOVER,
                fg=AMBER,
                border=BORDER,
            )
            self.restart_btn.set_enabled(False)
        elif app_up:
            self.overall_badge.configure(
                text="ONLINE", bg=EMERALD_BG, fg=EMERALD, highlightbackground="#1b4338"
            )
            self.server_btn.set_style(
                text="Stop Server",
                bg=ROSE_BG,
                hover_bg="#3f1a26",
                fg=ROSE,
                border="#6e2438",
            )
            self.restart_btn.set_enabled(True)
        elif collab_up:
            self.overall_badge.configure(
                text="PARTIAL", bg=SURFACE, fg=AMBER, highlightbackground=BORDER
            )
            self.server_btn.set_style(
                text="Stop Server",
                bg=ROSE_BG,
                hover_bg="#3f1a26",
                fg=ROSE,
                border="#6e2438",
            )
            self.restart_btn.set_enabled(True)
        else:
            self.overall_badge.configure(
                text="OFFLINE", bg=SURFACE, fg=MUTED, highlightbackground=BORDER
            )
            self.server_btn.set_style(
                text="Start Server",
                bg=ACCENT,
                hover_bg=ACCENT_HOVER,
                fg="#0e0e0d",
                border="#e8956a",
            )
            self.restart_btn.set_enabled(False)

    def _append_log(self, line):
        with self._log_lock:
            self._log_buffer.append(line)
            self._log_dirty = True

    def _poll_logs(self):
        if self._closing or not self.logs_visible:
            self._log_timer = None
            return
        lines_snapshot = None
        with self._log_lock:
            if self._log_dirty:
                lines_snapshot = list(self._log_buffer)
                self._log_dirty = False
        if lines_snapshot is not None:
            self.log_text.configure(state="normal")
            self.log_text.delete("1.0", "end")
            self.log_text.insert("end", "\n".join(lines_snapshot) + "\n")
            self.log_text.see("end")
            self.log_text.configure(state="disabled")
        self._log_timer = self.root.after(LOG_POLL_MS, self._poll_logs)

    def _stream_output(self, proc, prefix):
        try:
            if proc.stdout:
                for line in iter(proc.stdout.readline, ""):
                    if not line:
                        break
                    self._append_log(f"[{prefix}] {line.rstrip()}")
        except Exception:
            pass

    def _run_build_sync(self):
        npm_cmd = find_npm_cmd()
        if not npm_cmd:
            raise RuntimeError("npm was not found on PATH.")
        self.is_building = True
        self.root.after(
            0, lambda: self.message_lbl.configure(text="Building production bundle...", fg=AMBER)
        )
        self.root.after(0, self.refresh_status_once)
        self._append_log("[build] Running npm run build...")

        proc = subprocess.Popen(
            [npm_cmd, "run", "build"],
            cwd=PROJECT_DIR,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            creationflags=WIN_SPAWN_FLAGS,
        )
        self._stream_output(proc, "build")
        rc = proc.wait()
        self.is_building = False
        if rc != 0:
            raise RuntimeError(f"Production build failed (exit {rc}). Check Logs.")
        self._append_log("[build] Production build complete.")

    def _start_servers_async(self, on_ready=None):
        if self.is_starting or self.is_building:
            return
        self._persist_settings()
        self.is_starting = True
        limit_mb = self.settings["memory_limit_mb"]
        idle_min = self.settings["idle_timeout_min"]
        enable_collab = self.settings["enable_collab"]
        self.message_lbl.configure(
            text=f"Starting production server (cap {limit_mb} MB)...", fg=AMBER
        )
        self.refresh_status_once()

        def worker():
            try:
                node_exe = find_node_exe()
                if not node_exe:
                    raise RuntimeError("Node.js was not found on PATH.")

                if not os.path.isfile(BUILD_ID_PATH):
                    self._run_build_sync()

                env = os.environ.copy()
                env["NODE_ENV"] = "production"
                env["HOST"] = "127.0.0.1"
                env["PORT"] = str(APP_PORT)
                env["MAX_MEMORY_MB"] = str(limit_mb)
                env["IDLE_TIMEOUT_MIN"] = str(idle_min)

                heap_mb = max(96, int(limit_mb * 0.7))

                if not is_port_open(APP_PORT):
                    self._append_log(
                        f"[panel] Starting server.js (heap={heap_mb}MB, maxRSS={limit_mb}MB, idle={idle_min}m)..."
                    )
                    self.next_proc = subprocess.Popen(
                        [node_exe, f"--max-old-space-size={heap_mb}", "server.js"],
                        cwd=PROJECT_DIR,
                        env=env,
                        stdout=subprocess.PIPE,
                        stderr=subprocess.STDOUT,
                        text=True,
                        creationflags=WIN_SPAWN_FLAGS,
                    )
                    threading.Thread(
                        target=self._stream_output, args=(self.next_proc, "app"), daemon=True
                    ).start()

                if enable_collab and not is_port_open(COLLAB_PORT):
                    collab_heap = min(128, max(64, limit_mb // 4))
                    collab_env = os.environ.copy()
                    collab_env["HOST"] = "127.0.0.1"
                    collab_env["PORT"] = str(COLLAB_PORT)
                    collab_env["MAX_MEMORY_MB"] = str(min(128, limit_mb))
                    collab_env["IDLE_TIMEOUT_MIN"] = str(idle_min)
                    self._append_log(
                        f"[panel] Starting collab-server.js (heap={collab_heap}MB)..."
                    )
                    self.collab_proc = subprocess.Popen(
                        [node_exe, f"--max-old-space-size={collab_heap}", "collab-server.js"],
                        cwd=PROJECT_DIR,
                        env=collab_env,
                        stdout=subprocess.PIPE,
                        stderr=subprocess.STDOUT,
                        text=True,
                        creationflags=WIN_SPAWN_FLAGS,
                    )
                    threading.Thread(
                        target=self._stream_output, args=(self.collab_proc, "collab"), daemon=True
                    ).start()

                deadline = time.time() + 20
                while time.time() < deadline:
                    if is_port_open(APP_PORT):
                        break
                    if self.next_proc and self.next_proc.poll() is not None:
                        break
                    time.sleep(0.25)

                self.is_starting = False
                if is_port_open(APP_PORT):
                    self.root.after(0, self.refresh_status_once)
                    self.root.after(
                        0,
                        lambda: self.message_lbl.configure(
                            text=f"Ready at {APP_URL}", fg=EMERALD
                        ),
                    )
                    if on_ready:
                        self.root.after(0, on_ready)
                else:
                    self.root.after(0, self.refresh_status_once)
                    self.root.after(
                        0,
                        lambda: self.message_lbl.configure(
                            text="Server failed to start. Check Logs.", fg=ROSE
                        ),
                    )
            except Exception as exc:
                self.is_starting = False
                self.is_building = False
                self._append_log(f"[error] {exc}")
                self.root.after(0, self.refresh_status_once)
                self.root.after(
                    0, lambda err=str(exc): self.message_lbl.configure(text=err, fg=ROSE)
                )

        threading.Thread(target=worker, daemon=True).start()

    def _stop_servers_sync(self):
        self.is_starting = False
        # Try graceful HTTP shutdown first
        try:
            req = urllib.request.Request(SHUTDOWN_URL, data=b"", method="POST")
            urllib.request.urlopen(req, timeout=0.6).read()
            time.sleep(0.3)
        except Exception:
            pass

        for proc in (self.next_proc, self.collab_proc):
            if proc and proc.poll() is None:
                try:
                    proc.terminate()
                    proc.wait(timeout=1.5)
                except Exception:
                    if sys.platform == "win32":
                        subprocess.run(
                            ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                            creationflags=CREATE_NO_WINDOW,
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL,
                        )
        self.next_proc = None
        self.collab_proc = None

        if is_port_open(APP_PORT, timeout=0.15) or is_port_open(COLLAB_PORT, timeout=0.15):
            kill_port_listeners([APP_PORT, COLLAB_PORT])

    def toggle_server(self):
        if self.is_starting or self.is_building:
            return
        if is_port_open(APP_PORT) or is_port_open(COLLAB_PORT):
            self.message_lbl.configure(text="Stopping servers...", fg=MUTED)
            threading.Thread(target=self._stop_and_notify, daemon=True).start()
        else:
            self._start_servers_async()

    def _stop_and_notify(self):
        self._stop_servers_sync()
        self._append_log("[panel] Servers stopped.")
        if not self._closing:
            self.root.after(0, self.refresh_status_once)
            self.root.after(
                0, lambda: self.message_lbl.configure(text="Servers stopped.", fg=MUTED)
            )

    def restart_server(self):
        if self.is_starting or self.is_building:
            return
        self.message_lbl.configure(text="Restarting servers...", fg=AMBER)

        def worker():
            self._stop_servers_sync()
            time.sleep(0.35)
            self.root.after(0, self._start_servers_async)

        threading.Thread(target=worker, daemon=True).start()

    def rebuild_app(self):
        if self.is_starting or self.is_building:
            return
        was_running = is_port_open(APP_PORT)

        def worker():
            try:
                if was_running:
                    self._stop_servers_sync()
                self._run_build_sync()
                if was_running:
                    self.root.after(0, self._start_servers_async)
                else:
                    self.root.after(0, self.refresh_status_once)
                    self.root.after(
                        0,
                        lambda: self.message_lbl.configure(
                            text="Rebuild complete.", fg=EMERALD
                        ),
                    )
            except Exception as exc:
                self.is_building = False
                self._append_log(f"[error] {exc}")
                self.root.after(0, self.refresh_status_once)
                self.root.after(
                    0, lambda err=str(exc): self.message_lbl.configure(text=err, fg=ROSE)
                )

        threading.Thread(target=worker, daemon=True).start()

    def open_ui(self, app_mode=False):
        def launch():
            if app_mode:
                browser = find_app_browser()
                if browser:
                    try:
                        subprocess.Popen(
                            [browser, f"--app={APP_URL}"],
                            creationflags=CREATE_NO_WINDOW,
                        )
                        self.message_lbl.configure(text="Opened in app window.", fg=EMERALD)
                        return
                    except Exception as exc:
                        self._append_log(f"[panel] App mode fallback: {exc}")
            webbrowser.open(APP_URL)
            self.message_lbl.configure(text="Opened in default browser.", fg=EMERALD)

        if is_port_open(APP_PORT):
            launch()
        else:
            self._start_servers_async(on_ready=launch)

    def toggle_logs(self):
        self.logs_visible = not self.logs_visible
        if self.logs_visible:
            self.log_frame.pack(fill="both", expand=True, pady=(8, 0))
            self.logs_toggle.configure(text="Hide Logs ▴")
            self.root.geometry(f"{COLLAPSED_W}x{EXPANDED_H}")
            with self._log_lock:
                self._log_dirty = True
            self._poll_logs()
        else:
            if self._log_timer is not None:
                try:
                    self.root.after_cancel(self._log_timer)
                except Exception:
                    pass
                self._log_timer = None
            self.log_frame.pack_forget()
            self.logs_toggle.configure(text="Show Logs ▾")
            self.root.geometry(f"{COLLAPSED_W}x{COLLAPSED_H}")

    def _atexit_cleanup(self):
        if self.stop_on_exit_var.get():
            self._stop_servers_sync()

    def _on_close(self):
        self._closing = True
        for timer in (self._status_timer, self._log_timer):
            if timer is not None:
                try:
                    self.root.after_cancel(timer)
                except Exception:
                    pass
        self._persist_settings()
        if self.stop_on_exit_var.get():
            self._stop_servers_sync()
        self.root.destroy()


def main():
    if not acquire_single_instance_or_focus():
        return
    setup_windows_shell()
    root = tk.Tk()
    VoyageControlPanel(root)
    root.mainloop()


if __name__ == "__main__":
    try:
        main()
    except Exception:
        with open(LOG_FILE, "w", encoding="utf-8") as f:
            import traceback

            f.write(traceback.format_exc())
        raise
