@echo off
rem Publishes site\ to Arweave and points foreverarcade.ar.io at it. Your keys never leave this PC.
rem Two keys (ArNS lives on Solana since the ar.io migration):
rem   1. the UPLOAD wallet that pays with its Turbo credits: your ArDrive / Arweave wallet file (.json)
rem   2. the SOLANA wallet that owns the ArNS name "foreverarcade": its keypair file (.json, as solana-keygen writes),
rem      or, if your wallet app gives you a base58 secret key instead, you paste that when asked.
rem Needs Node.js and Git. Run it from anywhere: it fetches the latest foreverarcade repo first.
setlocal
where node >nul 2>&1 || (echo Node.js is needed: https://nodejs.org & pause & exit /b 1)
where git >nul 2>&1 || (echo Git is needed: https://git-scm.com & pause & exit /b 1)
set "REPO=%USERPROFILE%\foreverarcade"
if exist "%REPO%\.git" (git -C "%REPO%" pull --ff-only) else (git clone https://github.com/ch4itu/foreverarcade "%REPO%")
if errorlevel 1 (echo Could not get the repo. & pause & exit /b 1)
set "WALLET="
set /p "WALLET=1. Full path of your ArDrive / Arweave wallet file (.json, pays the upload): "
if not exist "%WALLET%" (echo That file was not found. & pause & exit /b 1)
set "SOL="
set /p "SOL=2. Full path of the Solana keypair file that owns foreverarcade (press Enter to paste a base58 key instead): "
cd /d "%REPO%"
echo Uploading site\ and pointing foreverarcade.ar.io at it...
if defined SOL (
  if not exist "%SOL%" (echo That file was not found. & pause & exit /b 1)
  call npx -y -p @ar.io/deploy ario-deploy deploy --deploy-folder site --sig-type arweave --wallet "%WALLET%" --use-arns --arns-name foreverarcade --arns-wallet "%SOL%"
) else (
  set /p "ARNS_KEY=Paste the base58 Solana secret key that owns foreverarcade: "
  call npx -y -p @ar.io/deploy ario-deploy deploy --deploy-folder site --sig-type arweave --wallet "%WALLET%" --use-arns --arns-name foreverarcade
)
if errorlevel 1 (echo The upload did not finish. If no new address was printed above, foreverarcade.ar.io was not changed. & pause & exit /b 1)
set "ARNS_KEY="
echo.
echo Done. foreverarcade.ar.io shows the new pages within a few minutes. 404.html is the fallback, so /user/^<name^> works.
pause
