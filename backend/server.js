require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const createRoomId = require("./room");
const Message = require("./models/Message");

const app = express();

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const mongoose = require("mongoose");

mongoose.connect(process.env.ATLASDB_URL)
    .then(() => console.log("MongoDB connected successfully"))
    .catch((err) => console.log("MongoDB connection error:", err));

app.get("/", (req, res) => {
    res.send("Email Chat Server is running!");
});

io.on("connection", (socket) => {

    console.log("User connected:", socket.id);

    socket.on("join-room", (data) => {

        const { email1, email2 } = data;

        if (!email1 || !email2 || email1 === email2) {
            socket.emit("error-message", "Invalid email addresses");
            return;
        }

        const roomId = createRoomId(email1, email2);

        socket.join(roomId);

        socket.emit("room-joined", roomId);

        console.log("User joined room:", roomId);
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });


    socket.on("load-messages", async (roomId) => {
        try {
            const messages = await Message.find({ roomId }).sort({ createdAt: 1 });
            socket.emit("message-history", messages);
        } catch (error) {
            console.log("Loading messages error:", error);
        }
    });


    socket.on("mark-as-read", async (messageId) => {
        try {
            const message = await Message.findByIdAndUpdate(
                messageId,
                { status: "Read" },
                { new: true }
            );
    
            socket.on("message-read", ({ messageId, status }) => {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg._id === messageId
                      ? { ...msg, status }
                      : msg
                  )
                );
              });
        } catch (error) {
            console.log("Read status error:", error);
        }
    });



    socket.on("send-message", async (data) => {
        try {
            const { roomId, text, sender, time,status } = data;
    
            if (!roomId || !text?.trim() || !sender) return;
    
            const newMessage = new Message({
                roomId,
                text: text.trim(),
                sender,
                time,
                status: status || "Sent"
            });

            const roomSockets = await io.in(roomId).fetchSockets();

if (roomSockets.some(s => s.id !== socket.id)) {
    newMessage.status = "Delivered";
}
    
            await newMessage.save();
    
            io.to(roomId).emit("receive-message", {
                _id: newMessage._id,
                text: newMessage.text,
                sender: newMessage.sender,
                time: newMessage.time,
                status: newMessage.status
            });
    
            console.log("Message saved successfully!");
    
        } catch (error) {
            console.log("Message saving error:", error);
        }
    });
    


});

const PORT = process.env.PORT || 8000;

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
