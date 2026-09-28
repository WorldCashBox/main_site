#!/usr/bin/env python3
"""Analyze Yandex Webmaster CSV export."""
import csv
import ssl
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

CSV_PATH = Path(r"c:\Users\Dmitry\Downloads\worldcashbox.ru_97384512b73376f2ef0cb489.csv")
BASE = "https://worldcashbox.ru"


def classify_404(url: str) -> str:
    if "/tproduct/" in url or url.startswith("/tproduct/"):
        return "Tilda /tproduct/"
    if url.startswith("/shop/"):
        return "Старый /shop/"
    if url.startswith("/online/"):
        return "Старый /online/"
    if url.startswith("/tovar/"):
        return "Старый /tovar/"
    if url.startswith("/product") or url.startswith("/product-category"):
        return "WordPress /product"
    if url.startswith("/catalog/") and url.count("/") <= 2:
        return "Старый slug категории /catalog/"
    if url.startswith("/products/"):
        return "Новый /products/ (404!)"
    if url.startswith("/blog"):
        return "/blog"
    return "Прочее"


def main() -> None:
    codes = Counter()
    by_code_urls: dict[str, set[str]] = defaultdict(set)
    patterns_404 = Counter()
    recent_errors: list[tuple[str, str, str]] = []
    unique: set[str] = set()

    with CSV_PATH.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            url = row["url"]
            code = row["currentHttpCode"]
            date = row["lastAccess"]
            codes[code] += 1
            by_code_urls[code].add(url)
            unique.add(url)

            if code == "404":
                patterns_404[classify_404(url)] += 1

            if code in ("502", "503", "504"):
                try:
                    d = datetime.strptime(date, "%d.%m.%Y")
                    if d.year >= 2025:
                        recent_errors.append((date, code, url))
                except ValueError:
                    pass

    total = sum(codes.values())
    print("=== ВЫГРУЗКА ЯНДЕКС.ВЕБМАСТЕР ===")
    print(f"Строк в файле: {total}")
    print(f"Уникальных URL: {len(unique)}")
    print()
    print("Коды ответа:")
    for c, n in codes.most_common():
        pct = n / total * 100
        print(f"  {c:>4}: {n:>6} ({pct:5.1f}%)  |  уник. URL: {len(by_code_urls[c])}")
    print()
    print("=== 404: откуда URL ===")
    for p, n in patterns_404.most_common(15):
        print(f"  {p}: {n}")
    print()
    print("=== 502/503 с 2025 года (актуальные сбои?) ===")
    for d, c, u in sorted(recent_errors, reverse=True):
        print(f"  {d}  {c}  {u[:100]}")
    print(f"Всего таких: {len(recent_errors)}")

    # Live check
    ctx = ssl.create_default_context()
    priority = {"503": 0, "502": 1, "403": 2, "404": 3, "301": 4, "200": 5}
    worst: dict[str, str] = {}
    with CSV_PATH.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            u, c = row["url"], row["currentHttpCode"]
            if u not in worst or priority.get(c, 9) < priority.get(worst[u], 9):
                worst[u] = c

    to_check: list[tuple[str, str]] = [(u, c) for u, c in worst.items() if c in ("502", "503")]
    for u, c in worst.items():
        if c == "404" and "tproduct" in u:
            to_check.append((u, c))
            if len([x for x in to_check if x[1] == "404"]) >= 5:
                break
    for u, c in worst.items():
        if c == "404" and u.startswith("/catalog/") and u.count("/") <= 2:
            to_check.append((u, c))
            if len([x for x in to_check if x[0].startswith("/catalog/") and x[0].count("/") <= 2]) >= 5:
                break

    def head(path: str):
        req = urllib.request.Request(
            BASE + path, method="HEAD", headers={"User-Agent": "YandexBot"}
        )
        try:
            with urllib.request.urlopen(req, context=ctx, timeout=12) as r:
                return r.status
        except urllib.error.HTTPError as e:
            return e.code
        except Exception:
            return "ERR"

    print()
    print("=== LIVE CHECK (сейчас на worldcashbox.ru) ===")
    fixed_502 = still_502 = 0
    for u, csv_c in to_check[:40]:
        live = head(u)
        if csv_c in ("502", "503"):
            if live in (502, 503, "ERR"):
                still_502 += 1
            else:
                fixed_502 += 1
        print(f"  CSV={csv_c}  LIVE={live}  {u[:90]}")

    err_urls = [u for u, c in worst.items() if c in ("502", "503")]
    print()
    print(f"502/503 в CSV (уник.): {len(err_urls)}")
    print(f"Из live-проверки: сейчас OK={fixed_502}, всё ещё мёртвые={still_502}")


if __name__ == "__main__":
    main()
