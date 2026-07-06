#!/usr/bin/env python3
import os
import paramiko
import sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = '45.11.92.217'
USER = 'root'
PASSWORD = os.environ.get('WCB_SSH_PASSWORD', '')

cmds = [
    'pm2 list',
    'ls -la /var/www/worldcashbox/data/',
    'wc -c /var/www/worldcashbox/data/products.json 2>/dev/null || echo NO_PRODUCTS_JSON',
    'test -f /var/www/worldcashbox/.env.production && echo HAS_ENV_PRODUCTION || echo NO_ENV_PRODUCTION',
    'test -f /var/www/worldcashbox/.env && echo HAS_ENV || echo NO_ENV',
    'grep NEXT_PUBLIC /var/www/worldcashbox/.env.production 2>/dev/null || true',
    'grep NEXT_PUBLIC /var/www/worldcashbox/.env 2>/dev/null || true',
    'ls -la /etc/nginx/sites-enabled/',
    'grep server_name /etc/nginx/sites-enabled/* 2>/dev/null || true',
    'certbot certificates 2>/dev/null || true',
    'cd /var/www/worldcashbox && git log -1 --oneline 2>/dev/null || echo NO_GIT',
    'ls -la /var/www/worldcashbox/data/*.json 2>/dev/null || true',
    'pm2 env 0 2>/dev/null | grep NEXT_PUBLIC || pm2 show worldcashbox 2>/dev/null | head -30',
    'node -v && npm -v',
    'ls -la /var/www/worldcashbox/.next/BUILD_ID 2>/dev/null || echo NO_BUILD',
]

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(HOST, username=USER, password=PASSWORD)

for cmd in cmds:
    print('===', cmd, '===')
    _, stdout, stderr = c.exec_command(cmd)
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    print(out or err)

c.close()
