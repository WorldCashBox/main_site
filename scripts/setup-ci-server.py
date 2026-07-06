#!/usr/bin/env python3
"""One-time server setup: SSH keys, git remote, deploy key."""
import os
import paramiko
import sys

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

HOST = '45.11.92.217'
USER = 'root'
PASSWORD = os.environ.get('WCB_SSH_PASSWORD', '')
PROJECT = '/var/www/worldcashbox'
REPO = 'git@github.com:WorldCashBox/main_site.git'


def run(c, cmd, timeout=120):
    print(f'>>> {cmd}', flush=True)
    _, o, e = c.exec_command(cmd, timeout=timeout)
    code = o.channel.recv_exit_status()
    out = o.read().decode('utf-8', 'replace')
    err = e.read().decode('utf-8', 'replace')
    if out.strip():
        print(out.rstrip())
    if err.strip():
        print(err.rstrip())
    if code != 0:
        raise SystemExit(f'FAIL({code}): {cmd}')
    return out


def main():
    if not PASSWORD:
        raise SystemExit('Set WCB_SSH_PASSWORD')

    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    c.connect(HOST, username=USER, password=PASSWORD)

    # 1. Generate SSH keys if missing
    run(c, 'mkdir -p /root/.ssh && chmod 700 /root/.ssh')
    run(c, 'test -f /root/.ssh/github_deploy || ssh-keygen -t ed25519 -f /root/.ssh/github_deploy -N "" -C "wcb-server-deploy"')
    run(c, 'test -f /root/.ssh/github_actions || ssh-keygen -t ed25519 -f /root/.ssh/github_actions -N "" -C "wcb-github-actions"')

    # 2. SSH config for GitHub
    ssh_config = """Host github.com
  HostName github.com
  User git
  IdentityFile /root/.ssh/github_deploy
  StrictHostKeyChecking accept-new
"""
    run(c, f"cat > /root/.ssh/config << 'EOF'\n{ssh_config}EOF")
    run(c, 'chmod 600 /root/.ssh/config')

    # 3. Allow GitHub Actions key to SSH in
    run(c, 'cat /root/.ssh/github_actions.pub >> /root/.ssh/authorized_keys')

    # 4. Fix git remote
    run(c, f'cd {PROJECT} && git remote -v')
    run(c, f'cd {PROJECT} && git remote remove origin 2>/dev/null; true')
    run(c, f'cd {PROJECT} && git remote add origin {REPO}')
    run(c, f'cd {PROJECT} && git remote -v')

    # 5. Backup products.json, reset to new repo
    run(c, f'mkdir -p {PROJECT}/backups/git-migration')
    run(c, f'cp {PROJECT}/data/products.json {PROJECT}/backups/git-migration/products.json')
    run(c, f'cp {PROJECT}/data/promotions.json {PROJECT}/backups/git-migration/promotions.json')

    # Print keys for GitHub setup
    deploy_pub = run(c, 'cat /root/.ssh/github_deploy.pub').strip()
    actions_priv = run(c, 'cat /root/.ssh/github_actions').strip()

    print('\n=== DEPLOY_PUB_KEY ===')
    print(deploy_pub)
    print('=== ACTIONS_PRIV_KEY_START ===')
    print(actions_priv)
    print('=== ACTIONS_PRIV_KEY_END ===')

    c.close()


if __name__ == '__main__':
    main()
