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
const sessionList = document.querySelector("#sessionList");
const promptCards = document.querySelectorAll(".prompt-card");

// このUIではブラウザ側を「状態の持ち主」、Python側を「推論API」として分ける。
const messages = [];
let models = [];
let activeController = null;
let activeAssistant = null;
let currentSessionId = null;

// select の表示文字ではなく、APIから取得したメタ情報を信頼するための参照関数。
function selectedModelInfo() {
  return models.find((item) => item.name === model.value);
}

function renderMarkdown(markdownText) {
  if (!window.marked || !window.DOMPurify) {
    return null;
  }

  if (typeof marked.setOptions === "function") {
    marked.setOptions({
      gfm: true,
      breaks: true,
    });
  }

  const parse = typeof marked.parse === "function" ? marked.parse : marked;
  return DOMPurify.sanitize(parse(markdownText));
}

function setMessageContent(bubble, content, { markdown = false } = {}) {
  if (!markdown) {
    bubble.classList.remove("markdown");
    bubble.textContent = content;
    return;
  }

  const html = renderMarkdown(content);
  if (html === null) {
    bubble.classList.remove("markdown");
    bubble.textContent = content;
    return;
  }

  bubble.classList.add("markdown");
  bubble.innerHTML = html;
}

function iconSvg(path) {
  return `
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      ${path}
    </svg>
  `;
}

function iconButton(label, path) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.innerHTML = iconSvg(path);
  return button;
}

// 生成中・エラー・待機中の表示を一箇所に集約し、UI部品間の状態ずれを防ぐ。
function updateShell(state, detail = "") {
  status.className = `status-pill ${state}`;
  const label = state === "busy" ? "Generating" : state === "error" ? "Error" : "Ready";
  status.innerHTML = `<span class="status-dot"></span>${detail || label}`;
  sideStatus.textContent = state === "busy" ? "Busy" : state === "error" ? "Error" : "Idle";
  messageCount.textContent = messages.length;
}

// 空状態は messages の有無だけで決まるので、DOMの表示状態を派生値として扱う。
function syncEmptyState() {
  emptyState.hidden = messages.length > 0;
}

function sessionTitleFromMessages() {
  const firstUser = messages.find((message) => message.role === "user");
  return firstUser?.content?.trim().slice(0, 32) || "New chat";
}

async function loadSessions() {
  const response = await fetch("/api/sessions");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const sessions = await response.json();
  sessionList.replaceChildren();

  if (sessions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "session-empty";
    empty.textContent = "No saved chats";
    sessionList.append(empty);
    return;
  }

  for (const session of sessions) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "session-item";
    button.classList.toggle("active", session.id === currentSessionId);
    button.textContent = session.title;
    button.title = session.title;
    button.addEventListener("click", () => openSession(session.id));
    sessionList.append(button);
  }
}

async function saveCurrentSession() {
  if (messages.length === 0) {
    return;
  }

  const response = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: currentSessionId,
      title: sessionTitleFromMessages(),
      messages,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const session = await response.json();
  currentSessionId = session.id;
  await loadSessions();
}

function renderMessagesFromState() {
  chat.replaceChildren();

  for (const message of messages) {
    const rendered = addMessage(message.role, message.content, {
      markdown: message.role === "assistant",
    });

    if (message.role === "assistant" && message.metrics) {
      renderMetrics(rendered.metrics, message.metrics);
    }
  }

  syncEmptyState();
  updateShell("ready");
}

