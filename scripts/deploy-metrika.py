#!/usr/bin/env python3
"""Deploy Metrika ID to production."""
import os
import paramiko
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = '45.11.92.217'
USER = 'root'
PASSWORD = os.environ.get('WCB_SSH_PASSWORD', '')
PROJECT = '/var/www/worldcashbox'
ROOT = Path(__file__).resolve().parent.parent
METRIKA_ID = '110434585'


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


def main():
    if not PASSWORD:
        raise SystemExit('Set WCB_SSH_PASSWORD env var')

    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect(HOST, username=USER, password=PASSWORD)
    sftp = c.open_sftp()

    sftp.put(str(ROOT / 'components' / 'analytics' / 'YandexMetrika.tsx'),
             f'{PROJECT}/components/analytics/YandexMetrika.tsx')
    sftp.put(str(ROOT / 'ecosystem.config.js'), f'{PROJECT}/ecosystem.config.js')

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
