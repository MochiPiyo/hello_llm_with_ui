const chat = document.querySelector("#chat");
const emptyState = document.querySelector("#emptyState");
const form = document.querySelector("#form");
const input = document.querySelector("#input");
const send = document.querySelector("#send");
const clear = document.querySelector("#clear");
const model = document.querySelector("#model");
const status = document.querySelector("#status");
const sideStatus = document.querySelector("#sideStatus");
const messageCount = document.querySelector("#messageCount");
const scrollArea = document.querySelector("#scrollArea");
const promptCards = document.querySelectorAll(".prompt-card");

const messages = [];

function updateShell(state, detail = "") {
  status.className = `status-pill ${state}`;
  const label = state === "busy" ? "Generating" : state === "error" ? "Error" : "Ready";
  status.innerHTML = `<span class="status-dot"></span>${detail || label}`;
  sideStatus.textContent = state === "busy" ? "Busy" : state === "error" ? "Error" : "Idle";
  messageCount.textContent = messages.length;
}

function syncEmptyState() {
  emptyState.hidden = messages.length > 0;
}

function addMessage(role, content) {
  const item = document.createElement("article");
  item.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "Y" : "AI";

  const body = document.createElement("div");
  body.className = "message-body";

  const meta = document.createElement("div");
  meta.className = "message-meta";
  meta.textContent = role === "user" ? "You" : model.options[model.selectedIndex].text;

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = content;

  body.append(meta, bubble);
  item.append(avatar, body);
  chat.append(item);
  scrollArea.scrollTop = scrollArea.scrollHeight;
  return bubble;
}

function setBusy(isBusy) {
  send.disabled = isBusy;
  input.disabled = isBusy;
  model.disabled = isBusy;
  document.body.classList.toggle("is-busy", isBusy);
}

async function sendMessage(content) {
  const trimmed = content.trim();
  if (!trimmed) {
    return;
  }

  input.value = "";
  addMessage("user", trimmed);
  messages.push({ role: "user", content: trimmed });
  syncEmptyState();
  updateShell("busy", "Generating");

  const assistantBubble = addMessage("assistant", "");
  assistantBubble.classList.add("streaming");
  setBusy(true);

  const startedAt = performance.now();
  let chunkCount = 0;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: model.value,
        messages,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let answer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }

      const token = decoder.decode(value, { stream: true });
      chunkCount += 1;
      answer += token;
      assistantBubble.textContent = answer;
      scrollArea.scrollTop = scrollArea.scrollHeight;
    }

    answer += decoder.decode();
    assistantBubble.textContent = answer;
    assistantBubble.classList.remove("streaming");
    messages.push({ role: "assistant", content: answer });

    const seconds = Math.max((performance.now() - startedAt) / 1000, 0.1);
    updateShell("ready", `${(chunkCount / seconds).toFixed(1)} chunks/s`);
  } catch (error) {
    assistantBubble.classList.remove("streaming");
    assistantBubble.textContent = `エラー: ${error.message}`;
    updateShell("error", "Failed");
  } finally {
    setBusy(false);
    syncEmptyState();
    input.focus();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

clear.addEventListener("click", () => {
  messages.length = 0;
  chat.replaceChildren();
  syncEmptyState();
  updateShell("ready");
  input.focus();
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    form.requestSubmit();
  }
});

promptCards.forEach((card) => {
  card.addEventListener("click", () => {
    input.value = card.dataset.prompt;
    input.focus();
  });
});

syncEmptyState();
updateShell("ready");
