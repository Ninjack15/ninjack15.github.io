@echo off
title NINJACK - Publicar cambios
set "TOOLS=%LOCALAPPDATA%\NinjackTools"
set "PATH=%TOOLS%\git\cmd;%TOOLS%\gh\bin;%PATH%"
cd /d "%~dp0"

echo.
echo   NINJACK - subiendo cambios a internet...
echo.

git add -A
git diff --cached --quiet
if %errorlevel%==0 (
  echo   No hay cambios para publicar.
  echo.
  pause
  exit /b 0
)

git commit -m "Actualizacion del portafolio"
if errorlevel 1 (
  echo   ERROR al crear el commit.
  echo.
  pause
  exit /b 1
)

git -c "credential.helper=" -c "credential.helper=!gh auth git-credential" push
if errorlevel 1 (
  echo   ERROR al subir. Revisa tu conexion a internet.
  echo.
  pause
  exit /b 1
)

echo.
echo   Listo! Los cambios aparecen en ~1 minuto en:
echo   https://ninjack15.github.io/
echo.
pause
