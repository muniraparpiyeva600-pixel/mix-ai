const SERVER_URL = "https://myname4455.pythonanywhere.com";
const REVENUECAT_ANDROID_KEY = "goog_BU_YERGA_OZ_KALITINGIZNI_QOYING";
const ENTITLEMENT_ID = "pro";
let receiptCooldownUntil = 0;

function previewReceiptName(input) {
  const el = document.getElementById("receipt-file-name");
  if (input.files && input.files[0]) {
    el.textContent = "Tanlangan rasm: " + input.files[0].name;
  }
}

async function submitReceiptForCheck() {
  const now = Date.now();
  if (now < receiptCooldownUntil) {
    const leftSec = Math.ceil((receiptCooldownUntil - now) / 1000);
    return alert(`Iltimos, ${leftSec} soniyadan so'ng qayta urinib ko'ring.`);
  }

  const fileInput = document.getElementById("receipt-file");
  const timeVal = document.getElementById("receipt-time").value.trim();
  const cardVal = document.getElementById("receipt-card").value.trim();

  if (!fileInput.files || !fileInput.files[0]) {
    return alert("Avval + tugmasini bosib chek rasmini tanlang!");
  }
  if (!timeVal || !cardVal) {
    return alert("Chek vaqti va karta oxirgi 4 raqamini kiriting!");
  }

  const reader = new FileReader();
  reader.onload = async function () {
    const savedUser = JSON.parse(localStorage.getItem("mixai_user") || "{}");
    try {
      const res = await fetch(`${SERVER_URL}/verify-receipt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: reader.result,
          time: timeVal,
          card: cardVal,
          user_id: savedUser.id || "guest"
        })
      });
      const data = await res.json();

      if (data.ok) {
        localStorage.setItem("mixai_is_pro", "true");
        if (typeof checkSession === "function") checkSession();
        alert(data.message || "Tabriklaymiz! Mix AI Pro faollashtirildi!");
      } else {
        receiptCooldownUntil = Date.now() + 2 * 60 * 1000;
        alert(`Noto'g'ri: ${data.error}\nIltimos, 2 daqiqadan so'ng qayta urining.`);
      }
    } catch (err) {
      alert("Server bilan bog'lanishda xato: " + err.message);
    }
  };
  reader.readAsDataURL(fileInput.files[0]);
}

async function initBilling(userUid = null) {
  if (!window.Capacitor || !Capacitor.isNativePlatform()) return;
  try {
    const { Purchases } = Capacitor.Plugins;
    await Purchases.configure({
      apiKey: REVENUECAT_ANDROID_KEY,
      appUserID: userUid || undefined,
    });
    await checkProStatus();
  } catch (err) {
    console.error("Billing init xatosi:", err);
  }
}

async function checkProStatus() {
  try {
    const { Purchases } = Capacitor.Plugins;
    const { customerInfo } = await Purchases.getCustomerInfo();
    const isPro = typeof customerInfo.entitlements.active[ENTITLEMENT_ID] !== "undefined";
    localStorage.setItem("mixai_is_pro", isPro ? "true" : "false");
    if (typeof checkSession === "function") checkSession();
    return isPro;
  } catch (err) {
    return false;
  }
}

async function buyMixAIPro() {
  if (!window.Capacitor || !Capacitor.isNativePlatform()) {
    alert("To'lov faqat Google Play orqali o'rnatilgan Android ilovada ishlaydi.");
    return;
  }
  try {
    const { Purchases } = Capacitor.Plugins;
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current || current.availablePackages.length === 0) {
      return alert("Hozircha sotuvda obuna paketlari topilmadi (Google Play Console / RevenueCat ni sozlang).");
    }
    const { customerInfo } = await Purchases.purchasePackage({
      aPackage: current.availablePackages[0],
    });
    if (typeof customerInfo.entitlements.active[ENTITLEMENT_ID] !== "undefined") {
      localStorage.setItem("mixai_is_pro", "true");
      if (typeof checkSession === "function") checkSession();
      alert("Tabriklaymiz! Mix AI Pro faollashtirildi!");
    }
  } catch (err) {
    if (!err.userCancelled) {
      alert("To'lov xatosi: " + (err.message || err));
    }
  }
}

async function restorePurchases() {
  if (!window.Capacitor || !Capacitor.isNativePlatform()) {
    return alert("Xaridni tiklash faqat Android ilovada ishlaydi.");
  }
  try {
    const { Purchases } = Capacitor.Plugins;
    const { customerInfo } = await Purchases.restorePurchases();
    const isPro = typeof customerInfo.entitlements.active[ENTITLEMENT_ID] !== "undefined";
    if (isPro) {
      localStorage.setItem("mixai_is_pro", "true");
      if (typeof checkSession === "function") checkSession();
      alert("Mix AI Pro obunangiz tiklandi!");
    } else {
      alert("Bu Google akkauntda faol Pro obuna topilmadi.");
    }
  } catch (err) {
    alert("Tiklashda xato: " + (err.message || err));
  }
}
