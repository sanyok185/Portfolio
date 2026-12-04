"""Простий Telegram-бот для нагадувань."""
import logging
import os
import sqlite3
from datetime import datetime
from zoneinfo import ZoneInfo

from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters

from parse import parse

TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
TZ = ZoneInfo(os.environ.get("BOT_TZ", "Europe/Kyiv"))
DB_PATH = os.environ.get("BOT_DB", os.path.join(os.path.dirname(__file__), "reminders.db"))
# Якщо задано, бот відповідає лише цим chat id (через кому). Так ним не скористається хтось інший.
ALLOWED = {int(x) for x in os.environ.get("ALLOWED_CHAT_IDS", "").replace(" ", "").split(",") if x}

logging.basicConfig(format="%(asctime)s %(levelname)s %(message)s", level=logging.INFO)
log = logging.getLogger("reminder-bot")

HELP = (
    "Напиши нагадування одним повідомленням:\n\n"
    "• <code>18:30 купити хліб</code> — сьогодні (або завтра, якщо час минув)\n"
    "• <code>завтра 9:00 подзвонити мамі</code>\n"
    "• <code>25.12 10:00 привітати Олю</code>\n"
    "• <code>через 30 хв вимкнути духовку</code> (хв / год / днів)\n\n"
    "/list — усі нагадування\n"
    "/del 3 — видалити нагадування №3"
)

db = sqlite3.connect(DB_PATH, check_same_thread=False)
db.execute(
    "CREATE TABLE IF NOT EXISTS reminders ("
    "id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER NOT NULL, "
    "due TEXT NOT NULL, text TEXT NOT NULL)"
)
db.commit()


def fmt(dt: datetime) -> str:
    return dt.astimezone(TZ).strftime("%d.%m.%Y %H:%M")


def allowed(update: Update) -> bool:
    return not ALLOWED or update.effective_chat.id in ALLOWED


def schedule(app: Application, rid: int, chat_id: int, due: datetime, text: str) -> None:
    app.job_queue.run_once(fire, when=due, name=str(rid), data={"id": rid, "chat_id": chat_id, "text": text})


async def fire(context: ContextTypes.DEFAULT_TYPE) -> None:
    data = context.job.data
    await context.bot.send_message(data["chat_id"], f"⏰ {data['text']}")
    db.execute("DELETE FROM reminders WHERE id = ?", (data["id"],))
    db.commit()


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not allowed(update):
        await update.message.reply_text(f"Цей бот приватний. Твій chat id: {update.effective_chat.id}")
        return
    await update.message.reply_html(HELP)


async def add(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not allowed(update):
        return
    now = datetime.now(TZ)
    try:
        result = parse(update.message.text, now)
    except ValueError:
        await update.message.reply_text("Такої дати не існує. Перевір число й місяць.")
        return
    if not result or not result[1]:
        await update.message.reply_html("Не зрозумів, коли нагадати 🤔\n\n" + HELP)
        return
    due, text = result
    if due <= now:
        await update.message.reply_text("Цей час уже минув.")
        return
    chat_id = update.effective_chat.id
    cur = db.execute("INSERT INTO reminders (chat_id, due, text) VALUES (?, ?, ?)", (chat_id, due.isoformat(), text))
    db.commit()
    schedule(context.application, cur.lastrowid, chat_id, due, text)
    await update.message.reply_text(f"✅ Нагадаю {fmt(due)}:\n{text}")


async def list_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not allowed(update):
        return
    rows = db.execute(
        "SELECT id, due, text FROM reminders WHERE chat_id = ? ORDER BY due", (update.effective_chat.id,)
    ).fetchall()
    if not rows:
        await update.message.reply_text("Нагадувань немає.")
        return
    lines = [f"№{rid} · {fmt(datetime.fromisoformat(due))} — {text}" for rid, due, text in rows]
    await update.message.reply_text("\n".join(lines))


async def delete(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not allowed(update):
        return
    if not context.args or not context.args[0].lstrip("№").isdigit():
        await update.message.reply_text("Напиши номер: /del 3 (номери є в /list)")
        return
    rid = int(context.args[0].lstrip("№"))
    cur = db.execute("DELETE FROM reminders WHERE id = ? AND chat_id = ?", (rid, update.effective_chat.id))
    db.commit()
    if cur.rowcount == 0:
        await update.message.reply_text(f"Нагадування №{rid} не знайдено.")
        return
    for job in context.job_queue.get_jobs_by_name(str(rid)):
        job.schedule_removal()
    await update.message.reply_text(f"🗑 Видалив нагадування №{rid}.")


async def restore(app: Application) -> None:
    """Після перезапуску знову планує збережені нагадування; прострочені надсилає одразу."""
    now = datetime.now(TZ)
    for rid, chat_id, due, text in db.execute("SELECT id, chat_id, due, text FROM reminders").fetchall():
        due_dt = datetime.fromisoformat(due)
        schedule(app, rid, chat_id, max(due_dt, now), text)
    log.info("Restored reminders")


def main() -> None:
    app = Application.builder().token(TOKEN).post_init(restore).build()
    app.add_handler(CommandHandler(["start", "help"], start))
    app.add_handler(CommandHandler("list", list_cmd))
    app.add_handler(CommandHandler("del", delete))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, add))
    app.run_polling()


if __name__ == "__main__":
    main()
