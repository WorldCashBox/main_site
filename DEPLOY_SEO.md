# SEO: чеклист деплоя и настройки worldcashbox.ru

Выполните эти шаги после деплоя P2-контента на продакшен.

## 1. DNS и домен

- [ ] A-запись `worldcashbox.ru` → IP сервера
- [ ] A-запись `www.worldcashbox.ru` → IP сервера (или CNAME на apex)
- [ ] Проверка: `dig worldcashbox.ru +short`

## 2. Nginx и SSL

```bash
sudo cp nginx/worldcashbox.conf /etc/nginx/sites-available/worldcashbox
sudo ln -sf /etc/nginx/sites-available/worldcashbox /etc/nginx/sites-enabled/
sudo certbot --nginx -d worldcashbox.ru -d www.worldcashbox.ru
sudo certbot --nginx -d worldcashboxvl.ru -d www.worldcashboxvl.ru
sudo nginx -t && sudo systemctl reload nginx
```

- [ ] `curl -I https://worldcashboxvl.ru` → 301 на `https://worldcashbox.ru`
- [ ] `curl -I https://www.worldcashbox.ru` → 301 на `https://worldcashbox.ru`

## 3. Переменные окружения

В `.env.production` на сервере:

```env
NEXT_PUBLIC_SITE_URL=https://worldcashbox.ru
NEXT_PUBLIC_YANDEX_METRIKA_ID=ВАШ_ID_СЧЁТЧИКА
```

```bash
npm run build
pm2 restart worldcashbox --update-env
```

## 4. Проверка SEO после деплоя

- [ ] `https://worldcashbox.ru/robots.txt` — открыт, указан sitemap
- [ ] `https://worldcashbox.ru/sitemap.xml` — содержит товары, страницы и `/blog/*`
- [ ] Главная — видимый блок FAQ внизу страницы
- [ ] `/catalog/onlainkassy` — таблица сравнения + FAQ
- [ ] `/blog` — список из 10 статей
- [ ] `/` и `/catalog/onlainkassy` — названия товаров в View Source (SSR каталога)
- [ ] `/contacts` — карта Яндекс, координаты 43.120875, 131.912479
- [ ] `/products/[id]` — уникальный title в исходном HTML
- [ ] `/admin` — `noindex` в meta

## 5. Яндекс.Вебмастер

1. Добавить сайт `https://worldcashbox.ru`
2. Подтвердить права (meta-тег или DNS)
3. Указать главное зеркало: `https://worldcashbox.ru`
4. Загрузить sitemap: `https://worldcashbox.ru/sitemap.xml`
5. Раздел «Переезд сайта» → указать смену с `worldcashboxvl.ru`

## 6. Яндекс.Метрика

1. Создать счётчик на [metrika.yandex.ru](https://metrika.yandex.ru)
2. Добавить ID в `NEXT_PUBLIC_YANDEX_METRIKA_ID`
3. Создать цели:
   - `lead_form` — отправка заявки
   - `add_to_cart` — добавление в корзину
4. Клики по `tel:` и `mailto:` отслеживаются автоматически

## 7. Google Search Console (опционально)

1. Добавить ресурс `https://worldcashbox.ru`
2. Отправить sitemap
3. Запросить индексацию главной и 5–10 ключевых URL

## 8. Акции на главной

- [ ] Добавить актуальные акции в админке (`/admin/promotions`)
- [ ] Без акций блок на главной скрывается автоматически

## 9. Профили sameAs

Обновите точные URL в [`lib/site.ts`](lib/site.ts) → `SAME_AS_LINKS` после создания карточек в Яндекс.Картах и 2GIS.
