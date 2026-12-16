@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\sharp\package.json" (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run build
if errorlevel 1 goto failed
tar.exe -a -cf youngjaetech.zip -C dist .
if errorlevel 1 goto failed
echo Ready: %CD%\youngjaetech.zip
if not "%~1"=="--quiet" pause
exit /b 0
:failed
echo Build failed. Do not upload. Check the error above.
if not "%~1"=="--quiet" pause
exit /b 1
