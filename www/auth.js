const ADMIN_TELEGRAM_ID = "7433342765";
const BOT_USERNAME = "rpauthorization_bot";
const BOT_TOKEN = "9087625587:AAF1nN6eQCTitsKJDsfSwz8iFFFI8iIFSW4";

function generateAuthCode() {
  return "MIX" + Math.floor(100000 + Math.random() * 900000);
}

function startTelegramLogin() {
  const code = generateAuthCode();
  localStorage.setItem("mixai_pending_code", code);

  const botUrl = `https://t.me/${BOT_USERNAME}?start=${code}`;
  window.open(botUrl, "_blank");

  const statusEl = document.getElementById("tg-auth-status");
  if (statusEl) {
    statusEl.innerHTML = `
      <p style="color:#38bdf8; font-size:13px; margin-top:8px;">
        Botda <b>START</b> tugmasini bosing, keyin pastdagi tugmani bosing:
      </p>
      <button class="btn-primary" style="width:100%; margin-top:6px;" onclick="verifyTelegramLogin()">
        ✅ Tasdiqladim, kirish
      </button>
    `;
  }
}

async function verifyTelegramLogin() {
  const code = localStorage.getItem("mixai_pending_code");
  if (!code) return alert("Avval Telegram orqali kirish tugmasini bosing!");

  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getUpdates`);
    const data = await res.json();
    if (!data.ok) return alert("Bot bilan bog'lanishda xato.");

    const match = data.result
      .slice()
      .reverse()
      .find(u => u.message && u.message.text && u.message.text.includes(code));

    if (!match) {
      return alert("Tasdiqlash topilmadi! Botda START tugmasini bosganingizga ishonch hosil qiling.");
    }

    const from = match.message.from;
    const user = {
      id: String(from.id),
      name: [from.first_name, from.last_name].filter(Boolean).join(" "),
      username: from.username ? "@" + from.username : "username yo'q"
    };

    localStorage.setItem("mixai_user", JSON.stringify(user));
    localStorage.removeItem("mixai_pending_code");

    const isAdmin = user.id === ADMIN_TELEGRAM_ID;
    localStorage.setItem("mixai_is_admin", isAdmin ? "true" : "false");

    if (typeof initBilling === "function") {
      await initBilling("tg_" + user.id);
    }

    alert(`Xush kelibsiz, ${user.name}!`);
    location.reload();
  } catch (err) {
    alert("Internet yoki bot xatosi: " + (err.message || err));
  }
}

function signOutUser() {
  localStorage.removeItem("mixai_user");
  localStorage.removeItem("mixai_guest");
  localStorage.removeItem("mixai_is_admin");
  location.reload();
}
