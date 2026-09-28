#!/usr/bin/env python3
import sys

from ssh_connect import connect

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

CMDS = [
    "hostname",
    "grep -n server_name /etc/nginx/sites-enabled/* 2>/dev/null",
    "curl -sI -H 'Host: www.worldcashbox.ru' http://127.0.0.1/about | head -6",
    "curl -sI -k -H 'Host: www.worldcashbox.ru' https://127.0.0.1/about | head -6",
    "certbot certificates 2>/dev/null | grep -E 'Certificate Name|Domains|Expiry'",
    "nginx -t 2>&1",
    "pm2 list",
]


def main() -> None:
    client = connect()

    for cmd in CMDS:
        print(f"\n=== {cmd} ===")
        _, stdout, stderr = client.exec_command(cmd, timeout=30)
        out = stdout.read().decode("utf-8", errors="replace")
        err = stderr.read().decode("utf-8", errors="replace")
        print(out or err)

    client.close()


if __name__ == "__main__":
    main()
