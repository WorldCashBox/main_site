#!/usr/bin/env python3
"""Deploy Metrika ID to production."""
import sys
from pathlib import Path

from ssh_connect import connect

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

PROJECT = '/var/www/worldcashbox'
ROOT = Path(__file__).resolve().parent.parent
METRIKA_ID = '49121116'


def run(c, cmd, timeout=600):
    print(f'>>> {cmd}', flush=True)
    _, o, e = c.exec_command(cmd, timeout=timeout)
    code = o.channel.recv_exit_status()
    out, err = o.read().decode('utf-8', 'replace'), e.read().decode('utf-8', 'replace')
    if out:
        print(out, end='', flush=True)
    if err:
        print(err, end='', flush=True)
    if code != 0:
        raise SystemExit(f'FAIL({code}): {cmd}')
    return out


def main():
    c = connect()
    sftp = c.open_sftp()

    upload_paths = [
        'components/analytics/YandexMetrika.tsx',
        'lib/yandex-metrika.ts',
        'ecosystem.config.js',
        'scripts/deploy-production.sh',
    ]
    for rel in upload_paths:
        sftp.put(str(ROOT / rel), f'{PROJECT}/{rel}')

    env_out = run(c, f'cat {PROJECT}/.env.production') or ''
    env_map = {}
    for line in env_out.splitlines():
        if '=' in line and not line.strip().startswith('#'):
            k, v = line.split('=', 1)
            env_map[k.strip()] = v.strip()
    env_map['NEXT_PUBLIC_YANDEX_METRIKA_ID'] = METRIKA_ID
    with sftp.file(f'{PROJECT}/.env.production', 'w') as f:
        f.write('\n'.join(f'{k}={v}' for k, v in env_map.items()) + '\n')

    run(c, f'cd {PROJECT} && npm run build', timeout=600)
    run(c, f'cd {PROJECT} && pm2 restart worldcashbox --update-env && pm2 save')

    sftp.close()
    c.close()
    print('METRIKA DEPLOYED', flush=True)


if __name__ == '__main__':
    main()
