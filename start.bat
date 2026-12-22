@echo off
setlocal EnableDelayedExpansion
chcp 65001 >nul
cd /d "%~dp0"

echo === Restoran App - pokretanje ===
echo.

REM ---------- 1. Provjeri Node.js ----------
where node >nul 2>nul
if errorlevel 1 goto :install_node
goto :node_ok

:install_node
echo Node.js nije pronaden. Preuzimam i instaliram...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' };" ^
  "$url = \"https://nodejs.org/dist/v20.18.0/node-v20.18.0-$arch.msi\";" ^
  "$out = Join-Path $env:TEMP 'node-installer.msi';" ^
  "Write-Host 'Preuzimam Node.js LTS (' + $arch + ')...';" ^
  "try { Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing } catch { Write-Host 'GRESKA: preuzimanje nije uspjelo.'; exit 1 };" ^
  "if (-not (Test-Path $out)) { Write-Host 'GRESKA: installer nije pronaden.'; exit 1 };" ^
  "Write-Host 'Pokrecem installer (moze potrajati)...';" ^
  "Start-Process msiexec.exe -ArgumentList '/i', $out, '/passive', '/norestart' -Wait;" ^
  "Write-Host 'Instalacija zavrsena.'"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo GRESKA: Node.js jos uvijek nije dostupan.
  echo Zatvori ovaj prozor i pokreni start.bat ponovno.
  pause
  exit /b 1
)

echo.
echo Node.js je instaliran. Nastavljam...
echo.

:node_ok
echo Node.js:
node -v
echo npm:
npm -v
echo.

REM ---------- 2. Provjeri server.js ----------
if not exist "server.js" (
  echo GRESKA: server.js nije pronaden u %cd%
  pause
  exit /b 1
)

REM ---------- 3. Instaliraj npm pakete ako treba ----------
if not exist "node_modules" (
  echo Instaliram npm pakete...
  call npm install
  if errorlevel 1 (
    echo GRESKA: npm install nije uspio.
    pause
    exit /b 1
  )
) else (
  echo node_modules vec postoji.
)

REM ---------- 4. Pokreni server i otvori preglednik ----------
echo.
echo Pokrecem server na http://localhost:3000
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul & start "" http://localhost:3000"

node server.js

echo.
echo ========================================
echo Server je zavrsio s radom ili je doslo do greske.
echo ========================================
pause