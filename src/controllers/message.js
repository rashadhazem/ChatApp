import Message from '../model/Message.js';
import Chat from '../model/Chat.js';
import { getOrCreateChat } from './chat.js';

export const sendMessage = async (req, res) => {
  try {
    const { receiverId, content, type, imageUrl } = req.body;
    if (!receiverId) return res.status(400).json({ message: 'receiverId required' });
    const chat = await getOrCreateChat(req.userId, receiverId);
    if (!chat) return res.status(404).json({ message: 'Chat not found' });
    const msg = await Message.create({ chatId: chat._id, senderId: req.userId, receiverId, content, type, imageUrl });
    await Chat.findOneAndUpdate(
      { participants: { $all: [req.userId, receiverId] } },
      { lastMessageAt: new Date(), lastMessage: type === 'image' ? '[image]' : content, $setOnInsert: { participants: [req.userId, receiverId] } },
      { upsert: true, new: true }
      
    );
    return res.status(201).json({ message: msg });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};

export const getConversation = async (req, res) => {
  try {
    const otherId = req.params.userId;
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '30', 10);
    const skip = (page - 1) * limit;

    const items = await Message.find({
      $or: [
        { senderId: req.userId, receiverId: otherId },
        { senderId: otherId, receiverId: req.userId }
      ]
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.json({ messages: items.reverse() });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};

export const markSeen = async (req, res) => {
  try {
    const otherId = req.params.userId;
    await Message.updateMany({ senderId: otherId, receiverId: req.userId, status: { $ne: 'seen' } }, { $set: { status: 'seen' } });
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};