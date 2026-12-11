import { useEffect, useRef, useState } from "react";
import { getSocket } from "../services/socket";

const EVENTS = ["doubt:new", "doubt:message", "doubt:status"];
const POLL_MS = 12000;

/**
 * Subscribe to realtime doubt events.
 *   courseId → listen for one course (learner view)
 *   inbox    → listen for every course the instructor teaches
 * `onDoubt(doubt, event)` receives the full, already-personalised doubt object.
 *
 * Returns the connection status: "connecting" | "live" | "offline".
 * Safety nets so a chat never goes stale:
 *   • `onResync` runs after a reconnect and whenever the tab becomes visible again
 *   • while the socket is NOT live, `onResync` also runs every few seconds (polling fallback)
 */
export default function useLiveDoubts({ courseId, inbox = false, enabled = true, onResync }, onDoubt) {
  const [status, setStatus] = useState("connecting");
  const statusRef = useRef("connecting");
  const handler = useRef(onDoubt);
  const resync = useRef(onResync);
  handler.current = onDoubt;
  resync.current = onResync;

  useEffect(() => {
    if (!enabled || (!courseId && !inbox)) return undefined;
    const socket = getSocket();
    let joinedOnce = false;

    const set = (s) => {
      statusRef.current = s;
      setStatus(s);
    };

    const join = () => {
      const ack = (res) => {
        set(res?.ok ? "live" : "offline");
        if (joinedOnce) resync.current?.(); // missed events while we were away
        joinedOnce = true;
      };
      if (inbox) socket.emit("inbox:join", ack);
      else socket.emit("course:join", courseId, ack);
    };

    const offline = () => set("offline");
    const visible = () => document.visibilityState === "visible" && resync.current?.();

    socket.on("connect", join);
    socket.on("disconnect", offline);
    socket.on("connect_error", offline);
    document.addEventListener("visibilitychange", visible);
    if (socket.connected) join();
    else set("connecting");

    const listeners = EVENTS.map((ev) => {
      const fn = (doubt) => handler.current?.(doubt, ev);
      socket.on(ev, fn);
      return [ev, fn];
    });

    const poll = setInterval(() => {
      if (statusRef.current !== "live" && document.visibilityState === "visible") resync.current?.();
    }, POLL_MS);

    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", visible);
      socket.off("connect", join);
      socket.off("disconnect", offline);
      socket.off("connect_error", offline);
      listeners.forEach(([ev, fn]) => socket.off(ev, fn));
      // No "leave" emit on purpose: leave/join racing on remount could drop the room.
    };
  }, [courseId, inbox, enabled]);

  return status;
}
