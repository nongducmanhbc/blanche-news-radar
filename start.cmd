@echo off
rem Mo Blanche Radar. Dong cua so "Blanche Radar" duoi thanh tac vu de tat.
cd /d "%~dp0"
set "NODE=node"
where node >nul 2>&1 || set "NODE=%ProgramFiles%\nodejs\node.exe"
if "%NODE%"=="node" goto run
if exist "%NODE%" goto run
echo May chua co Node.js. Hay cai ban LTS tai https://nodejs.org roi mo lai file nay.
start "" https://nodejs.org
pause
exit /b 1
:run
start "Blanche Radar" /min "%NODE%" server.mjs --open
