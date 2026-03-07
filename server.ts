import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import http from "http";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Create HTTP server to attach WebSocket server
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Grok Trader API is running" });
  });

  // WebSocket connection handling
  wss.on("connection", (ws: WebSocket) => {
    console.log("New client connected to WebSocket");
    
    // Send initial connection success message
    ws.send(JSON.stringify({ type: "CONNECTION_ESTABLISHED", message: "Connected to Grok Trader Engine" }));

    // Simulate real-time trading data stream
    let price = 65000; // Starting price for BTC

    const interval = setInterval(() => {
      const time = new Date().getTime();
      
      // Generate random price movement (0.01% to 0.05%)
      const volatilityPercent = (Math.random() * 0.04 + 0.01) / 100;
      const change = price * volatilityPercent * (Math.random() > 0.5 ? 1 : -1);
      
      price = price + change;

      // Randomly generate a trade signal (marker)
      let marker = null;
      if (Math.random() > 0.98) {
        const isBuy = Math.random() > 0.5;
        marker = {
          time: time,
          position: isBuy ? 'belowBar' : 'aboveBar',
          color: isBuy ? '#00FF00' : '#FF0000', // Neon green or Red
          shape: isBuy ? 'arrowUp' : 'arrowDown',
          text: isBuy ? 'BUY' : 'SELL',
        };
      }

      // Send data to client
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: "MARKET_DATA",
          exchange: Math.random() > 0.5 ? "Binance" : "IBKR",
          symbol: "BTC/USDT",
          price: price,
          timestamp: time,
          marker
        }));
      }
    }, 1500); // Send new data every 1.5 seconds for realism

    ws.on("message", (message) => {
      console.log("Received from client:", message.toString());
      try {
        const data = JSON.parse(message.toString());
        if (data.type === "EXECUTE_TRADE") {
          console.log(`Executing trade: ${data.action} ${data.amount} ${data.symbol} on ${data.exchange}`);
          // Acknowledge trade
          ws.send(JSON.stringify({
            type: "TRADE_CONFIRMATION",
            status: "SUCCESS",
            details: data
          }));
        }
      } catch (e) {
        console.error("Failed to parse message", e);
      }
    });

    ws.on("close", () => {
      console.log("Client disconnected");
      clearInterval(interval);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static("dist"));
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`WebSocket server running on ws://localhost:${PORT}`);
  });
}

startServer();
