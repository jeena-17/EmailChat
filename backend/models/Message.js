
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    roomId: {
        type: String,
        required: true
    },

    sender: {
        type: String,
        required: true
    },

    text: {
        type: String,
        required: true
    },

    time: {
        type: String,
        required: true
    },
    status: {
        type: String,
        default: "Sent"
    }

}, { timestamps: true });

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
