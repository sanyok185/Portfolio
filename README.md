# PANCHUK.dev — сайт-портфоліо (HTML / CSS / JS)

Сайт не потребує збірки, фреймворків і npm. Відкрийте `index.html` у браузері, і він запрацює.

```
index.html          ← українська версія
en/index.html       ← англійська версія
css/style.css       ← усі стилі (спільні для обох мов)
js/main.js          ← тема, «Показати більше», форма
css/fx.css, js/fx.js          ← базові анімації, прелоадер, курсор
css/fx-pro.css, js/fx-pro.js  ← плавний скрол, горизонтальна галерея робіт, стрічки, ефекти скролу
js/vendor/lenis.min.js        ← бібліотека плавного скролу Lenis 1.3.27 (MIT)
images/works/       ← скріни робіт
favicon.svg, robots.txt
```

## Що де змінювати

- **Тексти і ціни:** редагуйте прямо в `index.html` та `en/index.html`.
- **Нова робота:** скопіюйте блок `<a class="win" …>…</a>` у секції `#works` і замініть посилання, назву, підпис, теги та скрін. Скрін покладіть у `images/works/`, бажано 1600px завширшки. Кнопка «Показати більше» потрібна, тільки коли робіт більше шести. Її розмітку і стилі (клас `.wins-more`) можна додати за потреби.
- **Форма заявок:** заявки надсилає функція `api/lead.js` на Vercel у ваш Telegram. У Vercel → Settings → Environment Variables додайте `TELEGRAM_BOT_TOKEN` (токен бота від @BotFather) і `TELEGRAM_CHAT_ID` (ваш chat id), потім зробіть Redeploy. Копія сайту на GitHub Pages надсилає форму на адресу з `VERCEL_ORIGIN` у `js/main.js`.
- **Домен:** у `<head>` обох сторінок замініть `https://panchuk.dev` у тегах canonical і hreflang на свій домен.

## Хостинг

Залийте всю папку як є на будь-який статичний хостинг: Netlify (перетягнути папку), GitHub Pages, Cloudflare Pages, Vercel або звичайний хостинг через FTP.

## Анімації

Усі анімації вимикаються, якщо в системі ввімкнено «Зменшити рух». Щоб прибрати їх повністю, видаліть з обох сторінок рядки, що підключають `fx.css`, `fx-pro.css`, `fx.js`, `lenis.min.js` і `fx-pro.js`, а також маленький скрипт у `<head>`, що додає клас `fx`.

## Бот-нагадувач (Telegram)

Бот живе в цьому ж проєкті на Vercel і нічого не коштує: `api/reminder-bot.js` приймає твої повідомлення, `api/reminder-cron.js` щохвилини надсилає нагадування, час яких настав, а `api/_reminders.js` містить спільний код. Нагадування зберігаються в безкоштовній базі Upstash Redis.

Як писати боту: `18:30 купити хліб`, `завтра 9:00 подзвонити мамі`, `25.12 10:00 привітати Олю`, `через 30 хв вимкнути духовку`. Команда `/list` показує всі нагадування, `/del 3` видаляє №3.

### Налаштування (один раз)

1. **Бот.** У Telegram напиши @BotFather, надішли `/newbot` і скопіюй токен. Це має бути новий бот, а не той, що надсилає заявки з сайту.
2. **База.** У Vercel → проєкт → Storage → Create Database → **Upstash for Redis** (план Free) → підключи до цього проєкту. Vercel сам додасть змінні `KV_REST_API_URL` і `KV_REST_API_TOKEN`. Можна також створити базу напряму на upstash.com і додати `UPSTASH_REDIS_REST_URL` та `UPSTASH_REDIS_REST_TOKEN` вручну.
3. **Змінні.** У Vercel → Settings → Environment Variables додай:
   - `REMINDER_BOT_TOKEN`: токен з кроку 1;
   - `REMINDER_SECRET`: придумай довгий пароль лише з латинських літер і цифр, наприклад `k3Jd92hfQpz81LmxA0`.
   Потім зроби Redeploy.
4. **Підключи бота.** Один раз відкрий у браузері `https://ТВІЙ-ДОМЕН/api/reminder-cron?key=REMINDER_SECRET&setup=1`. У відповіді має бути `"ok":true`.
5. **Щохвилинний запуск.** Зареєструйся на [cron-job.org](https://cron-job.org) (безкоштовно) → Create cronjob → URL `https://ТВІЙ-ДОМЕН/api/reminder-cron?key=REMINDER_SECRET` → Every minute → Save.
6. **Приватність.** Напиши боту `/start`: він покаже твій chat id. Додай його у змінну `ALLOWED_CHAT_IDS` і зроби Redeploy, щоб ботом не міг користуватися ніхто інший.

Часовий пояс за замовчуванням `Europe/Kyiv`. Інший можна задати змінною `BOT_TZ`. Нагадування приходять із точністю до хвилини.
