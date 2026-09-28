import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
from ssh_connect import connect

cmds = [
    "curl -sI https://worldcashbox.ru/tproduct/1-419915743861-iikoserver | head -8",
    "curl -s https://worldcashbox.ru/products/x3598467 | grep -o '<title>[^<]*</title>' | head -1",
    "curl -s https://worldcashbox.ru/blog/54-fz-dlya-ip | grep -o '<title>[^<]*</title>' | head -1",
]
client = connect()
for cmd in cmds:
    print(">>>", cmd)
    stdin, stdout, stderr = client.exec_command(cmd)
    stdout.channel.recv_exit_status()
    print(stdout.read().decode("utf-8", errors="replace").strip())
    print()
client.close()
