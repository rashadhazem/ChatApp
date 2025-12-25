import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
  {
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    isGroup: { type: Boolean, default: false },
    name: { type: String, trim: true },
    groupAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastMessageAt: { type: Date },
    lastMessage: { type: String }
  },
  { timestamps: true }
);

chatSchema.index({ participants: 1 });

export default mongoose.model('Chat', chatSchema);