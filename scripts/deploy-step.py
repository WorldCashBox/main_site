#!/usr/bin/env python3
import os
import paramiko
import sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
sys.stdout.reconfigure(line_buffering=True)

HOST, USER, PASSWORD = '45.11.92.217', 'root', os.environ.get('WCB_SSH_PASSWORD', '')
PROJECT = '/var/www/worldcashbox'
MAIN_REPO = 'https://github.com/WorldCashBox/main_site.git'


def run(c, cmd, timeout=600, ok=(0,)):
    print(f'>>> {cmd}', flush=True)
    _, o, e = c.exec_command(cmd, timeout=timeout)
    code = o.channel.recv_exit_status()
    out = o.read().decode('utf-8', 'replace')
    err = e.read().decode('utf-8', 'replace')
    if out: print(out, end='', flush=True)
    if err: print(err, end='', flush=True)
    if code not in ok:
        raise SystemExit(f'FAIL({code}): {cmd}')
    return out


def main():
    step = sys.argv[1] if len(sys.argv) > 1 else 'all'
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect(HOST, username=USER, password=PASSWORD)
    sftp = c.open_sftp()

    if step in ('backup', 'all'):
        ts = __import__('time').strftime('%Y%m%d_%H%M%S')
        b = f'{PROJECT}/backups/pre-deploy-{ts}'
        run(c, f'mkdir -p {b}')
        run(c, f'cp {PROJECT}/data/products.json {b}/')
        run(c, f'cp {PROJECT}/data/promotions.json {b}/')
        run(c, f'cp {PROJECT}/.env.production {b}/')
        run(c, f'cp /etc/nginx/sites-available/worldcashbox {b}/nginx.conf')
        run(c, f'wc -c {b}/products.json')
        print(f'BACKUP_DIR={b}', flush=True)

    if step in ('code', 'all'):
        # Fetch SEO code from correct repo; never touch products.json
        run(c, f'cd {PROJECT} && git fetch {MAIN_REPO} main')
        dirs = 'app components lib contexts data nginx public scripts middleware.ts next.config.js package.json package-lock.json tsconfig.json tailwind.config.ts postcss.config.js ecosystem.config.js'
        run(c, f'cd {PROJECT} && git checkout FETCH_HEAD -- {dirs}')
        # articles JSON only (not products.json)
        run(c, f'cd {PROJECT} && git checkout FETCH_HEAD -- data/articles/ data/faq.ts data/businessSolutions.ts data/products.ts 2>/dev/null; true')
        # Header mobile fix (local uncommitted)
        sftp.put(str(__import__('pathlib').Path(__file__).resolve().parent.parent / 'components' / 'Header.tsx'),
                 f'{PROJECT}/components/Header.tsx')
        run(c, f'wc -c {PROJECT}/data/products.json')

    if step in ('env', 'all'):
        out = run(c, f'cat {PROJECT}/.env.production')
        m = {}
        for line in out.splitlines():
            if '=' in line and not line.startswith('#'):
                k, v = line.split('=', 1)
                m[k.strip()] = v.strip()
        m['NEXT_PUBLIC_SITE_URL'] = 'https://worldcashbox.ru'
        m['NEXT_PUBLIC_API_URL'] = 'https://worldcashbox.ru'
        with sftp.file(f'{PROJECT}/.env.production', 'w') as f:
            f.write('\n'.join(f'{k}={v}' for k, v in m.items()) + '\n')
        print('env updated', flush=True)

    if step in ('ssl', 'all'):
        acme = """server {
    listen 80; listen [::]:80;
    server_name worldcashbox.ru www.worldcashbox.ru;
    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / { return 200 'ok\\n'; add_header Content-Type text/plain; }
}
"""
        with sftp.file('/etc/nginx/sites-available/worldcashbox-acme', 'w') as f:
            f.write(acme)
        run(c, 'ln -sf /etc/nginx/sites-available/worldcashbox-acme /etc/nginx/sites-enabled/worldcashbox-acme')
        run(c, 'nginx -t && systemctl reload nginx')
        run(c, 'mkdir -p /var/www/html/.well-known/acme-challenge')
        run(c, (
            'certbot certonly --webroot -w /var/www/html '
            '-d worldcashbox.ru -d www.worldcashbox.ru '
            '--non-interactive --agree-tos --register-unsafely-without-email'
        ), timeout=120)
        run(c, 'rm -f /etc/nginx/sites-enabled/worldcashbox-acme')
        print('ssl ok', flush=True)

    if step in ('nginx', 'all'):
        local = __import__('pathlib').Path(__file__).resolve().parent.parent / 'nginx' / 'worldcashbox.conf'
        sftp.put(str(local), '/etc/nginx/sites-available/worldcashbox')
        run(c, 'nginx -t && systemctl reload nginx')
        print('nginx ok', flush=True)

    if step in ('build', 'all'):
        run(c, f'cd {PROJECT} && npm install', timeout=600)
        run(c, f'cd {PROJECT} && npm run build', timeout=600)
        run(c, f'cd {PROJECT} && pm2 restart worldcashbox --update-env && pm2 save')
        print('build ok', flush=True)

    if step in ('test', 'all'):
        for url in ['https://worldcashbox.ru/', 'https://worldcashboxvl.ru/', 'https://www.worldcashbox.ru/']:
            run(c, f'curl -sI {url} | head -8', ok=(0,))

    sftp.close()
    c.close()
    print('DONE', flush=True)


if __name__ == '__main__':
    main()
