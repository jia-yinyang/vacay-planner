const http = require("http");
const next = require("next");

const hostname = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 3800);

const rawMaxMem = Number(process.env.MAX_MEMORY_MB ?? 256);
const MAX_MEMORY_MB = Number.isFinite(rawMaxMem)
  ? Math.min(1024, Math.max(100, rawMaxMem))
  : 256;

const rawIdleMin = Number(process.env.IDLE_TIMEOUT_MIN ?? 15);
const IDLE_TIMEOUT_MIN =
  Number.isFinite(rawIdleMin) && rawIdleMin >= 0 ? rawIdleMin : 15;

const DISABLE_WATCHDOG = process.env.DISABLE_WATCHDOG === "1";

const app = next({
  dev: false,
  hostname,
  port,
  dir: __dirname,
});
const handle = app.getRequestHandler();

let lastActivity = Date.now();
let overLimitStreak = 0;
let shuttingDown = false;
let watchdogTimer = null;
const sockets = new Set();

function getStatusPayload() {
  const mem = process.memoryUsage();
  return {
    ok: true,
    pid: process.pid,
    rssMB: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
    heapUsedMB: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
    maxMemoryMB: MAX_MEMORY_MB,
    idleSeconds: Math.floor((Date.now() - lastActivity) / 1000),
    idleTimeoutMin: IDLE_TIMEOUT_MIN,
    uptimeSeconds: Math.floor(process.uptime()),
  };
}

app.prepare().then(() => {
  const server = http.createServer(async (req, res) => {
    const reqUrl = (req.url || "").split("?")[0];

    if (req.method === "GET" && reqUrl === "/__status") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify(getStatusPayload()));
      return;
    }

    if (req.method === "POST" && reqUrl === "/__shutdown") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ ok: true, shuttingDown: true }));
      setImmediate(() => shutdown(server, 0));
      return;
    }

    lastActivity = Date.now();

    try {
      await handle(req, res);
    } catch (err) {
      console.error("[server] Request error:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    }
  });

  server.keepAliveTimeout = 15_000;
  server.headersTimeout = 20_000;

  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => {
      sockets.delete(socket);
    });
  });

  if (!DISABLE_WATCHDOG) {
    watchdogTimer = setInterval(() => {
      const mem = process.memoryUsage();
      const rssMB = mem.rss / (1024 * 1024);

      if (rssMB > MAX_MEMORY_MB) {
        overLimitStreak += 1;
        if (overLimitStreak >= 3) {
          console.log(
            `[server] Memory limit (${MAX_MEMORY_MB} MB) exceeded (${rssMB.toFixed(1)} MB). Shutting down cleanly.`
          );
          shutdown(server, 0);
          return;
        }
      } else {
        overLimitStreak = 0;
      }

      if (IDLE_TIMEOUT_MIN > 0) {
        const idleMs = Date.now() - lastActivity;
        if (idleMs >= IDLE_TIMEOUT_MIN * 60_000) {
          console.log(
            `[server] Idle for ${IDLE_TIMEOUT_MIN}m. Shutting down to save memory.`
          );
          shutdown(server, 0);
        }
      }
    }, 10_000);
    watchdogTimer.unref();
  }

  server.listen(port, hostname, () => {
    console.log(
      `Voyage production server listening on http://${hostname}:${port} (maxMem=${MAX_MEMORY_MB}MB, idle=${IDLE_TIMEOUT_MIN || "off"}m)`
    );
  });

  process.on("SIGINT", () => shutdown(server, 0));
  process.on("SIGTERM", () => shutdown(server, 0));
});

function shutdown(server, code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (watchdogTimer) {
    clearInterval(watchdogTimer);
    watchdogTimer = null;
  }
  for (const socket of sockets) {
    try {
      socket.destroy();
    } catch {}
  }
  sockets.clear();
  server.close(() => {
    process.exit(code);
  });
  setTimeout(() => process.exit(code), 2000).unref();
}
