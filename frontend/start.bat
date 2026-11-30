@echo off
echo Starting NSU AI Frontend...
cd /d %~dp0
if not exist .env.local (
    copy .env.local.example .env.local
)
if not exist node_modules (
    echo Installing dependencies...
    call npm.cmd install
)
call npm.cmd run dev
