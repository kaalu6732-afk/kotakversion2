@echo off
title Kotak811 Mobile Banking App Server
cd /d "%~dp0"

where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python 3 is not installed or not on PATH.
    echo Install Python 3 from https://www.python.org/downloads/ or run:
    echo   winget install Python.Python.3.12
    pause
    exit /b 1
)

echo Starting Kotak811 Python Server on http://localhost:8080 ...
start "" http://localhost:8080
python server.py
pause
