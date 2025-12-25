import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { searchUsers, addFriend, listFriends } from '../controllers/user.js';

const router = Router();
router.get('/search', auth, searchUsers);
router.post('/add-friend', auth, addFriend);
router.get('/friends', auth, listFriends);

export default router;