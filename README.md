# Mix AI (Full Project v2)

Ushbu ZIP ichida (ortiqcha `p`siz):
- `package.json` — toʻgʻri JSON formatda (Capacitor + RevenueCat)
- `capacitor.config.json` — Android sozlamalari
- `.github/workflows/build.yml` — GitHub Actions orqali APK yigʻuvchi fayl
- `www/index.html` — Mix AI asosiy ilovasi (+ chek yuklash, vaqt va karta 4 raqami bilan)
- `www/auth.js` — `@rpauthorization_bot` orqali roʻyxatdan oʻtish
- `www/billing.js` — `myname4455.pythonanywhere.com/verify-receipt` ga chek yuborish + 2 daqiqa kutish taymeri + RevenueCat
- `flask_app.py` — PythonAnywhere uchun Flask + Webhook + Gemini API chek tekshiruvchi server

## Termux’da ochish va GitHub’ga yuborish:
```bash
unzip -o ~/storage/downloads/mix-ai-full-v2.zip -d ~/mix-ai
cd ~/mix-ai
git add .
git commit -m "Mix AI v2: receipt upload + PythonAnywhere Gemini verification"
git push
```
