@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title 校园数智化管理平台

echo.
echo   校园数智化管理平台（演示原型）
echo   ------------------------------------

rem ==== 1. 找 Node：本机便携版 → 系统已装 → WorkBuddy 自带（三级回退）====
if exist "D:\Desktop\nodejs\node.exe" (
  set "PATH=D:\Desktop\nodejs;%PATH%"
  echo   Node：D:\Desktop\nodejs
  goto :haveNode
)
where node >nul 2>nul
if not errorlevel 1 goto :haveNode
set "BASE=%USERPROFILE%\.workbuddy\binaries\node\versions"
if not exist "%BASE%\current" goto :nonode
set /p VER=<"%BASE%\current"
if not exist "%BASE%\%VER%\node.exe" goto :nonode
set "PATH=%BASE%\%VER%;%PATH%"
echo   Node：WorkBuddy 便携版 %VER%

:haveNode
rem ==== 2. 首次运行补齐依赖与环境变量 ====
if not exist "node_modules" (
  echo   首次运行，正在安装依赖，约 1 分钟……
  call npm install
  if errorlevel 1 goto :fail
)
if not exist ".env" call npm run env:init

rem ==== 3. 开发模式：启动.cmd dev ====
if /i "%~1"=="dev" goto :devmode

rem ==== 4. 演示模式（默认）：走生产构建，启动快、占内存少 ====
if not exist ".next\BUILD_ID" (
  echo   首次启动需要构建，约 1-2 分钟……
  call npm run build
  if errorlevel 1 goto :fail
)
echo.
echo   演示模式（已构建，页面秒开）
echo   地址： http://localhost:3000
echo   改了代码需要重新构建，或改用： 启动.cmd dev
echo.
call :openWhenReady
call npm run start
goto :eof

:devmode
echo.
echo   开发模式（改代码自动重新编译）
echo   地址： http://localhost:3000
echo   注意：首次打开每个页面都要现编译，可能等 30 秒以上
echo.
call :openWhenReady
call npm run dev
goto :eof

rem ==== 等页面真正能访问了再开浏览器，避免打开一个白屏 ====
:openWhenReady
if defined NO_BROWSER exit /b 0
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "1..150 | ForEach-Object { try { $r = Invoke-WebRequest 'http://localhost:3000/login' -UseBasicParsing -TimeoutSec 3; if ($r.StatusCode -eq 200) { Start-Process 'http://localhost:3000'; break } } catch {}; Start-Sleep -Seconds 2 }"
exit /b 0

:nonode
echo.
echo   [错误] 没有找到 Node.js。
echo   本项目用的便携版应放在： D:\Desktop\nodejs\node.exe
echo   若已被移动或删除，去 https://nodejs.org/ 下载 Windows 免安装 zip
echo   解压后改名为 nodejs 放回 D:\Desktop 即可。
echo.
pause
exit /b 1

:fail
echo.
echo   [错误] 执行失败，请查看上方报错。
echo.
pause
exit /b 1
