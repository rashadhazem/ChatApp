import User from '../model/User.js';
import { getOrCreateChat } from './chat.js';

export const searchUsers = async (req, res) => {
  try {
    const q = req.query.q?.trim() || '';
    if (!q) return res.json({ users: [] });
    const regex = new RegExp(q, 'i');
    const users = await User.find({ $or: [{ name: regex }, { email: regex }] }).select('name email profilePic onlineStatus');
    return res.json({ users });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};

export const addFriend = async (req, res) => {
  try {
    const { friendId } = req.body;
    if (!friendId) return res.status(400).json({ message: 'friendId required' });
    if (friendId === req.userId) return res.status(400).json({ message: "Can't add yourself" });
    await User.findByIdAndUpdate(req.userId, { $addToSet: { friends: friendId } });
    await User.findByIdAndUpdate(friendId, { $addToSet: { friends: req.userId } });
    
    // Auto-create chat so they appear in the list
    const chat = await getOrCreateChat(req.userId, friendId);
    
    return res.json({ message: 'Friend added', chat });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};

export const listFriends = async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate('friends', 'name email profilePic onlineStatus lastSeenAt');
    return res.json({ friends: user?.friends || [] });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};