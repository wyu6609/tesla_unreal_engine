@echo off
setlocal
cd /d "%~dp0"
if not exist "Saved\Packages\Verified.txt" goto source
set /p "app="<"Saved\Packages\Verified.txt"
if not exist "%app%" goto source
start "" "%app%" -windowed -ForceRes -ResX=1600 -ResY=900 %*
exit /b
:source
call "%~dp0Preview.cmd"
