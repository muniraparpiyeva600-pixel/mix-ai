const STORAGE_KEY = "mix_ai_providers_v1";
const COOLDOWN_MS = 60 * 60 * 1000; // 1 soatga vaqtincha to'xtatish

// Mashhur AI provayderlar bazasi (qidiruv va tekshirish uchun)
const KNOWN_AIS = {
  gemini: {
    name: "Gemini",
    type: "gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
    model: "gemini-1.5-flash"
  },
  "free.ai": {
    name: "free.ai",
    type: "openai",
    url: "https://api.free.ai/v1/chat/completions",
    model: "gpt-4o-mini"
  },
  openai: {
    name: "OpenAI",
    type: "openai",
    url: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4o-mini"
  },
  deepseek: {
    name: "DeepSeek",
    type: "openai",
    url: "https://api.deepseek.com/v1/chat/completions",
    model: "deepseek-chat"
  },
  groq: {
    name: "Groq",
    type: "openai",
    url: "https://api.groq.com/openai/v1/chat/completions",
    model: "llama-3.3-70b-versatile"
  },
  mistral: {
    name: "Mistral",
    type: "openai",
    url: "https://api.mistral.ai/v1/chat/completions",
    model: "mistral-small-latest"
  },
  openrouter: {
    name: "OpenRouter",
    type: "openai",
    url: "https://openrouter.ai/api/v1/chat/completions",
    model: "openai/gpt-4o-mini"
  }
};

function defaultProviders() {
  return [
    {
      id: "gemini",
      name: "Gemini",
      type: "gemini",
      url: KNOWN_AIS.gemini.url,
      model: KNOWN_AIS.gemini.model,
      apiKey: "",
      disabledUntil: 0,
      lastReason: ""
    },
    {
      id: "free.ai",
      name: "free.ai",
      type: "openai",
      url: KNOWN_AIS["free.ai"].url,
      model: KNOWN_AIS["free.ai"].model,
      apiKey: "",
      disabledUntil: 0,
      lastReason: ""
    }
  ];
}

let providers = loadProviders();
let selectedProviderId = null;

function loadProviders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProviders();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : defaultProviders();
  } catch {
    return defaultProviders();
  }
}

function saveProviders() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(providers));
}

function isPaused(ai) {
  return ai.disabledUntil && Date.now() < ai.disabledUntil;
}

function renderAIStrip() {
  const strip = document.getElementById("aiStrip");
  const activeCountText = document.getElementById("activeCountText");
  strip.innerHTML = "";

  let activeCount = 0;
  providers.forEach((ai) => {
    const paused = isPaused(ai);
    const hasKey = Boolean(ai.apiKey && ai.apiKey.trim());
    if (!paused && hasKey) activeCount++;

    const chip = document.createElement("button");
    chip.className = "ai-chip";
    const dotClass = paused ? "dot paused" : hasKey ? "dot" : "dot nokey";
    const label = paused
      ? `${ai.name} (to'xtatilgan)`
      : hasKey
      ? ai.name
      : `${ai.name} (API key kerak)`;

    chip.innerHTML = `<span class="${dotClass}"></span><span>${label}</span>`;
    chip.onclick = () => openManageModal(ai.id);
    strip.appendChild(chip);
  });

  activeCountText.textContent = `${activeCount} ta AI faol / ${providers.length} ta jami`;
}

function appendMessage(role, text, meta = "", sourcesHtml = "") {
  const chat = document.getElementById("chatArea");
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  if (meta) {
    const m = document.createElement("div");
    m.className = "msg-meta";
    m.textContent = meta;
    div.appendChild(m);
  }
  const content = document.createElement("div");
  content.textContent = text;
  div.appendChild(content);

  if (sourcesHtml) {
    const s = document.createElement("div");
    s.className = "sources-box";
    s.innerHTML = sourcesHtml;
    div.appendChild(s);
  }

  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

function pauseAI(ai, reason) {
  ai.disabledUntil = Date.now() + COOLDOWN_MS;
  ai.lastReason = reason;
  saveProviders();
  renderAIStrip();
}

async function callGemini(ai, promptText) {
  const sep = ai.url.includes("?") ? "&" : "?";
  const endpoint = `${ai.url}${sep}key=${encodeURIComponent(ai.apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }]
    })
  });

  if (res.status === 429 || res.status === 402 || res.status === 403) {
    pauseAI(ai, `Limit/token tugadi (HTTP ${res.status})`);
    return null;
  }
  if (!res.ok) return null;

  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

async function callOpenAICompatible(ai, promptText) {
  const res = await fetch(ai.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ai.apiKey}`
    },
    body: JSON.stringify({
      model: ai.model || "gpt-4o-mini",
      messages: [{ role: "user", content: promptText }]
    })
  });

  if (res.status === 429 || res.status === 402 || res.status === 403) {
    pauseAI(ai, `Limit/token tugadi (HTTP ${res.status})`);
    return null;
  }
  if (!res.ok) return null;

  const data = await res.json();
  return data?.choices?.[0]?.message?.content || null;
}

