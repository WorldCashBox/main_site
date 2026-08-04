# Wazzup → Saby CRM bridge

Мост для контроля переписок (в т.ч. MAX): вебхуки Wazzup создают/дополняют сделки в Saby CRM и дают ответить из админки сайта.

## Зачем

В Контакт-центре Saby через Wazzup штатно только WhatsApp. Telegram/MAX личный аккаунт туда не тянутся. Мост кладёт **карточку + ленту сообщений** в CRM и даёт ответ рядом (`/admin/wazzup`).

## Env (production)

```env
WAZZUP_API_KEY=...                 # тот же ключ, что в ~/.secrets/wazzup
WAZZUP_WEBHOOK_SECRET=...          # опционально: ?secret= или заголовок x-wazzup-secret
WAZZUP_BRIDGE_SABY=true            # false — только локальный стор, без CRM
WAZZUP_BRIDGE_SABY_CHANNELS=max    # в какие chatType создавать сделки (csv). all/* = все. WA/TG — в Контакт-центре
WAZZUP_BRIDGE_PLACEHOLDER_EMAIL=wazzup+lead@worldcashbox.ru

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
| `/admin/wazzup` | UI |

Стор: `data/wazzup-bridge.json` (в .gitignore).
