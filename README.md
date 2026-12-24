# Mix AI (Android APK)

Mix AI — bir nechta sun'iy intellektni (Gemini, free.ai va boshqalar) birlashtiruvchi platforma.

## Imkoniyatlar
- Bir vaqtning o'zida barcha faol AI'lardan javob olish va yakuniy kuchli javobga birlashtirish.
- `+` tugmasi orqali yangi AI qo'shish va `localStorage` da doimo saqlash.
- Biror AI ning tokeni/limiti tugasa (`429`, `402`, `403`), xatolik chiqmasligi uchun uni avtomatik 1 soatga vaqtincha to'xtatish.
- GitHub Actions orqali avtomatik Android APK yig'ish.

## Logotipni qo'shish
Yuklab olgan logotipingizni:
- `www/icon.png` (ilova ichida ko'rinishi uchun)
- `assets/icon.png` (Android ilova ikonkasi bo'lishi uchun)
joylang.

## Termux'dan GitHub'ga yuklash
```bash
unzip mix-ai-project.zip -d mix-ai
cd mix-ai
git init
git add .
git commit -m "Initial Mix AI commit"
git branch -M main
git remote add origin https://github.com/USERNAME/mix-ai.git
git push -u origin main
```
Shundan so'ng GitHub'dagi **Actions** bo'limidan tayyor **Mix-AI-debug-apk** faylini yuklab olasiz.
