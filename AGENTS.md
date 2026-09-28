# WorldCash site integrations

## Yandex

- Prefer the repository wrapper: `python scripts/yandex-api.py <command>`.
- Shared current configuration lives under `C:\Users\Dmitry\Dev\wcb\.yandex\`.
- Shared CLI implementation: `C:\Users\Dmitry\Dev\wcb\tools\yandex.py`.
- Useful commands include `status worldcashbox`, `webmaster worldcashbox`, `metrika worldcashbox --days 30`, `report`, and `sites`.
- If a global `yandex` shortcut is unavailable, use the Python scripts directly; do not treat PATH as a blocker.
- Never print or commit `.yandex/credentials.local.json`.
- Use the `source-command-yandex`, `source-command-ym`, or `source-command-yandex-report` skills for the corresponding migrated slash-command workflows.
