import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import tastingRoutes from "./routes/tastings.js";
import whiskeyRoutes from "./routes/whiskeys.js";
import participantRoutes from "./routes/participants.js";
import ratingRoutes from "./routes/ratings.js";
import priceGuessRoutes from "./routes/priceGuesses.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

// Serve static web interface
app.use(express.static(path.join(__dirname, "public")));

// Web routes for members
app.get("/join/:sessionId", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/rate/:sessionId/:whiskeyId", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "rating-and-price.html"));
});

app.get("/guess/:sessionId/:whiskeyId", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "rating-and-price.html"));
});

app.get("/summary/:sessionId/:whiskeyId", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "summary.html"));
});

app.get("/results/:sessionId/:whiskeyId", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "results.html"));
});

app.get("/thank-you/:sessionId", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "thank-you.html"));
});

// Routes
app.use("/api/tastings", tastingRoutes);
app.use("/api/whiskeys", whiskeyRoutes);
app.use("/api/participants", participantRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/price-guesses", priceGuessRoutes);

// Socket.io for real-time updates
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("join-session", (sessionId) => {
    socket.join(`session-${sessionId}`);
    console.log(`Client ${socket.id} joined session ${sessionId}`);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Make io available to routes
app.locals.io = io;

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || "0.0.0.0"; // Listen on all network interfaces

httpServer.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
  console.log(`Accessible from network at http://192.168.1.48:${PORT}`);
});
