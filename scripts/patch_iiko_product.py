#!/usr/bin/env python3
"""Patch iikoServer product entry in runtime products.json."""
from __future__ import annotations

import json
import sys
from pathlib import Path

path = Path(sys.argv[1] if len(sys.argv) > 1 else "data/products.json")
products = json.loads(path.read_text(encoding="utf-8"))
patched = False
for product in products:
    if product.get("id") == "x3598467" or product.get("name", "").startswith("iikoServer"):
        product["name"] = "iikoServer — лицензия iiko для ресторана"
        product["category"] = "software"
        product["description"] = (
            "iikoServer — серверная часть системы iiko для ресторанов и кафе. "
            "Поставка лицензии, установка, настройка и поддержка во Владивостоке "
            "и Приморском крае. Запросите расчёт у WorldCashBox."
        )
        patched = True
        break

if not patched:
    raise SystemExit("iikoServer product not found")

path.write_text(json.dumps(products, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Patched iikoServer in {path}")
