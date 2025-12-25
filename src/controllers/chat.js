import Chat from "../model/Chat.js";

export async function getOrCreateChat(userA, userB) {
  let chat = await Chat.findOne({
    isGroup: false,
    participants: { $all: [userA, userB] }
  });

  if (!chat) {
    chat = await Chat.create({
      participants: [userA, userB],
      isGroup: false
    });
  }

  return chat;
}

export async function createGroup(name, participants, adminId) {
  const chat = await Chat.create({
    name,
    participants: [...participants, adminId],
    isGroup: true,
    groupAdmin: adminId
  });
  return chat;
}

export async function getUserChats(userId) {
  const chats = await Chat.find({
    participants: userId
  }).populate("participants", "name profilePic onlineStatus");
  return chats;
}