async function askProvider(ai, promptText) {
  if (!ai.apiKey || !ai.apiKey.trim()) return null;
  if (isPaused(ai)) return null;

  try {
    if (ai.type === "gemini") {
      return await callGemini(ai, promptText);
    }
    return await callOpenAICompatible(ai, promptText);
  } catch {
    return null;
  }
}

async function handleSend() {
  const input = document.getElementById("questionInput");
  const question = input.value.trim();
  if (!question) return;

  input.value = "";
  appendMessage("user", question);

  const activeAIs = providers.filter((ai) => ai.apiKey && !isPaused(ai));
  if (activeAIs.length === 0) {
    appendMessage(
      "bot",
      "Hech bir AI da API key kiritilmagan yoki hammasi vaqtincha to'xtatilgan. Yuqoridagi AI nomiga bosib API kalit kiriting.",
      "Mix AI"
    );
    return;
  }

  const loadingMsg = appendMessage(
    "bot",
    `${activeAIs.map((a) => a.name).join(", ")} tahlil qilmoqda...`,
    "Mix AI"
  );

  // Hamma faol AI'lardan parallel javob olish
  const results = await Promise.all(
    activeAIs.map(async (ai) => {
      const answer = await askProvider(ai, question);
      return answer ? { name: ai.name, answer, ai } : null;
    })
  );

  const validResults = results.filter(Boolean);
  loadingMsg.remove();

  if (validResults.length === 0) {
    appendMessage(
      "bot",
      "Hozircha AI'lardan javob olib bo'lmadi. Ba'zilarining limiti tugagan bo'lishi mumkin va ular avtomatik vaqtincha to'xtatildi.",
      "Mix AI"
    );
    return;
  }

  // Agar faqat 1 ta AI javob bergan bo'lsa — shuni o'zini ko'rsatamiz
  if (validResults.length === 1) {
    appendMessage(
      "bot",
      validResults[0].answer,
      `Mix AI (${validResults[0].name})`
    );
    return;
  }

  // Bir nechta javobni birlashtirish (Synthesizer)
  const synthesizerAI =
    validResults.find((r) => r.ai.type === "gemini")?.ai || validResults[0].ai;

  const combinedPrompt = [
    `Foydalanuvchi savoli: ${question}`,
    "",
    "Turli sun'iy intellektlarning javoblari:",
    ...validResults.map((r, i) => `${i + 1}) ${r.name}: ${r.answer}`),
    "",
    "Iltimos, yuqoridagi javoblarni tahlil qilib, eng to'g'ri, kuchli va mukammal bitta yakuniy javobni o'zbek tilida tuzib ber."
  ].join("
");

  const finalAnswer = await askProvider(synthesizerAI, combinedPrompt);
  const sourcesLine = `Birlashtirilgan manbalar: ${validResults.map((r) => r.name).join(" + ")}`;

  appendMessage(
    "bot",
    finalAnswer || validResults[0].answer,
    "Mix AI (Birlashtirilgan javob)",
    sourcesLine
  );
}

// Modal: Yangi AI qo'shish
const addModal = document.getElementById("addModal");
document.getElementById("openAddModalBtn").onclick = () => {
  addModal.classList.remove("hidden");
  document.getElementById("checkStatus").textContent = "";
  document.getElementById("aiConfigFields").classList.add("hidden");
};
document.getElementById("closeAddModalBtn").onclick = () => addModal.classList.add("hidden");

document.getElementById("checkAiBtn").onclick = async () => {
  const rawName = document.getElementById("aiNameInput").value.trim();
  const statusEl = document.getElementById("checkStatus");
  const fields = document.getElementById("aiConfigFields");

  if (!rawName) {
    statusEl.textContent = "Avval AI nomini yozing.";
    return;
  }

  const key = rawName.toLowerCase();
  statusEl.textContent = "Internetdan tekshirilmoqda...";

  if (KNOWN_AIS[key]) {
    const info = KNOWN_AIS[key];
    document.getElementById("aiUrlInput").value = info.url;
    document.getElementById("aiModelInput").value = info.model;
    statusEl.textContent = `Topildi: ${info.name}. API kalitini kiriting va saqlang.`;
    fields.classList.remove("hidden");
    return;
  }

  // Noma'lum AI uchun URL ni qo'lda kiritish imkonini beramiz
  statusEl.textContent = `Bazadan topilmadi. Agar "${rawName}" haqiqiy AI bo'lsa, uning API URL va API kalitini kiriting.`;
  document.getElementById("aiUrlInput").value = "";
  document.getElementById("aiModelInput").value = "";
  fields.classList.remove("hidden");
};

document.getElementById("saveAiBtn").onclick = () => {
  const name = document.getElementById("aiNameInput").value.trim();
  const url = document.getElementById("aiUrlInput").value.trim();
  const model = document.getElementById("aiModelInput").value.trim();
  const apiKey = document.getElementById("aiKeyInput").value.trim();

  if (!name || !url || !apiKey) {
    document.getElementById("checkStatus").textContent = "Nomi, API URL va API key to'ldirilishi shart.";
    return;
  }

  const key = name.toLowerCase();
  providers.push({
    id: `${key}-${Date.now()}`,
    name,
    type: key === "gemini" ? "gemini" : "openai",
    url,
    model,
    apiKey,
    disabledUntil: 0,
    lastReason: ""
  });

  saveProviders();
  renderAIStrip();
  addModal.classList.add("hidden");
  document.getElementById("aiNameInput").value = "";
  document.getElementById("aiKeyInput").value = "";
};

// Modal: Mavjud AI ni boshqarish
const manageModal = document.getElementById("manageModal");
function openManageModal(id) {
  const ai = providers.find((p) => p.id === id);
  if (!ai) return;
  selectedProviderId = id;

  document.getElementById("manageTitle").textContent = ai.name;
  document.getElementById("manageKeyInput").value = ai.apiKey || "";
  document.getElementById("manageUrlInput").value = ai.url || "";

  const statusEl = document.getElementById("manageStatus");
  if (isPaused(ai)) {
    const mins = Math.ceil((ai.disabledUntil - Date.now()) / 60000);
    statusEl.textContent = `Vaqtincha to'xtatilgan (${mins} daqiqa qoldi). Sabab: ${ai.lastReason || "Limit tugagan"}`;
  } else if (ai.apiKey) {
    statusEl.textContent = "Holati: Faol";
  } else {
    statusEl.textContent = "Holati: API key kiritilmagan";
  }

  manageModal.classList.remove("hidden");
}

document.getElementById("closeManageModalBtn").onclick = () => manageModal.classList.add("hidden");

document.getElementById("updateAiBtn").onclick = () => {
  const ai = providers.find((p) => p.id === selectedProviderId);
  if (!ai) return;
  ai.apiKey = document.getElementById("manageKeyInput").value.trim();
  ai.url = document.getElementById("manageUrlInput").value.trim();
  saveProviders();
  renderAIStrip();
  manageModal.classList.add("hidden");
};

document.getElementById("reactivateAiBtn").onclick = () => {
  const ai = providers.find((p) => p.id === selectedProviderId);
  if (!ai) return;
  ai.disabledUntil = 0;
  ai.lastReason = "";
  saveProviders();
  renderAIStrip();
  manageModal.classList.add("hidden");
};

document.getElementById("deleteAiBtn").onclick = () => {
  providers = providers.filter((p) => p.id !== selectedProviderId);
  saveProviders();
  renderAIStrip();
  manageModal.classList.add("hidden");
};

document.getElementById("sendBtn").onclick = handleSend;
document.getElementById("questionInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

renderAIStrip();
