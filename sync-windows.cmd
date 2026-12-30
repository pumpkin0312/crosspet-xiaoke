@echo off
setlocal
chcp 65001 >nul
set "PY=%LOCALAPPDATA%\Programs\CrossPet\python\python.exe"
if exist "%PY%" goto run
set "PY="
if exist "%LOCALAPPDATA%\CrossPet\windows-install-path.txt" for /f "usebackq delims=" %%i in ("%LOCALAPPDATA%\CrossPet\windows-install-path.txt") do set "PY=%%~dpipython\python.exe"
if defined PY if exist "%PY%" goto run
where py >nul 2>nul
if errorlevel 1 goto nopy
py -3 "%~dp0sync\sync.py" %*
goto end
:run
"%PY%" "%~dp0sync\sync.py" %*
goto end
:nopy
echo CrossPet not found. Install CrossPet and open it once, then run this again.
:end
echo.
pause
