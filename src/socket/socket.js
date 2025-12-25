import jwt from 'jsonwebtoken';
import User from '../model/User.js';
import Message from '../model/Message.js';
import Chat from '../model/Chat.js';
import { getOrCreateChat } from '../controllers/chat.js';

const onlineUsers = new Map(); // userId -> socketId

export default function initSocket(io) {
  io.use((socket, next) => {
    try {
      // Prefer token from auth payload; fallback to cookie header (httpOnly cookie from REST auth)
      let token = socket.handshake.auth?.token;

      if (!token) {
        const cookieHeader = socket.handshake.headers?.cookie || '';
        // naive cookie parse to avoid extra deps
        const cookies = Object.fromEntries(
          cookieHeader.split(';').map((c) => c.trim()).filter(Boolean).map((c) => {
            const idx = c.indexOf('=');
            const k = idx >= 0 ? c.slice(0, idx) : c;
            const v = idx >= 0 ? decodeURIComponent(c.slice(idx + 1)) : '';
            return [k, v];
          })
        );
        token = cookies.token;
      }

      if (!token) return next(new Error('Unauthorized'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
      socket.userId = decoded.id;
      next();
    } catch (e) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.userId;
    onlineUsers.set(userId, socket.id);
    await User.findByIdAndUpdate(userId, { onlineStatus: 'online', lastSeenAt: new Date() });
    io.emit('presence:update', { userId, status: 'online' });

    // Join rooms for each chat the user is in
    const userChats = await Chat.find({ participants: userId });
    userChats.forEach(chat => {
      socket.join(String(chat._id));
    });

    socket.on('chat:join', (chatId) => {
      socket.join(String(chatId));
    });

    socket.on('group:created', async (chat) => {
      // The creator already joined in the HTTP response handler, but we can ensure it here too
      // Notify other participants
      chat.participants.forEach(pId => {
        if (String(pId) === String(userId)) return; // Don't send back to sender if they already handled it

        // Find if user is online
        const socketId = onlineUsers.get(String(pId));
        if (socketId) {
          io.to(socketId).emit('chat:created', chat);
        }
      });
    });

    socket.on('message:send', async (payload, cb) => {
      try {
        const { receiverId, content, type, imageUrl, fileUrl, chatId } = payload;

        let chat;
        if (chatId) {
          chat = await Chat.findById(chatId);
        } else if (receiverId) {
          chat = await getOrCreateChat(socket.userId, receiverId);
        }

        if (!chat) throw new Error('No chat found');

        const msgData = {
          chatId: chat._id,
          senderId: userId,
          content,
          type: type || 'text',
          fileUrl: fileUrl || imageUrl,
        };

        if (!chat.isGroup) {
          msgData.receiverId = chat.participants.find(p => String(p) !== String(userId));
        }

        const msg = await Message.create(msgData);
        chat.lastMessageAt = new Date();
        chat.lastMessage = type === 'text' ? content : `[${type}]`;
        await chat.save();

        // Emit to the entire room (including sender)
        io.to(String(chat._id)).emit('message:new', { ...msg.toObject() });

        cb?.({ ok: true, messageId: msg._id, chatId: chat._id });
      } catch (e) {
        console.error(e);
        cb?.({ ok: false, error: e.message });
      }
    });

    socket.on('message:seen', async ({ chatId }) => {
      await Message.updateMany({ chatId, receiverId: userId, status: { $ne: 'seen' } }, { $set: { status: 'seen' } });
      const chat = await Chat.findById(chatId);
      if (chat && !chat.isGroup) {
        const otherUserId = chat.participants.find(id => String(id) !== String(userId));
        const otherSocket = onlineUsers.get(String(otherUserId));
        if (otherSocket) io.to(otherSocket).emit('message:seen:ack', { chatId });
      }
    });

    socket.on('typing:start', ({ chatId, toUserId }) => {
      if (chatId) {
        socket.to(String(chatId)).emit('typing', { fromUserId: userId, chatId, typing: true });
      } else if (toUserId) {
        const id = onlineUsers.get(toUserId);
        if (id) io.to(id).emit('typing', { fromUserId: userId, typing: true });
      }
    });

    socket.on('typing:stop', ({ chatId, toUserId }) => {
      if (chatId) {
        socket.to(String(chatId)).emit('typing', { fromUserId: userId, chatId, typing: false });
      } else if (toUserId) {
        const id = onlineUsers.get(toUserId);
        if (id) io.to(id).emit('typing', { fromUserId: userId, typing: false });
      }
    });

    socket.on('disconnect', async () => {
      onlineUsers.delete(userId);
      await User.findByIdAndUpdate(userId, { onlineStatus: 'offline', lastSeenAt: new Date() });
      io.emit('presence:update', { userId, status: 'offline' });
    });
  });
}