const net      = require('net');
const express  = require('express');
const http     = require('http');
const path     = require('path');
const { Server } = require('socket.io');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server);

// Serve static files (Front.html, socket.io.js, etc.)
app.use(express.static(path.join(__dirname, 'project')));

// Optional: fallback route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'Front.html'));
});

// ---------------------------------------------------
// 1. TCP Server – Receive from Java (username:message)
// ---------------------------------------------------
net.createServer((javaSocket) => {
  console.log('Java connected via TCP');

  javaSocket.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (!line) return;

      const sep = line.indexOf(':');
      if (sep === -1) return; // ignore malformed

      const username = line.slice(0, sep).trim();
      const message  = line.slice(sep + 1).trim();

      console.log(`[Java → Web] ${username}: ${message}`);

      // Broadcast to all browsers
      io.emit('chatMessage', { username, message });
    });
  });

  javaSocket.on('error', (err) => console.error('Java TCP error:', err.message));
  javaSocket.on('close', () => console.log('Java disconnected'));
}).listen(4000, () => {
  console.log('TCP server listening on :4000 (Java → Node)');
});

// ---------------------------------------------------
// 2. Socket.IO – Browser ↔ Node ↔ Java
// ---------------------------------------------------
io.on('connection', (socket) => {
  console.log('Browser connected:', socket.id);

  // Let user set their name
  socket.on('setUsername', (name) => {
    const username = name.trim() || 'Guest';
    socket.username = username;
    console.log(`${socket.id} is now "${username}"`);
  });

  // Browser → Java (and broadcast to all)
  socket.on('chatMessage', (text) => {
    const username = socket.username || 'Anonymous';
    const message = text.trim();

    if (!message) return;

    console.log(`[Web → All] ${username}: ${message}`);

    // 1. Send to all browsers (including sender)
    io.emit('chatMessage', { username, message });

    // 2. Forward to Java server
    javaClient.write(`${username}:${message}\n`);
  });

  socket.on('disconnect', () => {
    console.log('Browser disconnected:', socket.id);
  });
});

// ---------------------------------------------------
// 3. TCP Client – Send to Java (Node → Java)
// ---------------------------------------------------
const javaClient = new net.Socket();

function connectToJava() {
  javaClient.connect(1234, '127.0.0.1', () => {
    console.log('Connected to Java ChatServer (Node → Java)');
  });
}

javaClient.on('error', (err) => {
  console.error('Java connection error:', err.message);
  setTimeout(connectToJava, 3000);
});

javaClient.on('close', () => {
  console.log('Java server closed. Reconnecting in 3s...');
  setTimeout(connectToJava, 3000);
});

// Start connection
connectToJava();

// ---------------------------------------------------
// 4. Start Web Server
// ---------------------------------------------------
server.listen(3000, "172.20.10.5", () =>
  console.log("Server running on http://172.20.10.5:3000")
);

