import express from "express";
import dotenv from "dotenv";
import connectDB from "./src/config/db.js";
import http from "http";
import path from "path";
import initSocket from "./src/socket/socket.js";
import { fileURLToPath } from "url";
import authRoutes from "./src/routes/auth.route.js";
import chatRoutes from "./src/routes/chat.route.js";
import userRoutes from "./src/routes/user.routes.js";

import messageRoutes from "./src/routes/message.route.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { Server as SocketIOServer } from "socket.io";

dotenv.config();

await connectDB();

const app = express();
app.use(express.json());


// Serve frontend
app.use(express.static(path.join(__dirname, "public")));

// Root route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public","chat.html"));
});

const server = http.createServer(app);
const io = new SocketIOServer(server,{
    cors:{
        origin:"*",
        methods:["GET","POST","PUT","DELETE","PATCH"]
    }
});
// Init Socket.IO
initSocket(io);


app.use("/api/messages",messageRoutes);
app.use("/api/auth",authRoutes);
app.use("/api/users",userRoutes);
app.use("/api/chats",chatRoutes);



const Port=process.env.PORT || 5000
server.listen(Port, () => {
  console.log("Chat App Living Room running on http://localhost:" + Port);
});