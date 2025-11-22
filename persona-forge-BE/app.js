import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import chatRoutes from "./routes/chatRoutes.js";
import characterRoutes from "./routes/characterRoutes.js";
import personalityRoutes from "./routes/personalityRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import modelRoutes from './routes/modelRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import groupChatRoutes from './routes/groupChatRoutes.js';

dotenv.config();

const app = express();

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: '10mb' }));

// Routes 
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/characters", characterRoutes);
app.use("/api/personalities", personalityRoutes);
app.use("/api/conversations", conversationRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/models', modelRoutes);
app.use('/api/group-chat', groupChatRoutes);

app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

const PORT = process.env.PORT || 5000;
const HOST = "0.0.0.0";

app.listen(PORT, HOST, () => {
  console.log(`Backend running on http://${HOST}:${PORT}`);
  console.log(`Local access: http://localhost:${PORT}`);
});