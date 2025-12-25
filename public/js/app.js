const API_BASE = "http://localhost:5000/api";

let me = null;
let chats = [];
let activeChat = null;
let currentTab = 'chats'; // 'chats' or 'groups'
let messages = {}; // { chatId: [] }
let typingByUserId = {};
let socket = null;
let mediaRecorder = null;
let audioChunks = [];

/* =========================
   Helpers
========================= */

async function apiGet(url) {
  const token = localStorage.getItem("token");
  const res = await fetch(API_BASE + url, {
    credentials: "include",
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (res.status === 401) logout();
  return res.json();
}

async function apiPost(url, body = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(API_BASE + url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    credentials: "include",
    body: JSON.stringify(body),
  });
  return res.json();
}

async function apiUpload(file) {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(API_BASE + "/messages/upload", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}` },
    credentials: "include",
    body: formData,
  });
  return res.json();
}

/* =========================
   Init App
========================= */

async function init() {
  try {
    const data = await apiGet("/auth/me");
    if (!data.user) throw new Error("Not logged in");
    me = data.user;
    initSocket();
    await loadChats();
    setupEventListeners();
  } catch (err) {
    window.location.href = "/auth/index.html";
  }
}

init();

function setupEventListeners() {
  // Sidebar toggle
  document.getElementById("sidebarToggle")?.addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("active");
  });

  // Emoji picker
  const emojiBtn = document.getElementById("emojiBtn");
  const pickerContainer = document.getElementById("emojiPickerContainer");
  const picker = document.querySelector("emoji-picker");

  emojiBtn.onclick = () => {
    pickerContainer.style.display = pickerContainer.style.display === "none" ? "block" : "none";
  };

  picker.addEventListener('emoji-click', event => {
    document.getElementById("messageInput").value += event.detail.unicode;
    pickerContainer.style.display = "none";
  });

  // Voice recording
  const voiceBtn = document.getElementById("voiceBtn");
  voiceBtn.onclick = toggleRecording;

  // Typing indicator
  const input = document.getElementById("messageInput");
  let typingTimeout;
  input.oninput = () => {
    if (!activeChat) return;
    socket.emit("typing:start", { chatId: activeChat._id });
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
      socket.emit("typing:stop", { chatId: activeChat._id });
    }, 2000);
  };
}

/* =========================
   Socket
========================= */

function initSocket() {
  if (!me) return;
  document.getElementById("currentUser").textContent = me.name;
  if (me.profilePic) {
    const userImgContainer = document.getElementById("userImage");
    userImgContainer.innerHTML = `<img src="${me.profilePic}" style="width: 30px; height: 30px; border-radius: 50%; object-fit: cover;">`;
  }

  socket = io("http://localhost:5000", {
    auth: { token: localStorage.getItem("token") },
    withCredentials: true,
  });

  socket.on("message:new", (msg) => {
    const chatId = msg.chatId;
    messages[chatId] = messages[chatId] || [];
    // Check if message already exists (prevent duplicates from ack)
    if (!messages[chatId].find(m => m._id === msg._id)) {
      messages[chatId].push(msg);
    }

    if (activeChat && String(activeChat._id) === String(chatId)) {
      renderChat();
      socket.emit("message:seen", { chatId });
    }

    // Update last message in sidebar
    updateSidebarMessage(chatId, msg);
  });

  socket.on("typing", ({ fromUserId, typing, chatId }) => {
    if (activeChat && String(activeChat._id) === String(chatId) && fromUserId !== me._id) {
      document.getElementById("typingStatus").textContent = typing ? "Typing..." : "";
    }
  });

  socket.on("presence:update", (p) => {
    chats = chats.map(c => {
      if (!c.isGroup) {
        c.participants = c.participants.map(part =>
          part._id === p.userId ? { ...part, onlineStatus: p.status } : part
        );
      }
      return c;
    });
    renderChats();
  });

  socket.on("chat:created", (chat) => {
    // Check if we already have it
    if (!chats.find(c => c._id === chat._id)) {
      chats.push(chat);
      socket.emit("chat:join", chat._id);
      renderChats();
    }
  });

  socket.on("message:seen:ack", ({ chatId }) => {
    if (messages[chatId]) {
      messages[chatId].forEach(m => {
        if (m.senderId === me._id && m.status !== 'seen') {
          m.status = 'seen';
        }
      });
      if (activeChat && String(activeChat._id) === String(chatId)) {
        renderChat();
      }
    }
  });
}

/* =========================
   Chats / Friends
========================= */

async function loadChats() {
  const data = await apiGet("/chats");
  chats = data.chats || [];
  renderChats();
}

function switchTab(tab) {
  currentTab = tab;

  // Update UI buttons
  const isChats = tab === 'chats';
  const btnChats = document.getElementById("btn-tab-chats");
  const btnGroups = document.getElementById("btn-tab-groups");

  if (isChats) {
    btnChats.classList.add("active");
    btnGroups.classList.remove("active");
  } else {
    btnChats.classList.remove("active");
    btnGroups.classList.add("active");
  }

  renderChats();
}

function renderChats() {
  const div = document.getElementById("friends");
  div.innerHTML = "";

  const filteredChats = chats.filter(c => {
    if (currentTab === 'chats') return !c.isGroup;
    if (currentTab === 'groups') return c.isGroup;
    return true;
  });

  filteredChats.forEach((c) => {
    const otherUser = !c.isGroup ? c.participants.find(p => p._id !== me._id) : null;
    const name = c.isGroup ? c.name : (otherUser ? otherUser.name : "Unknown");
    const status = c.isGroup ? "" : (otherUser ? otherUser.onlineStatus : "offline");
    const pic = c.isGroup ? "../assets/back2.png" : (otherUser && otherUser.profilePic ? otherUser.profilePic : "../assets/back2.png");

    const btn = document.createElement("button");
    btn.className = `chat-item ${activeChat && activeChat._id === c._id ? 'active' : ''}`;
    btn.innerHTML = `
      <div class="avatar">
        <img src="${pic}" alt="avatar">
        ${!c.isGroup ? `<div class="status-indicator status-${status}"></div>` : ''}
      </div>
      <div class="chat-info">
        <div style="font-weight: 600;">${name}</div>
        <div style="font-size: 0.8rem; color: var(--text-muted);" class="last-msg">${c.lastMessage || 'No messages'}</div>
      </div>
    `;

    btn.onclick = () => {
      openChat(c);
      if (window.innerWidth <= 768) {
        document.getElementById("sidebar").classList.remove("active");
      }
    };
    div.appendChild(btn);
  });
}

function updateSidebarMessage(chatId, msg) {
  const chat = chats.find(c => String(c._id) === String(chatId));
  if (chat) {
    chat.lastMessage = msg.type === 'text' ? msg.content : `[${msg.type}]`;
    renderChats();
  }
}

async function openChat(chat) {
  activeChat = chat;
  const otherUser = !chat.isGroup ? chat.participants.find(p => p._id !== me._id) : null;
  const name = chat.isGroup ? chat.name : (otherUser ? otherUser.name : "Unknown");

  document.querySelector("#chatHeader h6").textContent = name;
  document.querySelector("#chatHeader .status").textContent = chat.isGroup ? `${chat.participants.length} members` : (otherUser ? otherUser.onlineStatus : "offline");
  document.getElementById("friendImage").src = chat.isGroup ? "../assets/back2.png" : (otherUser && otherUser.profilePic ? otherUser.profilePic : "../assets/back2.png");

  const data = await apiGet(`/chats/${chat._id}/messages/v2`);
  messages[chat._id] = data.messages;

  renderChat();
  renderChats(); // Update active state
  socket.emit("message:seen", { chatId: chat._id });
}

function renderChat() {
  if (!activeChat) return;
  const chatDiv = document.getElementById("chat");
  chatDiv.innerHTML = "";

  (messages[activeChat._id] || []).forEach((m) => {
    const isMine = m.senderId === me._id;
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${isMine ? 'outgoing' : 'incoming'}`;

    let content = `<div class="bubble">`;
    if (m.type === 'text') {
      content += `<div>${m.content}</div>`;
    } else if (m.type === 'image') {
      content += `<img src="${m.fileUrl}" class="message-image" onclick="window.open(this.src)">`;
    } else if (m.type === 'audio') {
      content += `<audio controls src="${m.fileUrl}" style="max-width: 200px;"></audio>`;
    } else {
      content += `<a href="${m.fileUrl}" target="_blank" class="message-file"><i class="bi bi-file-earmark-arrow-down"></i> ${m.content || 'File'}</a>`;
    }
    content += `</div>`;

    content += `
      <div class="meta">
        ${new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        ${isMine ? `<span>${m.status === 'seen' ? '✓✓' : '✓'}</span>` : ''}
      </div>
    `;

    msgDiv.innerHTML = content;
    chatDiv.appendChild(msgDiv);
  });

  chatDiv.scrollTop = chatDiv.scrollHeight;
}

