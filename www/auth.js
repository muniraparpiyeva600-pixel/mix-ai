const ADMIN_TELEGRAM_ID = "7433342765";
const BOT_USERNAME = "rpauthorization_bot";
const SERVER_URL = "https://myname4455.pythonanywhere.com";

function generateAuthCode() {
  return "MIX" + Math.floor(100000 + Math.random() * 900000);
}

function startTelegramLogin() {
  const code = generateAuthCode();
  localStorage.setItem("mixai_pending_code", code);

  window.open(`https://t.me/${BOT_USERNAME}?start=${code}`, "_blank");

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
    const res = await fetch(`${SERVER_URL}/check-auth?code=${encodeURIComponent(code)}`);
    const data = await res.json();

    if (!data.ok || !data.user) {
      return alert("Tasdiqlash topilmadi! Botda START tugmasini bosganingizga ishonch hosil qiling.");
    }

    const user = data.user;
    localStorage.setItem("mixai_user", JSON.stringify(user));
    localStorage.removeItem("mixai_pending_code");

    const isAdmin = String(user.id) === ADMIN_TELEGRAM_ID;
    localStorage.setItem("mixai_is_admin", isAdmin ? "true" : "false");

    if (typeof initBilling === "function") {
      await initBilling("tg_" + user.id);
    }

    alert(`Xush kelibsiz, ${user.name}!`);
    location.reload();
  } catch (err) {
    alert("Server bilan bog'lanishda xato: " + (err.message || err));
  }
}

function signOutUser() {
  localStorage.removeItem("mixai_user");
  localStorage.removeItem("mixai_guest");
  localStorage.removeItem("mixai_is_admin");
  location.reload();
}
