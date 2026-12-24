// Admin email
const ADMIN_EMAIL = "muniraparpiyeva600@gmail.com";

// Google orqali kirish (ChatGPT kabi)
async function signInWithGoogle() {
  try {
    const GoogleAuth = Capacitor.Plugins.GoogleAuth;
    await GoogleAuth.initialize({
      clientId: "SIZNING_WEB_CLIENT_ID.apps.googleusercontent.com",
      scopes: ["profile", "email"],
      grantOfflineAccess: true,
    });

    const user = await GoogleAuth.signIn();
    console.log("Kirgan foydalanuvchi:", user);

    // Ma'lumotlarni saqlash
    localStorage.setItem("mixai_user", JSON.stringify({
      email: user.email,
      name: user.name,
      imageUrl: user.imageUrl,
      id: user.id
    }));

    // Admin ekanligini tekshirish
    const isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    localStorage.setItem("mixai_is_admin", isAdmin ? "true" : "false");

    // Agar RevenueCat (to'lov) ulangan bo'lsa, foydalanuvchi ID sini bog'lash
    if (typeof initBilling === "function") {
      await initBilling(user.id);
    }

    updateAuthUI(user, isAdmin);
    alert("Xush kelibsiz, " + user.name + "!");
  } catch (err) {
    console.error("Google Sign-In xatosi:", err);
    alert("Kirishda xatolik: " + (err.message || err));
  }
}

// Akkauntdan chiqish
async function signOutGoogle() {
  try {
    await Capacitor.Plugins.GoogleAuth.signOut();
  } catch (e) {}
  localStorage.removeItem("mixai_user");
  localStorage.removeItem("mixai_is_admin");
  location.reload();
}

// UI ni yangilash
function updateAuthUI(user, isAdmin) {
  const loginBtn = document.getElementById("google-login-btn");
  const profileBox = document.getElementById("user-profile-box");
  const adminPanelBtn = document.getElementById("admin-panel-btn");

  if (user) {
    if (loginBtn) loginBtn.style.display = "none";
    if (profileBox) {
      profileBox.style.display = "block";
      profileBox.innerHTML = `
        <span>${user.name} (${user.email})</span>
        <button onclick="signOutGoogle()">Chiqish</button>
      `;
    }
    if (adminPanelBtn) {
      adminPanelBtn.style.display = isAdmin ? "block" : "none";
    }
  }
}

// Ilova ochilganda avval kirgan foydalanuvchini tekshirish
document.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem("mixai_user");
  if (saved) {
    const user = JSON.parse(saved);
    const isAdmin = localStorage.getItem("mixai_is_admin") === "true";
    updateAuthUI(user, isAdmin);
  }
});
