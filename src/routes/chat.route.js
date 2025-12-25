import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import Chat from '../model/Chat.js';
import { getOrCreateChat, createGroup, getUserChats } from '../controllers/chat.js';
import Message from '../model/Message.js';
const router = Router();

router.get('/', auth, async (req, res) => {
  try {
    const chats = await getUserChats(req.userId);
    return res.json({ chats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/group', auth, async (req, res) => {
  try {
    const { name, participants } = req.body;
    const chat = await createGroup(name, participants, req.userId);
    return res.json({ chat });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:chatId/messages/v2", auth, async (req, res) => {
  const messages = await Message.find({ chatId: req.params.chatId }).sort({ createdAt: 1 });
  return res.json({ messages });
});

router.get("/:userId/messages", auth, async (req, res) => {

const chat =await getOrCreateChat(req.userId, req.params.userId);
const messages = await Message.find({ chatId: chat._id }).sort({ createdAt: 1 });
return res.json({ chatId:chat._id,messages });
});

router.post("/:chatId/seen", auth, async (req, res) => {
    await Message.updateMany({ chatId: req.params.chatId, receiverId: req.userId, status: { $ne: 'seen' } }, { $set: { status: 'seen' } });
    return res.json({ ok: true });
});



export default router;