/* =========================
   Send Message / Files
========================= */

async function sendMessage() {
  if (!activeChat || !socket) return;
  const input = document.getElementById("messageInput");
  const text = input.value.trim();
  if (!text) return;

  socket.emit("message:send", {
    chatId: activeChat._id,
    content: text,
    type: "text"
  }, (ack) => {
    if (!ack.ok) alert("Failed to send");
  });

  input.value = "";
}

async function uploadFile(input) {
  if (!activeChat || !input.files[0]) return;
  const file = input.files[0];
  const res = await apiUpload(file);

  if (res.fileUrl) {
    socket.emit("message:send", {
      chatId: activeChat._id,
      content: file.name,
      fileUrl: res.fileUrl,
      type: res.type
    });
  }
}

/* =========================
   Voice Messaging
========================= */

async function toggleRecording() {
  const voiceBtn = document.getElementById("voiceBtn");
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
    voiceBtn.classList.remove("voice-recording");
    voiceBtn.innerHTML = '<i class="bi bi-mic"></i>';
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];

    mediaRecorder.ondataavailable = (event) => audioChunks.push(event.data);
    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: 'audio/mpeg' });
      const audioFile = new File([audioBlob], `voice-${Date.now()}.mp3`, { type: 'audio/mpeg' });
      await uploadFile({ files: [audioFile] });
      stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorder.start();
    voiceBtn.classList.add("voice-recording");
    voiceBtn.innerHTML = '<i class="bi bi-stop-circle"></i>';
  } catch (err) {
    alert("Could not access microphone");
  }
}

