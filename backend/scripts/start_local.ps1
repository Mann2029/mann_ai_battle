$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
& .venv/Scripts/python.exe -m scripts.start_mysql
if ($LASTEXITCODE -ne 0) { throw 'MySQL startup failed' }
& .venv/Scripts/python.exe -m scripts.verify_environment
if ($LASTEXITCODE -ne 0) { throw 'Start the isolated MySQL instance first; see MYSQL_SETUP.md' }
& .venv/Scripts/python.exe -m alembic upgrade head
if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
& .venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
