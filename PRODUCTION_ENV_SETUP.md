# Настройка переменных окружения для продакшена

## Проблема

Если вы видите ошибки "SBIS_SERVICE_KEY не настроен" или "SBIS_POINT_ID не настроен" на продакшен сервере (worldcashboxvl.ru), это означает, что переменные окружения не загружаются.

## Решение для продакшена

### Вариант 1: Файл .env.production (рекомендуется)

1. Создайте файл `.env.production` в корне проекта на сервере:

```env
SBIS_SERVICE_KEY=<server-only Saby service key>
CONTENT_HUB_API_KEY=<server-only Content Hub key>
SBIS_POINT_ID=206
SBIS_PRICE_LIST_ID=15
SBIS_WAREHOUSE_ID=284a42ba-97cc-4d9c-98af-00000000100a
SBIS_WAREHOUSE_NAME=Склад32
```

2. Перезапустите приложение через PM2:
```bash
pm2 restart ecosystem.config.js
# или
pm2 restart all
```

Не добавляйте ключи в `ecosystem.config.js`, shell profile или документацию:
эти файлы легко попадают в Git, бэкапы и журналы. Серверный
`.env.production` должен быть вне Git и доступен только владельцу процесса.

## Проверка

После настройки переменных окружения проверьте:

1. Перезапустите приложение: `pm2 restart all`
2. Проверьте логи: `pm2 logs`
3. Попробуйте синхронизацию цен в админ-панели

## Важно

- **`.env.local`** работает только в режиме разработки (`npm run dev`)
- **`.env.production`** работает только в продакшене (`npm run build && npm start`)
- После изменения переменных окружения **обязательно перезапустите приложение**