/* =========================
   Search / Friends / Groups
========================= */

async function searchUsers(q) {
  if (!q.trim()) {
    document.getElementById("searchResults").innerHTML = "";
    return;
  }
  const data = await apiGet(`/users/search?q=${encodeURIComponent(q)}`);
  const div = document.getElementById("searchResults");
  div.innerHTML = "";
  (data.users || []).forEach(u => {
    if (u._id === me._id) return;
    const d = document.createElement("div");
    d.className = "p-2 d-flex justify-content-between align-items-center";
    d.innerHTML = `<span>${u.name}</span><button class="btn btn-sm btn-primary" onclick="addFriend('${u._id}')">Add</button>`;
    div.appendChild(d);
  });
}

async function addFriend(friendId) {
  const res = await apiPost("/users/add-friend", { friendId });
  if (res.chat && socket) {
    socket.emit("chat:join", res.chat._id);
  }
  alert("Friend added!");
  loadChats();
  document.getElementById("searchResults").innerHTML = "";
}

// Prepare Group Modal
document.getElementById('createGroupModal').addEventListener('show.bs.modal', async () => {
  const data = await apiGet("/users/friends");
  const friends = data.friends || [];
  const list = document.getElementById("groupMembersList");
  list.innerHTML = friends.map(f => `
    <div class="form-check">
      <input class="form-check-input" type="checkbox" value="${f._id}" id="f-${f._id}">
      <label class="form-check-label" for="f-${f._id}">${f.name}</label>
    </div>
  `).join("");
});

async function createGroup() {
  const name = document.getElementById("groupName").value.trim();
  const checkboxes = document.querySelectorAll("#groupMembersList input:checked");
  const participants = Array.from(checkboxes).map(c => c.value);

  if (!name || participants.length === 0) return alert("Name and members required");

  const res = await apiPost("/chats/group", { name, participants });
  if (res.chat) {
    if (socket) {
      socket.emit("chat:join", res.chat._id);
      socket.emit("group:created", res.chat);
    }
    bootstrap.Modal.getInstance(document.getElementById('createGroupModal')).hide();
    loadChats();
  }
}

function logout() {
  localStorage.removeItem("token");
  window.location.href = "/auth/index.html";
}
