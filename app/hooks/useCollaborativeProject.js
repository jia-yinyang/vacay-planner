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

const RECONNECT_DELAYS_MS = [2000, 5000, 10000];

function getOrCreateLocalUser() {
  if (typeof window === "undefined") return null;

  const stored = localStorage.getItem("voyage_collab_user");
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
  const onRemoteMutationRef = useRef(onRemoteMutation);
  const collaboratorsCountRef = useRef(0);

  useEffect(() => {
    onRemoteMutationRef.current = onRemoteMutation;
  }, [onRemoteMutation]);

  useEffect(() => {
    collaboratorsCountRef.current = collaborators.length;
  }, [collaborators.length]);

  // Initialize local user on client load
  useEffect(() => {
    setLocalUser(getOrCreateLocalUser());
  }, []);

  // Sync WebSocket connection
  useEffect(() => {
    if (!projectId || !localUser) return;

    let reconnectTimeout = null;
    let isMounted = true;
    let failedAttempts = 0;

    function clearReconnect() {
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
      }
    }

    function connect() {
      if (!isMounted || document.hidden) return;
      clearReconnect();

      const wsUrl = `ws://${window.location.hostname}:3801`;
      let socket;
      try {
        socket = new WebSocket(wsUrl);
      } catch {
        return;
      }
      socketRef.current = socket;

      socket.onopen = () => {
        if (!isMounted) {
          socket.close();
          return;
        }
        failedAttempts = 0;

        const joinMsg = {
          type: "join",
          projectId,
          user: {
            ...localUser,
            activeDay: presenceRef.current.activeDay,
          },
        };
        socket.send(JSON.stringify(joinMsg));
      };

      socket.onmessage = (event) => {
        if (!isMounted) return;
        try {
          const message = JSON.parse(event.data);

          if (message.type === "presence_list") {
            const others = message.users.filter((u) => u.id !== localUser.id);
            setCollaborators(others);
          } else if (message.type === "mutation") {
            if (onRemoteMutationRef.current) {
              onRemoteMutationRef.current(message.data);
            }
          }
        } catch {
          // Ignore malformed messages
        }
      };

      socket.onclose = () => {
        if (socketRef.current === socket) {
          socketRef.current = null;
        }
        if (!isMounted) return;

        // Wait until tab is visible before retrying
        if (document.hidden) return;

        // Stop retrying after 3 consecutive failures so solo mode stays quiet
        if (failedAttempts >= RECONNECT_DELAYS_MS.length) {
          return;
        }
        const delay = RECONNECT_DELAYS_MS[failedAttempts];
        failedAttempts += 1;
        reconnectTimeout = setTimeout(connect, delay);
      };

      socket.onerror = () => {
        // Handled cleanly by onclose backoff
      };
    }

    const handleVisibilityChange = () => {
      if (!isMounted) return;
      if (!document.hidden && !socketRef.current && failedAttempts < RECONNECT_DELAYS_MS.length) {
        connect();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    connect();

    return () => {
      isMounted = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearReconnect();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [projectId, localUser]);

  // Broadcast presence updates
  const sendPresenceUpdate = useCallback((updates) => {
    presenceRef.current = {
      ...presenceRef.current,
      ...updates,
    };

    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN || !localUser) return;

    const msg = {
      type: "presence",
      projectId,
      presence: updates,
    };

    socketRef.current.send(JSON.stringify(msg));
  }, [projectId, localUser]);

  // Notify other clients about a database mutation
  const notifyMutation = useCallback((mutationData = null) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;

    const msg = {
      type: "mutation",
      projectId,
      data: mutationData,
    };

    socketRef.current.send(JSON.stringify(msg));
  }, [projectId]);

  // Track local cursor coordinates only when collaborators are actually present
  useEffect(() => {
    if (!localUser) return;

    const handleMouseMove = (e) => {
      if (collaboratorsCountRef.current === 0) return;
      const now = Date.now();
      if (now - lastCursorSentRef.current < 80) return;
      lastCursorSentRef.current = now;

      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;

      sendPresenceUpdate({ cursor: { x, y } });
    };

    const handleMouseLeave = () => {
      if (collaboratorsCountRef.current === 0) return;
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
    notifyMutation,
  };
}
