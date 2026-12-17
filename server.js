const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;

let state = {
  // Subtitle Display state (display.html)
  index: -1,
  text: "",
  script: null,
  // Media Display state (media.html)
  media: {
    action: "clear", // "show" | "clear" | "pause" | "play"
    name: "",
    ts: 0
  },
  mediaFiles: [] // list of filenames selected on media.html
};

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("StageSub + Media WebSocket Backend is running.");
});

const wss = new WebSocket.Server({ server });

function broadcast(data, exceptClient = null) {
  const msg = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client !== exceptClient && client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "sync", state }));

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw);

      if (msg.type === "ping") {
        ws.send(JSON.stringify({ type: "pong" }));
        return;
      }

      if (msg.type === "set_live") {
        state.index = msg.index;
        state.text = msg.text;
        broadcast({ type: "sync", state });
      }

      if (msg.type === "set_script") {
        state.script = msg.script;
        broadcast({ type: "sync", state });
      }

      if (msg.type === "set_media") {
        state.media = {
          action: msg.action || "show",
          name: msg.name || "",
          ts: Date.now()
        };
        broadcast({ type: "sync", state });
      }

      if (msg.type === "set_media_files") {
        state.mediaFiles = Array.isArray(msg.files) ? msg.files : [];
        broadcast({ type: "sync", state });
      }
    } catch (e) {
      // Ignore malformed messages
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on port ${PORT}`);
});
