@echo off
echo Starting NSU AI Backend...
cd /d %~dp0
if not exist .env (
    echo Copying .env.example to .env — please configure it!
    copy .env.example .env
)
if not exist venv (
    echo Creating Python virtual environment...
    python -m venv venv
    call venv\Scripts\activate.bat
    pip install -r requirements.txt --quiet
) else (
    call venv\Scripts\activate.bat
)
python run.py
