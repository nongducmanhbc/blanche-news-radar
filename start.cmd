@echo off
setlocal
rem Mo Blanche Radar. Dong cua so "Blanche Radar" duoi thanh tac vu de tat.
rem May chua co Node.js 20 tro len thi tu tai ban chinh thuc tu nodejs.org vao thu muc .node (khong cai vao Windows).
cd /d "%~dp0"
if not exist server.mjs goto unzip
set "NVER=v24.24.0"
set "NSHA=48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e"
set "CHECK=process.exit(+process.versions.node.split('.')[0]<20?1:0)"

set "NODE=node"
node -e "%CHECK%" >nul 2>&1 && goto run
set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" -e "%CHECK%" >nul 2>&1 && goto run
set "NODE=%~dp0.node\node.exe"
"%NODE%" -e "%CHECK%" >nul 2>&1 && goto run

echo Lan dau chay: dang tai Node.js tu nodejs.org, khoang 90 MB. Hay doi vai phut...
if not exist .node mkdir .node
curl.exe -fL -o .node\node.tmp "https://nodejs.org/dist/%NVER%/win-x64/node.exe"
if errorlevel 1 goto fail
certutil -hashfile .node\node.tmp SHA256 | findstr /i "%NSHA%" >nul
if errorlevel 1 goto fail
move /y .node\node.tmp .node\node.exe >nul
"%NODE%" -e "%CHECK%" >nul 2>&1 && goto run

:fail
del /q .node\node.tmp >nul 2>&1
echo.
echo Khong tai duoc Node.js. Hay cai ban LTS tai https://nodejs.org roi mo lai file nay.
start "" https://nodejs.org
pause
exit /b 1

:unzip
echo Hay giai nen file ZIP ra mot thu muc truoc (chuot phai, Extract All), roi mo start.cmd trong thu muc do.
pause
exit /b 1

:run
start "Blanche Radar" /min "%NODE%" server.mjs --open
