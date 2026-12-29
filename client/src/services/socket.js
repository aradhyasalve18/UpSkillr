import { io } from "socket.io-client";
import { SOCKET_URL, TOKEN_KEY } from "../constants";

let socket = null;

/** One shared, JWT-authenticated socket for the whole app. */
export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      auth: (cb) => cb({ token: localStorage.getItem(TOKEN_KEY) }),
      reconnectionDelayMax: 5000,
    });
  }
  return socket;
}

export function resetSocket() {
  if (socket) socket.disconnect();
  socket = null;
}
