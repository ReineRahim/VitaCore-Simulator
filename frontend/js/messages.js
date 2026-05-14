import { apiGet, apiPost } from "./api.js";
import { renderSidebar, requireAuth, hydrateLayout } from "./ui.js";

requireAuth();
renderSidebar();
const currentUser = await hydrateLayout("messages");
const role = currentUser?.role || "user";
const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
if (pageTitle) pageTitle.textContent = "Messages";
if (pageSubtitle) pageSubtitle.textContent = role === "instructor" ? "Respond to learners" : "Ask instructors for help";

const content = document.getElementById("page-content");
if (content) {
  content.innerHTML = `
    <div class="card banner">
      <div class="space-between">
        <div>
          <div class="muted">Instructor Messaging</div>
          <h2 style="margin:4px 0;">Stay connected</h2>
          <div class="muted">${role === "instructor" ? "Respond to learner questions and guide them." : "Ask instructors for help and feedback."}</div>
        </div>
        <div class="pill completed">${role === "instructor" ? "Instructor" : "Learner"}</div>
      </div>
    </div>
    <div class="messages-layout">
      <div class="card">
        <div class="space-between">
          <h3 class="mb-0">Conversations</h3>
          <button class="btn-ghost" id="refresh-btn" type="button">Refresh</button>
        </div>
        <div class="conversation-list" id="conversation-list"></div>
        <div class="card mt-2" id="start-card" style="padding:12px; box-shadow:none; border:1px dashed var(--border);">
          <h4 style="margin:0 0 8px;">Start a new conversation</h4>
          <div id="start-form"></div>
        </div>
      </div>
      <div class="card chat-window">
        <div class="space-between">
          <div>
            <div class="muted small">Talking with</div>
            <h3 class="mb-0" id="chat-with">Select a conversation</h3>
          </div>
          <div class="pill unlocked" id="chat-role">${role === "instructor" ? "Student" : "Instructor"}</div>
        </div>
        <div class="chat-log" id="chat-log"></div>
        <div class="chat-input">
          <input id="message-input" type="text" placeholder="Type a message..." autocomplete="off">
          <button id="send-btn" type="button">Send</button>
        </div>
        <div class="muted small">Keep messages scenario-focused and concise.</div>
      </div>
    </div>
  `;
}

const conversationList = document.getElementById("conversation-list");
const chatLog = document.getElementById("chat-log");
const chatWith = document.getElementById("chat-with");
const messageInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");
const refreshBtn = document.getElementById("refresh-btn");
const startForm = document.getElementById("start-form");

let conversations = [];
let activeConversationId = null;
let options = [];

function renderConversations() {
  if (!conversationList) return;
  conversationList.innerHTML = "";
  if (conversations.length === 0) {
    conversationList.innerHTML = "<div class='muted small'>No conversations yet.</div>";
    return;
  }
  conversations.forEach((c) => {
    const card = document.createElement("div");
    card.className = "conversation-card" + (c.id === activeConversationId ? " active" : "");
    card.innerHTML = `
      <div class="space-between">
        <div>
          <strong>${c.counterpart.name}</strong>
          <div class="muted small">${c.counterpart.email}</div>
        </div>
        <div class="muted small">${c.last_message_at ? new Date(c.last_message_at).toLocaleString() : "—"}</div>
      </div>
      <div class="muted small" style="margin-top:6px;">${c.last_message || "No messages yet"}</div>
    `;
    card.addEventListener("click", () => loadConversation(c.id));
    conversationList.appendChild(card);
  });
}

function renderMessages(messages) {
  if (!chatLog) return;
  chatLog.innerHTML = "";
  if (!messages.length) {
    chatLog.innerHTML = "<div class='muted small'>Start the conversation.</div>";
    return;
  }
  messages.forEach((m) => {
    const div = document.createElement("div");
    div.className = m.is_mine ? "chat-user" : "chat-assistant";
    div.innerHTML = `<strong>${m.is_mine ? "You" : m.sender_name || "Instructor"}:</strong> ${m.message_text}<div class="muted small">${new Date(m.created_at).toLocaleString()}</div>`;
    chatLog.appendChild(div);
  });
  chatLog.scrollTop = chatLog.scrollHeight;
}

function buildStartForm() {
  if (!startForm) return;
  if (!options.length) {
    startForm.innerHTML = `<div class="muted small">No ${role === "instructor" ? "students" : "instructors"} available yet.</div>`;
    return;
  }
  const label = role === "instructor" ? "Select a student" : "Select an instructor";
  startForm.innerHTML = `
    <label class="muted small" style="display:block; margin-bottom:6px;">${label}</label>
    <select id="target-select"></select>
    <button class="mt-2" id="start-btn" type="button">Start Conversation</button>
  `;
  const select = document.getElementById("target-select");
  const startBtn = document.getElementById("start-btn");
  if (select) {
    select.innerHTML = options
      .map((o) => `<option value="${o.id}">${o.full_name} (${o.email})</option>`)
      .join("");
  }
  if (startBtn) {
    startBtn.addEventListener("click", async () => {
      const targetId = select?.value;
      if (!targetId) return;
      try {
        const payload =
          role === "instructor" ? { user_id: Number(targetId) } : { instructor_id: Number(targetId) };
        const res = await apiPost("/api/messages/conversations", payload);
        activeConversationId = res.conversation.id;
        await loadConversations();
        await loadConversation(activeConversationId);
      } catch (err) {
        alert(err.message);
      }
    });
  }
}

async function loadOptions() {
  if (role === "instructor") {
    const res = await apiGet("/api/messages/students");
    options = res.students || [];
  } else {
    const res = await apiGet("/api/messages/instructors");
    options = res.instructors || [];
  }
  buildStartForm();
}

async function loadConversations() {
  const data = await apiGet("/api/messages/conversations");
  conversations = data.conversations || [];
  renderConversations();
}

async function loadConversation(id) {
  activeConversationId = id;
  const data = await apiGet(`/api/messages/conversations/${id}`);
  if (chatWith) chatWith.textContent = data.conversation.counterpart.name;
  renderMessages(data.messages || []);
  renderConversations();
}

async function sendMessage() {
  if (!activeConversationId) return;
  const text = messageInput?.value.trim();
  if (!text) return;
  try {
    await apiPost(`/api/messages/conversations/${activeConversationId}/messages`, { message_text: text });
    messageInput.value = "";
    await loadConversation(activeConversationId);
  } catch (err) {
    alert(err.message);
  }
}

if (sendBtn) sendBtn.addEventListener("click", sendMessage);
if (messageInput) {
  messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  });
}
if (refreshBtn) refreshBtn.addEventListener("click", loadConversations);

await loadOptions();
await loadConversations();
