const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static("public"));

const players = new Map();

wss.on("connection", (ws) => {
  const id = Math.random().toString(36).slice(2, 10);

  players.set(id, {
    id,
    x: 0,
    z: 0,
    name: "Player"
  });

  ws.send(JSON.stringify({
    type: "welcome",
    id,
    players: [...players.values()]
  }));

  ws.on("message", (data) => {
    try {
      const message = JSON.parse(data);
      const player = players.get(id);

      if (!player) return;

      if (message.type === "move") {
        player.x = Number(message.x) || 0;
        player.z = Number(message.z) || 0;
      }

      if (message.type === "chat") {
        message.text = String(message.text).slice(0, 180);
      }

      const response = JSON.stringify({
        type: message.type,
        id,
        player,
        text: message.text
      });

      for (const client of wss.clients) {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(response);
        }
      }
    } catch (error) {
      console.log("Invalid message");
    }
  });

  ws.on("close", () => {
    players.delete(id);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ type: "leave", id }));
      }
    }
  });
});

server.listen(process.env.PORT || 3000, () => {
  console.log("NEXORA ONLINE SERVER STARTED");
});
