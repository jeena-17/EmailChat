
const crypto = require("crypto");

function createRoomId(email1, email2) {
    const emails = [
        email1.trim().toLowerCase(),
        email2.trim().toLowerCase()
    ].sort();

    return crypto
        .createHash("sha256")
        .update(emails.join(":"))
        .digest("hex");
}

module.exports = createRoomId;
