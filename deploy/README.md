# Деплой worldcashbox.ru

**Production:** https://worldcashbox.ru

## SSH-профиль

| Параметр | Значение |
|----------|----------|
| Host | `45.11.92.217` |
| User | `root` |
| Alias | `wcb-site` |
| App dir | `/var/www/worldcashbox` |

```bash
ssh -F deploy/ssh-config wcb-site
```

Ключ: `deploy/keys/deploy_key` (приватный — в `.gitignore`).

## Скрипты с ПК

```bash
# Проверка API Яндекса (Метрика + Вебмастер)
python scripts/yandex-api.py status worldcashbox
python scripts/yandex-api.py webmaster worldcashbox --json
python scripts/yandex-api.py metrika worldcashbox --days 30
python scripts/yandex-api.py report

# Глобально (если установлен install-yandex-cli.ps1 и перезапущен Cursor):
# yandex status worldcashbox

# Проверка www-редиректа и nginx на сервере
python scripts/check-www-server.py

# Инспекция сервера (pm2, nginx, certbot)
python scripts/server-inspect.py

# Безопасный деплой без перезаписи products.json
python scripts/safe-deploy-rsync.py
```

Скрипты используют ключ из `deploy/keys/deploy_key`. Альтернатива: переменная `WCB_SSH_PASSWORD`.

## GitHub Actions secrets

| Secret | Значение |
|--------|----------|
| `SSH_HOST` | `45.11.92.217` |
| `SSH_USER` | `root` |
| `SSH_PRIVATE_KEY` | содержимое `deploy/keys/deploy_key` |

Автодеплой: push в `main` → `.github/workflows/deploy.yml`.

## Nginx

Шаблон конфига: `nginx/worldcashbox.conf` (www→apex, vl.ru→apex, SSL).

На сервере:

```bash
sudo cp /var/www/worldcashbox/nginx/worldcashbox.conf /etc/nginx/sites-available/worldcashbox
sudo nginx -t && sudo systemctl reload nginx
```
