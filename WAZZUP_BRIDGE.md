# Wazzup → Saby CRM bridge

Мост для контроля переписок (в т.ч. MAX): вебхуки Wazzup создают/дополняют сделки в Saby CRM и дают ответить из админки сайта.

## Зачем

В Контакт-центре Saby уже есть WhatsApp (Wazzup) и Telegram. **MAX** туда нормально не тянется — мост кладёт карточку + ленту в CRM и даёт ответ из `/admin/wazzup`.

## Env (production: `.env.production`)

```env
WAZZUP_API_KEY=...                 # тот же ключ, что в ~/.secrets/wazzup
WAZZUP_WEBHOOK_SECRET=...          # опционально: ?secret= или заголовок x-wazzup-secret
WAZZUP_BRIDGE_SABY=true            # false — только локальный стор, без CRM
WAZZUP_BRIDGE_SABY_CHANNELS=max  # csv chatType → сделка на 1-е входящее. all/* = все. maxgroup выкл. WA/TG — в Контакт-центре Saby
WAZZUP_BRIDGE_PLACEHOLDER_EMAIL=wazzup+lead@worldcashbox.ru
WAZZUP_BRIDGE_PLACEHOLDER_PHONE=79000000000  # если у MAX/TG нет телефона

# уже нужны для CRM:
SABY_LOGIN=...
SABY_PASSWORD=...
SABY_REGULAMENT_ID=...   # или SABY_THEME_NAME
SABY_RESPONSIBLE_ID=...  # опционально
USE_SABY_CRM=true
```

## Подключение вебхука

После деплоя:

```bat
python C:\Users\Dmitry\.hub\integrations\wazzup\wazzup.py webhooks-set --uri "https://worldcashbox.ru/api/wazzup/webhook?secret=ВАШ_SECRET" --messages
```

Проверка: `wazzup.py webhooks`

## Эндпоинты

| Путь | Назначение |
|------|------------|
| `POST /api/wazzup/webhook` | приём Wazzup |
| `GET /api/admin/wazzup/chats` | список (admin cookie) |
| `POST /api/admin/wazzup/reply` | ответ через Wazzup API |
| `POST /api/admin/wazzup/iframe` | URL окна чатов Wazzup (iFrame) |
| `/admin/wazzup` | UI: мост СБИС + вкладка «Окно Wazzup» |

Стор: `data/wazzup-bridge.json` (в .gitignore).

## Как работает создание сделок

- На **первое входящее** по чату (каналы из `WAZZUP_BRIDGE_SABY_CHANNELS`) создаётся сделка в Saby. Повторные сообщения того же чата идут в ленту той же сделки.
- Текст сделки человекочитаемый: канал (личный/группа), кто, телефон или «не указан», первое сообщение, ссылка «Ответить».
- Исходящие echo (`isEcho`) **не** создают новую сделку.
- Telegram `chatId` не считается телефоном — в примечание пишется служебный ID (+ @username, если есть).
- MAX: если есть `contact.phone` — пишем телефон; иначе служебный ID чата/группы, в поле телефона — заглушка.
- `maxgroup` (группы MAX) по умолчанию **не** создают сделки — только личный `max`.

## Исходящие из сделки (ограничение Saby + Wazzup)

У канала WhatsApp через **Wazzup** в Saby **нет** переключателя «Отправлять сообщения из документов» (он есть у облачного/десктоп WhatsApp).

Рабочий процесс для команды:

1. **Ответ клиенту** — из чата Контакт-центра, если диалог уже открыт и привязан к сделке.
2. **MAX** — ответ из `/admin/wazzup` (ссылка пишется в комментарий сделки) или из Wazzup.
3. **Первый контакт WhatsApp** без открытого чата — через Контакт-центр / облачный WhatsApp, не через кнопку «написать из документа» у Wazzup.

Закрытие сделки в CRM + обязательный итог «Сделка» на линии закрывает диалог по правилам линии; новое обращение → новая сделка.
