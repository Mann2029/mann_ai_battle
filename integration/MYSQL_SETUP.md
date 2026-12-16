MySQL 8.0.46 is isolated at 127.0.0.1:3308. Data persists in backend/.runtime/mysql. Separate application/test databases and users use utf8mb4_unicode_ci. Credentials live in ignored .env and .env.test files.

Run migrations from backend: .venv/Scripts/python -m alembic upgrade head.

To restart the isolated server, use the installed MySQL Server 8.0 mysqld.exe with --no-defaults, --basedir pointing to its installation, --datadir pointing to backend/.runtime/mysql, --port=3308, --bind-address=127.0.0.1 and --mysqlx=0. Never initialize or reset the existing data directory.
