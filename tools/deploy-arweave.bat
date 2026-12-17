@echo off
rem Publishes site\ to Arweave and points foreverarcade.ar.io at it, with YOUR Arweave wallet (it never leaves this PC).
rem Run it from anywhere: it fetches the latest foreverarcade repo first. Needs Node.js and Git.
setlocal
where node >nul 2>&1 || (echo Node.js is needed: https://nodejs.org & pause & exit /b 1)
where git >nul 2>&1 || (echo Git is needed: https://git-scm.com & pause & exit /b 1)
set "REPO=%USERPROFILE%\foreverarcade"
if exist "%REPO%\.git" (git -C "%REPO%" pull --ff-only) else (git clone https://github.com/ch4itu/foreverarcade "%REPO%")
if errorlevel 1 (echo Could not get the repo. & pause & exit /b 1)
set "WALLET="
set /p "WALLET=Full path of your Arweave wallet file (the .json that owns foreverarcade): "
if not exist "%WALLET%" (echo That file was not found. & pause & exit /b 1)
cd /d "%REPO%"
echo Uploading site\ and pointing foreverarcade.ar.io at it...
call npx -y permaweb-deploy deploy --arns-name foreverarcade --deploy-folder site --wallet "%WALLET%"
if errorlevel 1 (echo The upload did not finish. Nothing was changed on foreverarcade.ar.io if no new address was printed above. & pause & exit /b 1)
echo.
echo Done. foreverarcade.ar.io shows the new pages within a few minutes. 404.html is the fallback, so /user/^<name^> works.
pause
