#!/usr/bin/env python3
"""Upload only code dirs — skip products.json and public/images."""
import os
import paramiko
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST, USER, PASSWORD = '45.11.92.217', 'root', os.environ.get('WCB_SSH_PASSWORD', '')
PROJECT = '/var/www/worldcashbox'
ROOT = Path(__file__).resolve().parent.parent

UPLOAD_DIRS = ['app', 'components', 'lib', 'contexts', 'data/articles', 'nginx', 'memory']
UPLOAD_FILES = [
    'data/faq.ts', 'data/businessSolutions.ts', 'data/products.ts',
    'middleware.ts', 'next.config.js', 'package.json', 'package-lock.json',
    'tsconfig.json', 'tailwind.config.ts', 'postcss.config.js', 'ecosystem.config.js',
]
SKIP = {'products.json', 'node_modules', '.next', '.git'}


def mkdir_p(sftp, remote_dir):
    parts = remote_dir.split('/')
    path = ''
    for p in parts:
        if not p:
            continue
        path += '/' + p
        try:
            sftp.stat(path)
        except FileNotFoundError:
            sftp.mkdir(path)


def upload_dir(sftp, local: Path, remote: str):
    for dirpath, dirnames, filenames in os.walk(local):
        dirnames[:] = [d for d in dirnames if d not in SKIP]
        for fn in filenames:
            if fn in SKIP or fn.endswith('.backup'):
                continue
            lp = Path(dirpath) / fn
            rel = lp.relative_to(local).as_posix()
            rp = f'{remote}/{rel}' if rel != '.' else remote
            if fn == 'products.json':
                continue
            mkdir_p(sftp, os.path.dirname(rp))
            print(f'  {rel}', flush=True)
            sftp.put(str(lp), rp)


def main():
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect(HOST, username=USER, password=PASSWORD)
    sftp = c.open_sftp()

    for d in UPLOAD_DIRS:
        local = ROOT / d
        if local.exists():
            print(f'Upload {d}/', flush=True)
            upload_dir(sftp, local, f'{PROJECT}/{d}')

    for f in UPLOAD_FILES:
        local = ROOT / f
        if local.exists():
            remote = f'{PROJECT}/{f}'
            mkdir_p(sftp, os.path.dirname(remote))
            print(f'Upload {f}', flush=True)
            sftp.put(str(local), remote)

    _, o, _ = c.exec_command(f'wc -c {PROJECT}/data/products.json')
    print('products.json:', o.read().decode().strip(), flush=True)

    sftp.close()
    c.close()
    print('UPLOAD DONE', flush=True)


if __name__ == '__main__':
    main()