async function openSession(sessionId) {
  if (activeController) {
    return;
  }

  const response = await fetch(`/api/sessions/${sessionId}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const session = await response.json();
  currentSessionId = session.id;
  messages.length = 0;
  messages.push(...session.messages);
  renderMessagesFromState();
  await loadSessions();
}

// ユーザー入力は常にtextContentで表示し、アシスタント応答だけ完了後にMarkdown化する。
function formatMetric(value, suffix = "") {
  if (value === null || value === undefined) {
    return "-";
  }
  return `${value}${suffix}`;
}

function renderMetrics(target, metrics) {
  target.replaceChildren();

  const items = [
    ["prefill tps", formatMetric(metrics.prefill_tps)],
    ["decode tps", formatMetric(metrics.decode_tps)],
    ["generate tokens", formatMetric(metrics.generate_tokens)],
    ["response ms", formatMetric(metrics.response_ms, " ms")],
  ];

  for (const [label, value] of items) {
    const item = document.createElement("span");
    item.textContent = `${label}: ${value}`;
    target.append(item);
  }
}

function addMessage(role, content, { markdown = false } = {}) {
  const item = document.createElement("article");
  item.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "Y" : "AI";

  const body = document.createElement("div");
  body.className = "message-body";

  const meta = document.createElement("div");
  meta.className = "message-meta";
  meta.textContent = role === "user" ? "You" : selectedModelInfo()?.label || "AI";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  setMessageContent(bubble, content, { markdown });

  body.append(meta, bubble);

  const controls = document.createElement("div");
  controls.className = "message-actions";

  const metrics = document.createElement("div");
  metrics.className = "message-metrics";

  if (role === "assistant") {
    const regenerate = iconButton(
      "再生成",
      '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/>',
    );
    regenerate.addEventListener("click", () => regenerateAssistant(item));

    const continueButton = iconButton(
      "継続生成",
      '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    );
    continueButton.addEventListener("click", () => continueAssistant(item, bubble, metrics));

    controls.append(regenerate, continueButton);
    body.append(controls, metrics);
  }

  item.append(avatar, body);
  chat.append(item);
  scrollArea.scrollTop = scrollArea.scrollHeight;
  return { item, bubble, controls, metrics };
}

// モデル一覧はPython側の実行環境に依存するため、起動後にAPIから同期する。
async function loadModels() {
  const selectedModel = model.value;
  const response = await fetch("/api/models");

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  models = await response.json();
  model.replaceChildren();

  // モデルが無い場合でもUIは壊さず、送信だけ止める。
  if (models.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No Ollama models installed";
    model.append(option);
    send.disabled = true;
    return;
  }

  for (const item of models) {
    const option = document.createElement("option");
    option.value = item.name;
    option.textContent = item.label;
    model.append(option);
  }

  // 直前に選んでいたモデルがまだ存在する場合は、一覧更新後も選択を維持する。
  if (models.some((item) => item.name === selectedModel)) {
    model.value = selectedModel;
  }
}

// 推論中は同時送信やモデル変更を避け、サーバ側の1リクエスト生成と対応させる。
function setBusy(isBusy) {
  send.disabled = models.length === 0;
  input.disabled = isBusy;
  model.disabled = isBusy;
  send.setAttribute("aria-label", isBusy ? "Stop generation" : "Send message");
  send.querySelector("span").textContent = isBusy ? "■" : "↑";
  document.body.classList.toggle("is-busy", isBusy);
}

async function readChatStream(response, assistant, initialAnswer = "") {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = initialAnswer;
  let metrics = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }

      const event = JSON.parse(line);
      if (event.type === "token") {
        answer += event.text;
        assistant.content = answer;
        setMessageContent(assistant.bubble, answer, { markdown: true });
        scrollArea.scrollTop = scrollArea.scrollHeight;
      } else if (event.type === "done") {
        metrics = event.metrics;
      } else if (event.type === "error") {
        throw new Error(event.message);
      }
    }
  }

  buffer += decoder.decode();
  if (buffer.trim()) {
    const event = JSON.parse(buffer);
    if (event.type === "done") {
      metrics = event.metrics;
    }
  }

  setMessageContent(assistant.bubble, answer, { markdown: true });
  assistant.content = answer;
  assistant.bubble.classList.remove("streaming");
  if (metrics) {
    renderMetrics(assistant.metrics, metrics);
  }

  return { answer, metrics };
}

async function requestAssistant({ assistant, requestMessages, initialAnswer = "", signal }) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: model.value,
      messages: requestMessages,
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    const errorText = await response.text();
    throw new Error(errorText || `HTTP ${response.status}`);
  }

  return readChatStream(response, assistant, initialAnswer);
}

async function runGeneration({ assistant, requestMessages, onComplete, initialAnswer = "" }) {
  activeController = new AbortController();
  activeAssistant = assistant;
  assistant.content = initialAnswer;
  assistant.bubble.classList.add("streaming");
  assistant.metrics.replaceChildren();
  setBusy(true);
  updateShell("busy", "Generating");

  try {
    const result = await requestAssistant({
      assistant,
      requestMessages,
      initialAnswer,
      signal: activeController.signal,
    });

    onComplete(result.answer, result.metrics);
    saveCurrentSession().catch(() => {});
    updateShell("ready");
    loadModels().catch(() => {});
  } catch (error) {
    assistant.bubble.classList.remove("streaming");
    if (error.name === "AbortError") {
      if (assistant.content) {
        setMessageContent(assistant.bubble, assistant.content, { markdown: true });
        onComplete(assistant.content, null);
        saveCurrentSession().catch(() => {});
      }
      updateShell("ready", "Stopped");
      return;
    }
    setMessageContent(assistant.bubble, `エラー: ${error.message}`);
    updateShell("error", "Failed");
  } finally {
    activeController = null;
    activeAssistant = null;
    setBusy(false);
    syncEmptyState();
    input.focus();
  }
}

async function sendMessage(content) {
  const trimmed = content.trim();
  if (!trimmed || !model.value) {
    return;
  }

  input.value = "";
  addMessage("user", trimmed);
  // サーバへ送る履歴は OpenAI互換の role/content 形式に寄せておく。
  messages.push({ role: "user", content: trimmed });
  syncEmptyState();

  const assistant = addMessage("assistant", "");
  await runGeneration({
    assistant,
    requestMessages: [...messages],
    onComplete(answer, metrics) {
      messages.push({ role: "assistant", content: answer, metrics });
    },
  });
}

function assistantMessageIndex(item) {
  const assistantItems = [...chat.querySelectorAll(".message.assistant")];
  const assistantOrdinal = assistantItems.indexOf(item);
  if (assistantOrdinal < 0) {
    return -1;
  }

  let seenAssistants = -1;
  for (let i = 0; i < messages.length; i += 1) {
    if (messages[i].role === "assistant") {
      seenAssistants += 1;
      if (seenAssistants === assistantOrdinal) {
        return i;
      }
    }
  }

  return -1;
}

function removeDomFrom(item) {
  let current = item;
  while (current) {
    const next = current.nextElementSibling;
    current.remove();
    current = next;
  }
}

async function regenerateAssistant(item) {
  if (activeController) {
    return;
  }

  const index = assistantMessageIndex(item);
  if (index < 0) {
    return;
  }

  messages.splice(index, messages.length - index);
  removeDomFrom(item);
  const assistant = addMessage("assistant", "");
  await runGeneration({
    assistant,
    requestMessages: [...messages],
    onComplete(answer, metrics) {
      messages.push({ role: "assistant", content: answer, metrics });
    },
  });
}

async function continueAssistant(item, bubble, metrics) {
  if (activeController) {
    return;
  }

  const index = assistantMessageIndex(item);
  if (index < 0) {
    return;
  }

  const currentAnswer = messages[index].content;
  messages.splice(index + 1, messages.length - index - 1);
  let next = item.nextElementSibling;
  while (next) {
    const current = next;
    next = next.nextElementSibling;
    current.remove();
  }

  const continueRequest = [
    ...messages.slice(0, index + 1),
    {
      role: "user",
      content: "Continue from where you stopped. Do not repeat the previous text.",
    },
  ];

  await runGeneration({
    assistant: { bubble, metrics },
    requestMessages: continueRequest,
    initialAnswer: currentAnswer,
    onComplete(answer, nextMetrics) {
      messages[index].content = answer;
      messages[index].metrics = nextMetrics;
    },
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (activeController) {
    activeController.abort();
    return;
  }
  sendMessage(input.value);
});

clear.addEventListener("click", () => {
  // 会話履歴と表示DOMの両方を消すことで、次の送信を完全な新規会話にする。
  currentSessionId = null;
  messages.length = 0;
  chat.replaceChildren();
  syncEmptyState();
  updateShell("ready");
  loadSessions().catch(() => {});
  input.focus();
});

input.addEventListener("keydown", (event) => {
  // textarea では Enter を改行に残し、Cmd/Ctrl+Enter だけ送信に割り当てる。
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    form.requestSubmit();
  }
});

promptCards.forEach((card) => {
  card.addEventListener("click", () => {
    // 例文は即送信せず、編集できる状態で入力欄に入れる。
    input.value = card.dataset.prompt;
    input.focus();
  });
});

async function init() {
  // 初期化中は送信できないようにし、空のモデル名で /api/chat を呼ばない。
  setBusy(true);
  updateShell("busy", "Loading models");

  try {
    await Promise.all([loadModels(), loadSessions()]);
    updateShell(models.length === 0 ? "error" : "ready", models.length === 0 ? "No models" : "");
  } catch (error) {
    updateShell("error", "Model list failed");
  } finally {
    setBusy(false);
    syncEmptyState();
    input.focus();
  }
}

init();
