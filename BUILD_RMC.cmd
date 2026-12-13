@echo off
setlocal
cd /d "%~dp0"
set CSC_IDENTITY_AUTO_DISCOVERY=false
if not exist "work\pack-src\options.txt" (
 pwsh.exe -NoProfile -File scripts\import.ps1
 if errorlevel 1 goto failed
)
call npm.cmd install --no-audit --no-fund
if errorlevel 1 goto failed
call npm.cmd run dist:win
if errorlevel 1 goto failed
echo OK - dist
pause
exit /b 0
:failed
echo BUILD FAILED
pause
exit /b 1
