#!/usr/bin/env python3
"""Safe deploy script for worldcashbox.ru migration."""
import os
import paramiko
import sys
import time
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = '45.11.92.217'
USER = 'root'
PASSWORD = os.environ.get('WCB_SSH_PASSWORD', '')
PROJECT = '/var/www/worldcashbox'
LOCAL_ROOT = Path(__file__).resolve().parent.parent

def run(client, cmd, timeout=300):
    print(f'\n>>> {cmd}')
    stdin, stdout, stderr = client.exec_command(cmd, timeout=timeout)
    exit_code = stdout.channel.recv_exit_status()
    out = stdout.read().decode('utf-8', errors='replace')
    err = stderr.read().decode('utf-8', errors='replace')
    if out.strip():
        print(out.rstrip())
    if err.strip():
        print(err.rstrip())
    if exit_code != 0:
        raise RuntimeError(f'Command failed ({exit_code}): {cmd}')
    return out

def upload_file(sftp, local_path, remote_path):
    print(f'Upload: {local_path.name} -> {remote_path}')
    sftp.put(str(local_path), remote_path)

def main():
    steps = []
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(HOST, username=USER, password=PASSWORD)
    sftp = client.open_sftp()

    try:
        ts = time.strftime('%Y%m%d_%H%M%S')
        backup_dir = f'{PROJECT}/backups/pre-deploy-{ts}'

        # 1. Backup critical data
        run(client, f'mkdir -p {backup_dir}')
        run(client, f'cp {PROJECT}/data/products.json {backup_dir}/products.json')
        run(client, f'cp {PROJECT}/data/promotions.json {backup_dir}/promotions.json')
        run(client, f'cp {PROJECT}/.env.production {backup_dir}/.env.production')
        run(client, f'cp /etc/nginx/sites-available/worldcashbox {backup_dir}/nginx-worldcashbox.conf')
        steps.append(f'Backup created: {backup_dir}')
        print(f'products.json size:', run(client, f'wc -c {backup_dir}/products.json').strip())

        # 2. Pull latest code (SEO commits) — products.json is gitignored, won't be touched
        run(client, f'cd {PROJECT} && git remote -v')
        run(client, f'cd {PROJECT} && git fetch origin && git pull origin main')

        # 3. Upload uncommitted Header.tsx fix (mobile header bug)
        upload_file(sftp, LOCAL_ROOT / 'components' / 'Header.tsx', f'{PROJECT}/components/Header.tsx')

        # 4. Update .env.production — preserve existing vars, add/update domain
        env_content = run(client, f'cat {PROJECT}/.env.production')
        lines = env_content.strip().split('\n')
        env_map = {}
        for line in lines:
            if '=' in line and not line.strip().startswith('#'):
                k, v = line.split('=', 1)
                env_map[k.strip()] = v.strip()

        env_map['NEXT_PUBLIC_SITE_URL'] = 'https://worldcashbox.ru'
        env_map['NEXT_PUBLIC_API_URL'] = 'https://worldcashbox.ru'

        new_env = '\n'.join(f'{k}={v}' for k, v in env_map.items()) + '\n'
        with sftp.file(f'{PROJECT}/.env.production', 'w') as f:
            f.write(new_env)
        steps.append('Updated .env.production with worldcashbox.ru')

        # 5. Upload nginx config
        upload_file(sftp, LOCAL_ROOT / 'nginx' / 'worldcashbox.conf', '/tmp/worldcashbox.conf')
        run(client, 'cp /tmp/worldcashbox.conf /etc/nginx/sites-available/worldcashbox')

        # 6. Test nginx config (may fail if SSL certs for new domain don't exist yet)
        # First try with certbot to get certs
        print('\n--- Obtaining SSL certificate for worldcashbox.ru ---')
        cert_cmd = (
            'certbot certonly --nginx -d worldcashbox.ru -d www.worldcashbox.ru '
            '--non-interactive --agree-tos --register-unsafely-without-email 2>&1 || '
            'certbot --nginx -d worldcashbox.ru -d www.worldcashbox.ru '
            '--non-interactive --agree-tos --register-unsafely-without-email 2>&1'
        )
        try:
            run(client, cert_cmd, timeout=120)
            steps.append('SSL certificate obtained for worldcashbox.ru')
        except RuntimeError as e:
            print(f'WARNING: certbot failed: {e}')
            print('Will try nginx -t anyway...')

        run(client, 'nginx -t')
        run(client, 'systemctl reload nginx')
        steps.append('Nginx reloaded with new domain config')

        # 7. Install deps and build
        run(client, f'cd {PROJECT} && npm install --production=false', timeout=600)
        run(client, f'cd {PROJECT} && npm run build', timeout=600)

        # 8. Verify products.json still intact
        size_after = run(client, f'wc -c {PROJECT}/data/products.json').strip()
        size_backup = run(client, f'wc -c {backup_dir}/products.json').strip()
        if size_after.split()[0] != size_backup.split()[0]:
            raise RuntimeError(f'products.json size changed! backup={size_backup}, now={size_after}')
        steps.append(f'products.json verified intact ({size_after})')

        # 9. Restart PM2
        run(client, f'cd {PROJECT} && pm2 restart worldcashbox --update-env')
        run(client, 'pm2 save')
        steps.append('PM2 restarted')

        # 10. Smoke tests
        print('\n--- Smoke tests ---')
        for url in [
            'https://worldcashbox.ru/',
            'https://worldcashboxvl.ru/',
            'https://www.worldcashbox.ru/',
        ]:
            out = run(client, f'curl -sI {url} | head -5')
            print(f'{url}: {out.strip()}')

        print('\n=== DEPLOY SUCCESS ===')
        for s in steps:
            print(f'  ✓ {s}')

    except Exception as e:
        print(f'\n=== DEPLOY FAILED: {e} ===')
        print('Backup location (if created):', backup_dir if 'backup_dir' in dir() else 'N/A')
        sys.exit(1)
    finally:
        sftp.close()
        client.close()

if __name__ == '__main__':
    main()
