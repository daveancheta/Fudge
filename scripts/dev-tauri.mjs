import { spawn } from "node:child_process";
import { createConnection } from "node:net";

const serverAlreadyListening = await new Promise((resolve) => {
  const socket = createConnection({ host: "localhost", port: 3000 });
  socket.setTimeout(1_000);
  socket.once("connect", () => { socket.destroy(); resolve(true); });
  socket.once("error", () => { socket.destroy(); resolve(false); });
  socket.once("timeout", () => { socket.destroy(); resolve(false); });
});

if (serverAlreadyListening) {
  console.log("Reusing the Fudge dev server at http://localhost:3000");
  process.exit(0);
}

const child = spawn("npm", ["run", "dev"], {
  env: { ...process.env, SYSTEM: "desktop" },
  shell: process.platform === "win32",
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
