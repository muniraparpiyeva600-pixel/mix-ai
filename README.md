# Mix AI (Full Project v3)

Bu yangilangan ZIP faylda:
- `www/auth.js` — toʻgʻridan-toʻgʻri `https://myname4455.pythonanywhere.com/check-auth` orqali tasdiqlash (`getUpdates` xatosi bartaraf etilgan).
- `www/billing.js` — chek yuklash (+), vaqt, karta 4 raqami, 2 daqiqa kutish taymeri va RevenueCat.
- `www/index.html` — toʻliq Mix AI interfeysi.
- `flask_app.py` — PythonAnywhere uchun Flask + Webhook + `/check-auth` + `/verify-receipt`.
- `package.json`, `capacitor.config.json`, `.github/workflows/build.yml`.

## Termux’da ochish va GitHub’ga yuborish:
```bash
unzip -o ~/storage/downloads/mix-ai-full-v3.zip -d ~/mix-ai
cd ~/mix-ai
git add .
git commit -m "Mix AI v3: fixed /check-auth Telegram login + receipt check"
git push
```
