#!/usr/bin/env python3
"""Safe deploy: sync code without touching products.json, migrate domain."""
import os
import paramiko
import sys
import tarfile
import tempfile
import time
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = '45.11.92.217'
USER = 'root'
PASSWORD = os.environ.get('WCB_SSH_PASSWORD', '')
PROJECT = '/var/www/worldcashbox'
LOCAL_ROOT = Path(__file__).resolve().parent.parent

EXCLUDE_DIRS = {
    'node_modules', '.next', '.git', 'scripts/qa-screenshots',
}
EXCLUDE_FILES = {
    'data/products.json',
    'scripts/server-inspect.py',
    'scripts/safe-deploy.py',
    'scripts/safe-deploy-rsync.py',
}


def should_include(path: Path) -> bool:
    rel = path.relative_to(LOCAL_ROOT).as_posix()
    if rel in EXCLUDE_FILES:
        return False
    if rel.startswith('data/products.json'):
        return False
    parts = rel.split('/')
    for ex in EXCLUDE_DIRS:
        if ex in parts or rel.startswith(ex + '/'):
            return False
    return True


def run(client, cmd, timeout=600, check=True):
    print(f'\n>>> {cmd}')
    _, stdout, stderr = client.exec_command(cmd, timeout=timeout)
    code = stdout.channel.recv_exit_status()
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    if out.strip():
        print(out.rstrip())
    if err.strip():
        print(err.rstrip())
    if check and code != 0:
        raise RuntimeError(f'Failed ({code}): {cmd}')
    return out, code


def create_archive() -> Path:
    tmp = tempfile.NamedTemporaryFile(suffix='.tar.gz', delete=False)
    tmp.close()
    archive_path = Path(tmp.name)
    print(f'Creating archive from {LOCAL_ROOT}...')
    count = 0
    with tarfile.open(archive_path, 'w:gz') as tar:
        for root, dirs, files in os.walk(LOCAL_ROOT):
            # prune excluded dirs
            rel_root = Path(root).relative_to(LOCAL_ROOT).as_posix()
            dirs[:] = [
                d for d in dirs
                if should_include(Path(root) / d)
                and d not in EXCLUDE_DIRS
            ]
            for name in files:
                full = Path(root) / name
                if should_include(full):
                    arcname = full.relative_to(LOCAL_ROOT).as_posix()
                    tar.add(full, arcname=arcname)
                    count += 1
    print(f'Archive: {archive_path} ({archive_path.stat().st_size // 1024} KB, {count} files)')
    return archive_path


