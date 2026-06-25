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

// このUIではブラウザ側を「状態の持ち主」、Python側を「推論API」として分ける。
const messages = [];
let models = [];

// select の表示文字ではなく、APIから取得したメタ情報を信頼するための参照関数。
function selectedModelInfo() {
  return models.find((item) => item.name === model.value);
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

// メッセージDOMは textContent で組み立て、モデル出力をHTMLとして解釈しない。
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
  meta.textContent = role === "user" ? "You" : selectedModelInfo()?.label || "AI";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = content;

  body.append(meta, bubble);
  item.append(avatar, body);
  chat.append(item);
  scrollArea.scrollTop = scrollArea.scrollHeight;
  return bubble;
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
    option.textContent = "No installed models";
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
  send.disabled = isBusy || models.length === 0;
  input.disabled = isBusy;
  model.disabled = isBusy;
  document.body.classList.toggle("is-busy", isBusy);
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
  updateShell("busy", "Generating");

  const assistantBubble = addMessage("assistant", "");
  assistantBubble.classList.add("streaming");
  setBusy(true);

  const startedAt = performance.now();
  let chunkCount = 0;

  try {
    // /api/chat はテキストを一括返却せず、生成済みの断片を順次返す。
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: model.value,
        messages,
      }),
    });

    if (!response.ok || !response.body) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let answer = "";

    // stream: true を指定して、UTF-8のマルチバイト文字が分割されても壊れないようにする。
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
    // 完成したアシスタント応答だけを履歴に入れ、次の入力で文脈として送る。
    messages.push({ role: "assistant", content: answer });

    // 厳密な token/sec ではなく、ストリームの進み具合を見るための簡易指標。
    const seconds = Math.max((performance.now() - startedAt) / 1000, 0.1);
    updateShell("ready", `${(chunkCount / seconds).toFixed(1)} chunks/s`);
    loadModels().catch(() => {});
  } catch (error) {
    // 失敗した応答も会話欄に残し、どの入力で失敗したか分かるようにする。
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
  // 会話履歴と表示DOMの両方を消すことで、次の送信を完全な新規会話にする。
  messages.length = 0;
  chat.replaceChildren();
  syncEmptyState();
  updateShell("ready");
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
    await loadModels();
    updateShell("ready");
  } catch (error) {
    updateShell("error", "Model list failed");
  } finally {
    setBusy(false);
    syncEmptyState();
    input.focus();
  }
}

init();
