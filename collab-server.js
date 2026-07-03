const { WebSocketServer } = require("ws");

const PORT = 3801;
const wss = new WebSocketServer({ port: PORT });

// Store active rooms: projectId -> Map of (userId -> { socket, presence })
const rooms = new Map();

wss.on("connection", (ws) => {
  let currentProjectId = null;
  let currentUserId = null;

  ws.on("message", (messageStr) => {
    try {
      const message = JSON.parse(messageStr);
      const { type, projectId } = message;

      if (!projectId) return;

      switch (type) {
        case "join": {
          const { user } = message;
          if (!user || !user.id) return;

          currentProjectId = projectId;
          currentUserId = user.id;

          if (!rooms.has(projectId)) {
            rooms.set(projectId, new Map());
          }

          const room = rooms.get(projectId);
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

          // Broadcast updated room state to all clients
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
            // Broadcast new presence to all other clients in the room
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
            if (userId !== currentUserId && client.socket.readyState === 1) { // 1 = OPEN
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
    if (currentProjectId && currentUserId && rooms.has(currentProjectId)) {
      const room = rooms.get(currentProjectId);
      const client = room.get(currentUserId);
      console.log(`[LEAVE] User "${client ? client.presence.name : currentUserId}" left room "${currentProjectId}"`);
      room.delete(currentUserId);

      if (room.size === 0) {
        rooms.delete(currentProjectId);
        console.log(`[ROOM] Room "${currentProjectId}" is now empty. Deleted room.`);
      } else {
        broadcastPresence(currentProjectId);
      }
    }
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
    if (client.socket.readyState === 1) { // OPEN
      client.socket.send(msg);
    }
  }
}

console.log(`WebSocket collaboration server is running on port ${PORT}`);
