"""Shared SSH connection for deploy scripts."""
from __future__ import annotations

import os
from pathlib import Path

import paramiko

HOST = "45.11.92.217"
USER = "root"
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEPLOY_KEY = PROJECT_ROOT / "deploy" / "keys" / "deploy_key"


def connect() -> paramiko.SSHClient:
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    password = os.environ.get("WCB_SSH_PASSWORD", "")
    if DEPLOY_KEY.exists():
        client.connect(
            HOST,
            username=USER,
            key_filename=str(DEPLOY_KEY),
            timeout=20,
            banner_timeout=20,
        )
    elif password:
        client.connect(HOST, username=USER, password=password, timeout=20, banner_timeout=20)
    else:
        raise SystemExit(
            f"SSH key not found: {DEPLOY_KEY}\n"
            "Copy deploy/keys/deploy_key or set WCB_SSH_PASSWORD."
        )

    return client
