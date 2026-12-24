import json
import requests
from flask import Flask, request, jsonify
import telebot

BOT_TOKEN = "9087625587:AAF1nN6eQCTitsKJDsfSwz8iFFFI8iIFSW4"
ADMIN_ID = "7433342765"
GEMINI_API_KEY = "BU_YERGA_GEMINI_API_KEY_QOYING"

bot = telebot.TeleBot(BOT_TOKEN, threaded=False)
app = Flask(__name__)

verified_users = {}

@app.after_request
def add_cors(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    response.headers["Access-Control-Allow-Methods"] = "POST, GET, OPTIONS"
    return response

@bot.message_handler(commands=['start'])
def handle_start(message):
    user = message.from_user
    name = f"{user.first_name or ''} {user.last_name or ''}".strip()
    username = f"@{user.username}" if user.username else "username yo'q"
    args = message.text.split()

    if len(args) > 1 and args[1].startswith("MIX"):
        auth_code = args[1]
        verified_users[auth_code] = {
            "id": str(user.id),
            "name": name,
            "username": username
        }
        text = (
            f"✅ <b>Tasdiqlandi!</b>\n\n"
            f"👤 Ism: {name}\n"
            f"🆔 ID: <code>{user.id}</code>\n"
            f"🔗 Username: {username}\n"
            f"🔑 Kod: <code>{auth_code}</code>\n\n"
            f"Endi <b>Mix AI</b> ilovasiga qaytib, <b>\"✅ Tasdiqladim, kirish\"</b> tugmasini bosing."
        )
    else:
        text = (
            f"Salom, <b>{name}</b>!\n"
            f"Bu bot <b>Mix AI</b> ilovasida roʻyxatdan oʻtish va cheklarni tasdiqlash uchun xizmat qiladi."
        )

    bot.send_message(message.chat.id, text, parse_mode="HTML")

@bot.message_handler(commands=['id'])
def handle_id(message):
    bot.reply_to(
        message,
        f"Sizning Telegram ID: <code>{message.from_user.id}</code>",
        parse_mode="HTML"
    )

@app.route("/check-auth", methods=["GET", "OPTIONS"])
def check_auth():
    if request.method == "OPTIONS":
        return "", 200

    code = request.args.get("code", "").strip()
    user = verified_users.pop(code, None)
    if user:
        return jsonify({"ok": True, "user": user})
    return jsonify({"ok": False, "error": "Kod topilmadi"})

@app.route("/verify-receipt", methods=["POST", "OPTIONS"])
def verify_receipt():
    if request.method == "OPTIONS":
        return "", 200

    data = request.get_json() or {}
    image_b64 = data.get("image", "")
    user_time = data.get("time", "").strip()
    user_card = data.get("card", "").strip()
    user_id = data.get("user_id", "noma'lum")

    if not image_b64 or not user_time or not user_card:
        return jsonify({"ok": False, "error": "Rasm, vaqt va karta raqamini to'liq kiriting."}), 400

    if "," in image_b64:
        image_b64 = image_b64.split(",", 1)[1]

    prompt = (
        f"Bu to'lov cheki (skrinshot). Quyidagilarni tekshir:\n"
        f"1. Summa 50 000 so'm (yoki 50000 UZS) ga tengmi?\n"
        f"2. To'lov vaqti '{user_time}' ga to'g'ri keladimi (1-2 daqiqa farq bo'lishi mumkin)?\n"
        f"3. Jo'natuvchi karta raqamida '{user_card}' raqamlari bormi?\n"
        f"Faqat JSON formatda javob ber: "
        f'{{"valid": true/false, "reason": "qisqa sabab o\'zbekcha"}}'
    )

    try:
        gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GEMINI_API_KEY}"
        payload = {
            "contents": [{
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": "image/jpeg", "data": image_b64}}
                ]
            }]
        }
        res = requests.post(gemini_url, json=payload, timeout=25)
        result_json = res.json()
        text = result_json["candidates"][0]["content"]["parts"][0]["text"]
        text = text.strip().replace("```json", "").replace("```", "").strip()
        verdict = json.loads(text)
    except Exception as e:
        return jsonify({"ok": False, "error": f"AI tekshiruvida xatolik: {e}"}), 500

    if verdict.get("valid"):
        bot.send_message(
            ADMIN_ID,
            f"✅ <b>Yangi Pro to'lov tasdiqlandi!</b>\n"
            f"👤 User ID: <code>{user_id}</code>\n"
            f"🕒 Vaqt: {user_time}\n"
            f"💳 Karta: {user_card}\n"
            f"🤖 AI xulosasi: {verdict.get('reason', 'OK')}",
            parse_mode="HTML"
        )
        return jsonify({"ok": True, "message": "To'lov tasdiqlandi! Mix AI Pro faollashtirildi."})
    else:
        return jsonify({
            "ok": False,
            "error": verdict.get("reason", "Chek ma'lumotlari mos kelmadi.")
        })

@app.route("/" + BOT_TOKEN, methods=["POST"])
def webhook():
    json_str = request.get_data().decode("UTF-8")
    update = telebot.types.Update.de_json(json_str)
    bot.process_new_updates([update])
    return "OK", 200

@app.route("/")
def index():
    return "Mix AI Auth & Receipt Server ishlamoqda!", 200
