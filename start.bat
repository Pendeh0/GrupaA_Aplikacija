@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo === Restoran App - pokretanje ===
echo.

REM 1. Provjeri Node.js
where node >nul 2>nul
if errorlevel 1 (
  echo GRESKA: Node.js nije pronaden.
  echo Instaliraj ga s https://nodejs.org/
  pause
  exit /b 1
)

echo Node.js: 
node -v
echo.

REM 2. Provjeri server.js
if not exist "server.js" (
  echo GRESKA: server.js nije pronaden u %cd%
  pause
  exit /b 1
)

REM 3. Provjeri node_modules
if not exist "node_modules" (
  echo node_modules ne postoji. Instaliram pakete...
  call npm install
  if errorlevel 1 (
    echo GRESKA: npm install nije uspio.
    pause
    exit /b 1
  )
) else (
  echo node_modules vec postoji.
)
echo.

REM 4. Otvori preglednik u pozadini nakon 2 sekunde
start "" cmd /c "timeout /t 2 /nobreak >nul & start "" http://localhost:3000"

REM 5. Pokreni server u ovom prozoru
echo Pokrecem server na http://localhost:3000
echo.
node server.js

REM 6. Ako server padne, prozor ostaje otvoren i vidis gresku
echo.
echo ========================================
echo Server je zavrsio s radom (ili je doslo do greske).
echo ========================================
pause