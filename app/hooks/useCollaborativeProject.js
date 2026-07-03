import { useState, useEffect, useRef, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";

const ANONYMOUS_ADJECTIVES = [
  "Alpine", "Beach", "Desert", "Forest", "Ocean",
  "Summit", "Canyon", "Island", "Sky", "Valley",
  "River", "Polar", "Safari", "Jungle", "Coastal"
];

const ANONYMOUS_NOUNS = [
  "Explorer", "Nomad", "Hiker", "Voyager", "Wanderer",
  "Traveler", "Adventurer", "Backpacker", "Camper", "Scout",
  "Pathfinder", "Navigator", "Glider", "Roamer", "Pilgrim"
];

const COLLAB_COLORS = [
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#8b5cf6", // Violet
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#f97316", // Orange
];

function getOrCreateLocalUser() {
  if (typeof window === "undefined") return null;
  
  let stored = localStorage.getItem("voyage_collab_user");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // Ignore parse issues, generate new
    }
  }

  const adj = ANONYMOUS_ADJECTIVES[Math.floor(Math.random() * ANONYMOUS_ADJECTIVES.length)];
  const noun = ANONYMOUS_NOUNS[Math.floor(Math.random() * ANONYMOUS_NOUNS.length)];
  const color = COLLAB_COLORS[Math.floor(Math.random() * COLLAB_COLORS.length)];
  
  const user = {
    id: uuidv4(),
    name: `${adj} ${noun}`,
    color,
  };

  localStorage.setItem("voyage_collab_user", JSON.stringify(user));
  return user;
}

export function useCollaborativeProject(projectId, onRemoteMutation) {
  const [collaborators, setCollaborators] = useState([]);
  const [localUser, setLocalUser] = useState(null);
  const socketRef = useRef(null);
  const presenceRef = useRef({ activeDay: 0, cursor: null });
  const lastCursorSentRef = useRef(0);

  // Initialize local user on client load
  useEffect(() => {
    setLocalUser(getOrCreateLocalUser());
  }, []);

  // Sync WebSocket connection
  useEffect(() => {
    if (!projectId || !localUser) return;

    let reconnectTimeout = null;
    let isMounted = true;

    function connect() {
      // Connect to WebSocket server on port 3801
      const wsUrl = `ws://${window.location.hostname}:3801`;
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        if (!isMounted) {
          socket.close();
          return;
        }
        console.log("[COLLAB] Connected to sync server");
        
        // Join the project room
        const joinMsg = {
          type: "join",
          projectId,
          user: {
            ...localUser,
            activeDay: presenceRef.current.activeDay
          }
        };
        socket.send(JSON.stringify(joinMsg));
      };

      socket.onmessage = (event) => {
        if (!isMounted) return;
        try {
          const message = JSON.parse(event.data);
          
          if (message.type === "presence_list") {
            const others = message.users.filter(u => u.id !== localUser.id);
            setCollaborators(others);
          } else if (message.type === "mutation") {
            if (onRemoteMutation) {
              onRemoteMutation(message.data);
            }
          }
        } catch (err) {
          console.error("[COLLAB] Error handling message:", err);
        }
      };

      socket.onclose = () => {
        console.log("[COLLAB] Disconnected from server. Reconnecting in 2s...");
        if (isMounted) {
          reconnectTimeout = setTimeout(connect, 2000);
        }
      };

      socket.onerror = (err) => {
        console.error("[COLLAB] WebSocket error:", err);
      };
    }

    connect();

    return () => {
      isMounted = false;
      if (socketRef.current) {
        socketRef.current.close();
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
    };
  }, [projectId, localUser, onRemoteMutation]);

  // Broadcast presence updates
  const sendPresenceUpdate = useCallback((updates) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN || !localUser) return;

    presenceRef.current = {
      ...presenceRef.current,
      ...updates
    };

    const msg = {
      type: "presence",
      projectId,
      presence: updates
    };

    socketRef.current.send(JSON.stringify(msg));
  }, [projectId, localUser]);

  // Notify other clients about a database mutation
  const notifyMutation = useCallback((mutationData = null) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;

    const msg = {
      type: "mutation",
      projectId,
      data: mutationData
    };

    socketRef.current.send(JSON.stringify(msg));
  }, [projectId]);

  // Track local cursor coordinates
  useEffect(() => {
    if (!localUser) return;

    const handleMouseMove = (e) => {
      const now = Date.now();
      // Throttle mouse movements to 80ms
      if (now - lastCursorSentRef.current < 80) return;
      lastCursorSentRef.current = now;

      // Calculate relative cursor percent
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;

      sendPresenceUpdate({ cursor: { x, y } });
    };

    const handleMouseLeave = () => {
      sendPresenceUpdate({ cursor: null });
    };

    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [localUser, sendPresenceUpdate]);

  return {
    collaborators,
    localUser,
    sendPresenceUpdate,
    notifyMutation
  };
}
