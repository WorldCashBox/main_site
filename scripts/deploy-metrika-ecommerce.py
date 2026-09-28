#!/usr/bin/env python3
"""Upload Metrika/ecommerce code changes and rebuild on production."""
import sys
from pathlib import Path

from ssh_connect import connect

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

PROJECT = "/var/www/worldcashbox"
ROOT = Path(__file__).resolve().parent.parent

FILES = [
    "lib/yandex-metrika.ts",
    "components/analytics/YandexMetrika.tsx",
    "components/Cart.tsx",
    "contexts/CartContext.tsx",
    "contexts/AssistantContext.tsx",
    "components/ProductPageClient.tsx",
    "components/RequestForm.tsx",
]


def run(c, cmd, timeout=600):
    print(f">>> {cmd}", flush=True)
    _, o, e = c.exec_command(cmd, timeout=timeout)
    code = o.channel.recv_exit_status()
    out, err = o.read().decode("utf-8", "replace"), e.read().decode("utf-8", "replace")
    if out:
        print(out, end="", flush=True)
    if err:
        print(err, end="", flush=True)
    if code != 0:
        raise SystemExit(f"FAIL({code}): {cmd}")


def main() -> None:
    c = connect()
    sftp = c.open_sftp()
    for rel in FILES:
        local = ROOT / rel
        remote = f"{PROJECT}/{rel.replace(chr(92), '/')}"
        print(f"upload {rel}", flush=True)
        sftp.put(str(local), remote)
    sftp.close()

    run(c, f"cd {PROJECT} && npm run build", timeout=600)
    run(c, f"cd {PROJECT} && pm2 restart worldcashbox --update-env && pm2 save")
    c.close()
    print("DEPLOYED", flush=True)


if __name__ == "__main__":
    main()
