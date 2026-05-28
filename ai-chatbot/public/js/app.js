/**
 * Frontend chat application.
 *
 * Conversation memory: `messages` array holds { role, content } for multi-turn chat.
 * Each send POSTs the full history; the server prepends the system prompt.
 *
 * Cancellation: AbortController aborts the in-flight fetch; backend sees req close.
 */
import { consumeSseStream, parseSseData } from "./sse-parser.js";

/** @type {{ role: 'user'|'assistant'|'system', content: string }[]} */
const messages = [];

let abortController = null;
let isStreaming = false;

const els = {
  messages: document.getElementById("messages"),
  input: document.getElementById("userInput"),
  sendBtn: document.getElementById("sendBtn"),
  stopBtn: document.getElementById("stopBtn"),
  status: document.getElementById("statusPill"),
};

function setStatus(text, variant = "") {
  els.status.textContent = text;
  els.status.className = `status-pill ${variant}`.trim();
}

function setUiStreaming(streaming) {
  isStreaming = streaming;
  els.sendBtn.disabled = streaming;
  els.stopBtn.disabled = !streaming;
  els.input.disabled = streaming;
}

function scrollToBottom() {
  els.messages.scrollTop = els.messages.scrollHeight;
}

function removeEmptyState() {
  const empty = els.messages.querySelector(".empty-state");
  if (empty) empty.remove();
}

/**
 * @param {'user'|'assistant'} role
 * @param {string} content
 * @param {{ streaming?: boolean }} opts
 * @returns {HTMLElement}
 */
function appendMessageEl(role, content, opts = {}) {
  removeEmptyState();

  const wrap = document.createElement("div");
  wrap.className = `message ${role}${opts.streaming ? " streaming" : ""}`;

  const label = document.createElement("div");
  label.className = "message-role";
  label.textContent = role;

  const body = document.createElement("div");
  body.className = "message-body";
  body.textContent = content;

  wrap.append(label, body);
  els.messages.appendChild(wrap);
  scrollToBottom();
  return wrap;
}

function autoResizeTextarea() {
  els.input.style.height = "auto";
  els.input.style.height = `${Math.min(els.input.scrollHeight, 160)}px`;
}

async function sendMessage() {
  const text = els.input.value.trim();
  if (!text || isStreaming) return;

  messages.push({ role: "user", content: text });
  appendMessageEl("user", text);

  els.input.value = "";
  autoResizeTextarea();

  const assistantEl = appendMessageEl("assistant", "", { streaming: true });
  const assistantBody = assistantEl.querySelector(".message-body");

  abortController = new AbortController();
  setUiStreaming(true);
  setStatus("Connecting…", "active");

  let assistantContent = "";

  try {
    const response = await fetch("/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
      signal: abortController.signal,
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.error || `HTTP ${response.status}`);
    }

    if (!response.body) {
      throw new Error("No response body for streaming");
    }

    await consumeSseStream(response.body, (sseEvent) => {
      const payload = parseSseData(sseEvent.data);

      switch (sseEvent.event) {
        case "status": {
          const phase =
            typeof payload === "object" ? payload.phase : payload;
          setStatus(phase === "streaming" ? "Streaming…" : "Thinking…", "active");
          break;
        }
        case "token": {
          const chunk =
            typeof payload === "object" ? payload.content : String(payload);
          assistantContent += chunk;
          assistantBody.textContent = assistantContent;
          scrollToBottom();
          break;
        }
        case "done": {
          assistantEl.classList.remove("streaming");
          const cancelled =
            typeof payload === "object" && payload.cancelled;
          setStatus(
            cancelled ? "Stopped" : "Ready",
            cancelled ? "" : ""
          );
          if (typeof payload === "object" && payload.latencyMs != null) {
            console.info("[chat] stream done", payload);
          }
          break;
        }
        case "error": {
          const msg =
            typeof payload === "object"
              ? payload.message
              : String(payload);
          throw new Error(msg);
        }
        default:
          break;
      }
    });

    messages.push({ role: "assistant", content: assistantContent });
  } catch (err) {
    assistantEl.classList.remove("streaming");

    if (err.name === "AbortError") {
      setStatus("Stopped");
      if (assistantContent) {
        messages.push({ role: "assistant", content: assistantContent });
        assistantBody.textContent = assistantContent + "\n\n[stopped]";
      } else {
        assistantEl.remove();
      }
      return;
    }

    setStatus("Error", "error");
    assistantBody.textContent = `Error: ${err.message}`;
    console.error("[chat] error", err);
  } finally {
    setUiStreaming(false);
    abortController = null;
    if (!els.status.classList.contains("error")) {
      setStatus("Ready");
    }
  }
}

function stopGeneration() {
  if (abortController) {
    abortController.abort();
    setStatus("Stopping…", "active");
  }
}

els.sendBtn.addEventListener("click", sendMessage);
els.stopBtn.addEventListener("click", stopGeneration);

els.input.addEventListener("input", autoResizeTextarea);

els.input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});