def main():
    steps = []
    archive = None
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(HOST, username=USER, password=PASSWORD)
    sftp = client.open_sftp()

    try:
        ts = time.strftime('%Y%m%d_%H%M%S')
        backup_dir = f'{PROJECT}/backups/pre-deploy-{ts}'

        # 1. Backup
        run(client, f'mkdir -p {backup_dir}')
        run(client, f'cp {PROJECT}/data/products.json {backup_dir}/products.json')
        run(client, f'cp {PROJECT}/data/promotions.json {backup_dir}/promotions.json')
        run(client, f'cp {PROJECT}/.env.production {backup_dir}/.env.production')
        run(client, f'cp /etc/nginx/sites-available/worldcashbox {backup_dir}/nginx-worldcashbox.conf')
        size_before = run(client, f'wc -c {PROJECT}/data/products.json')[0].strip()
        steps.append(f'Backup: {backup_dir} (products.json {size_before})')

        # 2. Upload and extract code (excluding products.json)
        archive = create_archive()
        remote_archive = f'/tmp/wcb-deploy-{ts}.tar.gz'
        print(f'Uploading to {remote_archive}...')
        sftp.put(str(archive), remote_archive)
        run(client, f'mkdir -p /tmp/wcb-extract-{ts}')
        run(client, f'tar -xzf {remote_archive} -C /tmp/wcb-extract-{ts}')
        run(client, (
            f'rsync -a --delete '
            f'--exclude data/products.json '
            f'--exclude data/products.json.backup.* '
            f'--exclude data/products.json.server-backup '
            f'--exclude node_modules '
            f'--exclude .next '
            f'--exclude .git '
            f'/tmp/wcb-extract-{ts}/ {PROJECT}/'
        ))
        steps.append('Code synced (products.json preserved)')

        # 3. Verify products.json untouched
        size_after = run(client, f'wc -c {PROJECT}/data/products.json')[0].strip()
        if size_before.split()[0] != size_after.split()[0]:
            raise RuntimeError(f'products.json CHANGED! {size_before} -> {size_after}')
        steps.append(f'products.json OK ({size_after})')

        # 4. Update .env.production
        env_out = run(client, f'cat {PROJECT}/.env.production', check=False)[0]
        env_map = {}
        for line in env_out.strip().split('\n'):
            if '=' in line and not line.strip().startswith('#'):
                k, v = line.split('=', 1)
                env_map[k.strip()] = v.strip()
        env_map['NEXT_PUBLIC_SITE_URL'] = 'https://worldcashbox.ru'
        env_map['NEXT_PUBLIC_API_URL'] = 'https://worldcashbox.ru'
        new_env = '\n'.join(f'{k}={v}' for k, v in env_map.items()) + '\n'
        with sftp.file(f'{PROJECT}/.env.production', 'w') as f:
            f.write(new_env)
        steps.append('.env.production updated')

        # 5. SSL cert for new domain — temp HTTP block for ACME challenge
        acme_conf = """server {
    listen 80;
    listen [::]:80;
    server_name worldcashbox.ru www.worldcashbox.ru;
    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / { return 200 'ok\\n'; add_header Content-Type text/plain; }
}
"""
        with sftp.file('/etc/nginx/sites-available/worldcashbox-acme', 'w') as f:
            f.write(acme_conf)
        run(client, 'ln -sf /etc/nginx/sites-available/worldcashbox-acme /etc/nginx/sites-enabled/worldcashbox-acme')
        run(client, 'nginx -t && systemctl reload nginx')
        run(client, 'mkdir -p /var/www/html/.well-known/acme-challenge')
        cert_out, cert_code = run(client, (
            'certbot certonly --webroot -w /var/www/html '
            '-d worldcashbox.ru -d www.worldcashbox.ru '
            '--non-interactive --agree-tos --register-unsafely-without-email'
        ), timeout=120, check=False)
        if cert_code != 0:
            raise RuntimeError(f'certbot failed: {cert_out}')
        run(client, 'rm -f /etc/nginx/sites-enabled/worldcashbox-acme')
        steps.append('SSL certificate for worldcashbox.ru obtained')

        # 6. Nginx config
        sftp.put(str(LOCAL_ROOT / 'nginx' / 'worldcashbox.conf'), '/etc/nginx/sites-available/worldcashbox')
        run(client, 'nginx -t')
        run(client, 'systemctl reload nginx')
        steps.append('Nginx updated + reloaded')

        # 7. Build
        run(client, f'cd {PROJECT} && npm install', timeout=600)
        run(client, f'cd {PROJECT} && npm run build', timeout=600)
        steps.append('npm build complete')

        # 8. PM2 restart
        run(client, f'cd {PROJECT} && pm2 restart worldcashbox --update-env')
        run(client, 'pm2 save')
        steps.append('PM2 restarted')

        # 9. Smoke tests
        print('\n=== Smoke tests ===')
        tests = {
            'https://worldcashbox.ru/': None,
            'https://worldcashboxvl.ru/': 'worldcashbox.ru',
            'https://www.worldcashbox.ru/': 'worldcashbox.ru',
        }
        for url, expect_redirect in tests.items():
            out, _ = run(client, f'curl -sI {url} 2>&1 | grep -iE "HTTP/|location:"', check=False)
            print(f'{url}: {out.strip()}')
            if expect_redirect and expect_redirect.lower() not in out.lower():
                print(f'  WARNING: expected redirect to {expect_redirect}')

        print('\n=== DEPLOY SUCCESS ===')
        for s in steps:
            print(f'  [OK] {s}')

    except Exception as e:
        print(f'\n=== DEPLOY FAILED: {e} ===')
        sys.exit(1)
    finally:
        sftp.close()
        client.close()
        if archive and archive.exists():
            archive.unlink()


if __name__ == '__main__':
    main()
