
import socket from "./socket";
import "./App.css";
import { useState, useEffect } from "react";
import EmojiPicker from "emoji-picker-react";

function App() {
  const [email1, setEmail1] = useState("");
  const [email2, setEmail2] = useState("");
  const [roomId, setRoomId] = useState("");
  const [activeEmail, setActiveEmail] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [myEmail, setMyEmail] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);


  const startChat = () => {
    const first = email1.trim().toLowerCase();
    const second = email2.trim().toLowerCase();

    if (!first || !second || first === second) {
      alert("Enter two different email addresses");
      return;
    }

    if (!first.includes("@") || !second.includes("@")) {
      alert("Enter valid email addresses");
      return;
    }

    socket.emit("join-room", {
      email1: first,
      email2: second
    });

    socket.once("room-joined", (id) => {
      setRoomId(id);
      setMyEmail(first);
      setActiveEmail(second);
      socket.emit("load-messages", id);
    });

    socket.once("error-message", alert);
  };


  useEffect(() => {
    const handleReceiveMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    socket.on("message-history", (history) => {
      setMessages(history);
    });

    socket.on("receive-message", handleReceiveMessage);

    return () => {
      socket.off("receive-message", handleReceiveMessage);
      socket.off("message-history");
    };
  }, []);


  useEffect(() => {
    messages.forEach((msg) => {
      if (
        msg.sender !== myEmail &&
        msg.status !== "Read" &&
        msg._id
      ) {
        socket.emit("mark-as-read", msg._id);
      }
    });
  }, [messages, myEmail]);

  const sendMessage = () => {
    if (!message.trim() || !roomId) return;

    const newMessage = {
      text: message,
      sender: myEmail,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      }),
      status: "Sent"
    };

    socket.emit("send-message", {
      roomId,
      ...newMessage
    });

    setMessage("");
  };

  if (!roomId) {
    return (
      <div className="login">
        <div className="login-box">
          <h1>EmailChat</h1>
          <input placeholder="Your email"
            value={email1}
            onChange={(e) => setEmail1(e.target.value)} />
          <input placeholder="Friend's email"
            value={email2}
            onChange={(e) => setEmail2(e.target.value)} />
          <button onClick={startChat}>Start Chat</button>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-app">
      <aside className="sidebar">
        <h2>EmailChat</h2>

        {[email1, email2].map((email) => (
          <div className={`profile ${activeEmail === email ? "active" : ""}`}
            key={email}
            onClick={() => setActiveEmail(email)}>
            <div className="avatar">
              {email[0].toUpperCase()}
            </div>
            <span>{email}</span>
          </div>
        ))}
      </aside>

      <main className="chat-panel">
        <header>{activeEmail}</header>

        <div className="messages">
          {messages.map((msg, index) => (
            <div className={`message ${msg.sender === myEmail ? "sent" : "received"}`}
              key={index}>
              <p>{msg.text}</p>
              <small className="message-time">
                <span>{msg.time}</span>
                {msg.sender === myEmail && (
                  <span className={`status-dot ${msg.status?.toLowerCase()}`}></span>
                )}
              </small>
            </div>
          ))}
        </div>

        <div className="message-input">

          <button
            className="emoji-button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          >
            😊
          </button>

          {showEmojiPicker && (
            <div className="emoji-picker">
             <EmojiPicker
  className="emailchat-emoji-picker"
  onEmojiClick={(emojiData) => {
    setMessage((prev) => prev + emojiData.emoji);
    setShowEmojiPicker(false);
  }}
  theme="dark"
/>
            </div>
          )}

          <input
            placeholder="Type a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />

          <button onClick={sendMessage}>Send</button>

        </div>
      </main>
    </div>
  );

}

export default App;
