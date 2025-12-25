import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../model/User.js';
import multer from 'multer';
import path from "path";

const genToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'devsecret', { expiresIn: '7d' });
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
export const upload = multer({ storage });


export const register = async (req, res) => {
    try {
      console.log(req.body);
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Please provide name, email and password' });
        }
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        console.log("here");
        const imagePath = req.file ? '/uploads/' + req.file.filename : null;
        console.log(imagePath);
        const user = await User.create({ name, email, password: hashedPassword, profilePic: imagePath });

        const token = genToken(user._id);
        res.status(201).json({ user, token });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}




export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    const token = genToken(user._id);
    res.cookie('token', token, { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 7*24*60*60*1000 });
    await User.findByIdAndUpdate(user._id, { onlineStatus: 'online', lastSeenAt: new Date() });
    return res.json({ token, user: { id: user._id, name: user.name, email: user.email, profilePic: user.profilePic } });
  } catch (err) {
    return res.status(500).json({ message: 'Server error' });
  }
};

export const me = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    return res.json({ user });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};

export const logout = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, { onlineStatus: 'offline', lastSeenAt: new Date() });
    res.clearCookie('token');
    return res.json({ message: 'Logged out' });
  } catch {
    return res.status(500).json({ message: 'Server error' });
  }
};