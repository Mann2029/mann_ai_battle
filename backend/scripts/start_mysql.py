"""Restart the existing isolated local instance without reinitializing data."""
import os
import socket
import subprocess
import time
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data = root / '.runtime' / 'mysql'
binary = Path('C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqld.exe')
if not data.joinpath('auto.cnf').is_file():
    raise SystemExit('Existing MySQL data not found; provision a database first.')
try:
    with socket.create_connection(('127.0.0.1', 3308), timeout=2):
        print('Port 3308 is listening; verify_environment validates authentication.')
except OSError:
    subprocess.Popen(
        [str(binary), '--no-defaults', '--basedir=' + str(binary.parent.parent),
         '--datadir=' + str(data), '--port=3308', '--bind-address=127.0.0.1',
         '--mysqlx=0', '--log-error=server.log'],
        creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    for attempt in range(30):
        try:
            with socket.create_connection(('127.0.0.1', 3308), timeout=1):
                break
        except OSError:
            time.sleep(1)
    else:
        raise SystemExit('MySQL did not start; inspect .runtime/mysql/server.log')
