@echo off
title Bank Management System - C Backend Server
echo ===================================================
echo   Bank Management System (C Backend + Web UI)
echo ===================================================

where gcc >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] GCC compiler not found in PATH.
    echo Please install MinGW-w64 / MSYS2 and add gcc to your Windows PATH.
    pause
    exit /b 1
)

echo [1/3] Compiling C backend modules...
gcc -Wall -Wextra -std=c11 backend/main.c backend/account.c backend/banking.c -o backend/bank_server.exe -lws2_32
if %errorlevel% neq 0 (
    echo [ERROR] Compilation failed.
    pause
    exit /b 1
)

echo [2/3] Opening web dashboard in default browser...
start "" http://localhost:8080/

echo [3/3] Starting C HTTP server on http://localhost:8080 ...
echo Press Ctrl+C to stop the server.
backend\bank_server.exe --port 8080 --data-dir data --frontend-dir frontend
pause
