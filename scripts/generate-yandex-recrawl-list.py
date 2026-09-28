#!/usr/bin/env python3
"""Build prioritized URL list for Yandex Webmaster recrawl."""
import csv
from datetime import datetime
from pathlib import Path

CSV_PATH = Path(r"c:\Users\Dmitry\Downloads\worldcashbox.ru_97384512b73376f2ef0cb489.csv")
OUT_DIR = Path(__file__).resolve().parent.parent / "docs"

PRIORITY = {"503": 0, "502": 1, "403": 2, "404": 3, "301": 4, "308": 4, "200": 5}

IMPORTANT_PAGES = [
    "/",
    "/about",
    "/contacts",
    "/catalog",
    "/blog",
    "/services",
    "/business",
    "/programmnoeobespechenie",
    "/videonabludenie",
]


def main() -> None:
    OUT_DIR.mkdir(exist_ok=True)

    worst: dict[str, str] = {}
    last_seen: dict[str, str] = {}

    with CSV_PATH.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            url = row["url"]
            code = row["currentHttpCode"]
            date = row["lastAccess"]
            last_seen[url] = max(last_seen.get(url, ""), date)
            if url not in worst or PRIORITY.get(code, 9) < PRIORITY.get(worst[url], 9):
                worst[url] = code

    errors = sorted(u for u, c in worst.items() if c in ("502", "503"))
    forbidden = sorted(u for u, c in worst.items() if c == "403")
    redirects = sorted(u for u, c in worst.items() if c in ("301", "308"))

    recent_404: list[tuple[str, str]] = []
    for url, code in worst.items():
        if code != "404":
            continue
        date = last_seen.get(url, "")
        try:
            if datetime.strptime(date, "%d.%m.%Y") >= datetime(2026, 6, 1):
                recent_404.append((date, url))
        except ValueError:
            pass
    recent_404.sort(reverse=True)

    priority: list[tuple[int, str, str]] = []
    seen: set[str] = set()

    def add(path: str, reason: str, tier: int) -> None:
        full = path if path.startswith("http") else f"https://worldcashbox.ru{path}"
        if full not in seen:
            seen.add(full)
            priority.append((tier, reason, full))

    for path in errors:
        add(path, "was_502_503", 1)
    for path in forbidden:
        add(path, "was_403", 1)

    for path in IMPORTANT_PAGES:
        if worst.get(path) == "200":
            add(f"https://www.worldcashbox.ru{path}", "www_redirect", 2)

    for date, path in recent_404[:150]:
        add(path, f"recent_404_{date}", 3)

    for path in IMPORTANT_PAGES:
        if worst.get(path) == "200":
            add(path, "important_page", 4)

    priority.sort(key=lambda item: (item[0], item[2]))
    urls = [item[2] for item in priority]

    (OUT_DIR / "yandex-recrawl-priority.txt").write_text("\n".join(urls) + "\n", encoding="utf-8")
    (OUT_DIR / "yandex-recrawl-batch-1.txt").write_text("\n".join(urls[:100]) + "\n", encoding="utf-8")

    with (OUT_DIR / "yandex-recrawl-priority.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["priority_tier", "reason", "url"])
        writer.writerows(priority)

    # URLs NOT worth recrawling (old dead links)
    skip_count = sum(1 for c in worst.values() if c == "404") - len(recent_404)
    (OUT_DIR / "yandex-recrawl-README.txt").write_text(
        f"""Yandex Webmaster — переобход страниц
=====================================

Нужен ли переобход?
  ДА, но не для всех 5000+ URL из выгрузки.

Что делать в первую очередь (без ручного списка):
  1. Настройки → Зеркало сайта → главное: https://worldcashbox.ru
  2. Индексирование → Sitemap → добавить https://worldcashbox.ru/sitemap.xml
  3. Индексирование → Переобход страниц → отправить batch-1 (100 URL)

Файлы:
  yandex-recrawl-batch-1.txt     — первая порция для ручной вставки (~100 URL)
  yandex-recrawl-priority.txt    — полный приоритетный список ({len(urls)} URL)
  yandex-recrawl-priority.csv    — тот же список с причинами

Статистика выгрузки:
  502/503 (были сбои сервера): {len(errors)} URL → переобойти
  403: {len(forbidden)} URL
  301 редиректы: {len(redirects)} URL → Яндекс сам обновит со временем
  404 всего: {sum(1 for c in worst.values() if c == '404')} URL
  404 свежие (с июня 2026): {len(recent_404)} URL
  404 старые (shop/tilda) — НЕ переобходить: ~{max(0, skip_count)} URL
      Пока нет 301-редиректов, переобход только подтвердит 404.

Приоритеты (tier):
  1 — были 502/503, сейчас сайт отвечает
  2 — www-версии важных страниц (проверить 301)
  3 — свежие 404 из выгрузки (если позже добавите редиректы)
  4 — ключевые страницы без www

Лимит Вебмастера: обычно до 500 URL в день на переобход.
Если batch-1 не хватит — возьмите следующие 100 из priority.txt.
""",
        encoding="utf-8",
    )

    print(f"502/503: {len(errors)}")
    print(f"403: {len(forbidden)}")
    print(f"301: {len(redirects)}")
    print(f"recent 404: {len(recent_404)}")
    print(f"priority list: {len(urls)}")
    print(f"batch-1: {min(100, len(urls))}")
    print(f"written to {OUT_DIR}")


if __name__ == "__main__":
    main()
