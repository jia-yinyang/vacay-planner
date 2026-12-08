const { WebSocketServer } = require("ws");

const PORT = Number(process.env.PORT || 3801);
const HOST = process.env.HOST || "127.0.0.1";
const MAX_PAYLOAD_BYTES = 64 * 1024;
const MAX_ROOMS = 50;
const MAX_CLIENTS_PER_ROOM = 50;
const HEARTBEAT_INTERVAL_MS = 30000;
const rawIdleMs = process.env.IDLE_TIMEOUT_MS
  ? parseInt(process.env.IDLE_TIMEOUT_MS, 10)
  : (parseInt(process.env.IDLE_TIMEOUT_MIN || "0", 10) * 60000);
const IDLE_TIMEOUT_MS = Number.isFinite(rawIdleMs) && rawIdleMs > 0 ? rawIdleMs : 0;

const wss = new WebSocketServer({ host: HOST, port: PORT, maxPayload: MAX_PAYLOAD_BYTES });

// Store active rooms: projectId -> Map of (userId -> { socket, presence })
const rooms = new Map();
let lastActivity = Date.now();

function touchActivity() {
  lastActivity = Date.now();
}

function removeClientFromRoom(projectId, userId) {
  if (!projectId || !userId || !rooms.has(projectId)) return;
  const room = rooms.get(projectId);
  const client = room.get(userId);
  if (!client) return;

  console.log(`[LEAVE] User "${client.presence?.name || userId}" left room "${projectId}"`);
  room.delete(userId);

  if (room.size === 0) {
    rooms.delete(projectId);
    console.log(`[ROOM] Room "${projectId}" is now empty. Deleted room.`);
  } else {
    broadcastPresence(projectId);
  }
}

wss.on("connection", (ws) => {
  let currentProjectId = null;
  let currentUserId = null;
  ws.isAlive = true;
  touchActivity();

  ws.on("pong", () => {
    ws.isAlive = true;
  });

  ws.on("message", (messageStr) => {
    touchActivity();
    try {
      const message = JSON.parse(messageStr);
      const { type, projectId } = message;

      if (!projectId) return;

      switch (type) {
        case "join": {
          const { user } = message;
          if (!user || !user.id) return;

          if (!rooms.has(projectId)) {
            if (rooms.size >= MAX_ROOMS) {
              ws.close(1013, "Room capacity reached");
              return;
            }
            rooms.set(projectId, new Map());
          }

          const room = rooms.get(projectId);
          if (!room.has(user.id) && room.size >= MAX_CLIENTS_PER_ROOM) {
            ws.close(1013, "Room client limit reached");
            return;
          }

          currentProjectId = projectId;
          currentUserId = user.id;

          room.set(user.id, {
            socket: ws,
            presence: {
              id: user.id,
              name: user.name,
              color: user.color,
              activeDay: user.activeDay || 0,
              cursor: null,
              editingActivityId: null,
              lastActive: Date.now()
            }
          });

          console.log(`[JOIN] User "${user.name}" (${user.id}) joined room "${projectId}"`);
          broadcastPresence(projectId);
          break;
        }

        case "presence": {
          const { presence } = message;
          if (!currentProjectId || !currentUserId || !rooms.has(currentProjectId)) return;

          const room = rooms.get(currentProjectId);
          const client = room.get(currentUserId);
          if (client) {
            client.presence = {
              ...client.presence,
              ...presence,
              lastActive: Date.now()
            };
            broadcastPresence(currentProjectId);
          }
          break;
        }

        case "mutation": {
          if (!currentProjectId || !rooms.has(currentProjectId)) return;

          const room = rooms.get(currentProjectId);
          console.log(`[MUTATION] Room "${currentProjectId}" updated by user "${currentUserId}". Broadcasting reload command...`);

          const broadcastMsg = JSON.stringify({
            type: "mutation",
            senderId: currentUserId,
            data: message.data
          });

          for (const [userId, client] of room.entries()) {
            if (userId !== currentUserId && client.socket.readyState === 1) {
              client.socket.send(broadcastMsg);
            }
          }
          break;
        }
      }
    } catch (err) {
      console.error("[ERROR] Failed parsing socket message:", err);
    }
  });

  ws.on("close", () => {
    touchActivity();
    removeClientFromRoom(currentProjectId, currentUserId);
  });

  ws.on("error", (err) => {
    console.error(`[SOCKET ERROR] Client ${currentUserId}:`, err);
  });
});

function broadcastPresence(projectId) {
  if (!rooms.has(projectId)) return;

  const room = rooms.get(projectId);
  const userList = [];
  for (const client of room.values()) {
    userList.push(client.presence);
  }

  const msg = JSON.stringify({
    type: "presence_list",
    users: userList
  });

  for (const client of room.values()) {
    if (client.socket.readyState === 1) {
      client.socket.send(msg);
    }
  }
}

const maintenanceInterval = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {
      ws.terminate();
    }
  }

  if (IDLE_TIMEOUT_MS > 0 && rooms.size === 0 && Date.now() - lastActivity >= IDLE_TIMEOUT_MS) {
    console.log(`[IDLE] No active rooms for ${Math.round(IDLE_TIMEOUT_MS / 1000)}s. Shutting down.`);
    shutdown(0);
  }
}, HEARTBEAT_INTERVAL_MS);

function shutdown(code = 0) {
  clearInterval(maintenanceInterval);
  for (const ws of wss.clients) {
    try {
      ws.terminate();
    } catch {}
  }
  wss.close(() => process.exit(code));
  setTimeout(() => process.exit(code), 1000).unref();
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

console.log(`WebSocket collaboration server is running on port ${PORT}`);
