@echo off
echo 🚀 Starting AI Learning Platform...
echo.

REM Kill any existing Node processes on common ports
echo 🔄 Checking for existing processes...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3001') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3002') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3003') do taskkill /f /pid %%a >nul 2>&1

echo ✅ Ports cleared
echo.

REM Start the server
echo 🌟 Starting the AI Learning Platform...
node server.js

pause