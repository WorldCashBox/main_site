#!/usr/bin/env python3
"""Deploy iiko SEO fix to production via SSH."""
from __future__ import annotations

import sys
from pathlib import Path

from ssh_connect import connect

PROJECT = "/var/www/worldcashbox"
ROOT = Path(__file__).resolve().parent.parent


def run(client, cmd, timeout=900):
    print(f"\n>>> {cmd}")
    stdin, stdout, stderr = client.exec_command(cmd, timeout=timeout)
    code = stdout.channel.recv_exit_status()
    out = stdout.read().decode("utf-8", errors="replace")
    err = stderr.read().decode("utf-8", errors="replace")
    if out.strip():
        print(out.rstrip())
    if err.strip():
        print(err.rstrip())
    if code != 0:
        raise RuntimeError(f"Failed ({code}): {cmd}")
    return out


def main() -> int:
    client = connect()
    sftp = client.open_sftp()
    try:
        run(client, f"bash {PROJECT}/scripts/deploy-production.sh")
        sftp.put(
            str(ROOT / "scripts" / "patch_iiko_product.py"),
            f"{PROJECT}/scripts/patch_iiko_product.py",
        )
        run(client, f"python3 {PROJECT}/scripts/patch_iiko_product.py {PROJECT}/data/products.json")
        run(client, f"cd {PROJECT} && npm run build")
        run(client, f"cd {PROJECT} && pm2 reload ecosystem.config.js --update-env && pm2 save")
        run(
            client,
            "curl -sI https://worldcashbox.ru/tproduct/1-419915743861-iikoserver | head -5",
        )
        run(
            client,
            "curl -s https://worldcashbox.ru/products/x3598467 | grep -o '<title>[^<]*</title>' | head -1",
        )
    finally:
        client.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
