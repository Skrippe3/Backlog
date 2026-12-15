@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Мои игры - Netlify
set "SITE=rococo-tarsier-60aafc"
where node.exe >nul 2>nul || goto :neednode
where npm.cmd >nul 2>nul || goto :neednode
where npx.cmd >nul 2>nul || goto :neednode
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)" || goto :neednode
echo.
echo Сайт https://%SITE%.netlify.app/
echo.
echo 1. Создать временную версию для проверки
echo 2. Обновить сайт по основному адресу
echo Q. Выйти
echo.
choice /C 12Q /N /M "Выберите 1, 2 или Q "
if errorlevel 3 goto :done
if errorlevel 2 goto :prod
if errorlevel 1 goto :preview
goto :done
:preview
set "FLAGS=--context deploy-preview"
goto :deploy
:prod
echo Новая версия заменит текущую на https://%SITE%.netlify.app/
choice /C YN /N /M "Опубликовать? Y - да, N - отмена "
if errorlevel 2 goto :done
if not errorlevel 1 goto :done
set "FLAGS=--prod --context production"
:deploy
echo.
echo Подготавливаю файлы и проверяю регистрацию на этом компьютере.
call npm.cmd ci --no-fund --no-audit
if errorlevel 1 goto :failed
call npm.cmd test
if errorlevel 1 goto :failed
echo.
echo Если Netlify попросит войти, выберите аккаунт владельца сайта.
call npx.cmd --yes netlify-cli@27.29.0 login
if errorlevel 1 goto :failed
call npx.cmd --yes netlify-cli@27.29.0 deploy --site "%SITE%" %FLAGS% --open
if errorlevel 1 goto :failed
echo.
echo Готово. Адрес новой версии указан выше.
pause
goto :done
:neednode
echo Установите Node.js 24 LTS с https://nodejs.org/ и снова запустите этот файл.
pause
exit /b 1
:failed
echo.
echo Команда завершилась с ошибкой. Проверьте сообщение выше и доступ к проекту %SITE%.
echo Если ошибка произошла при публикации, сначала проверьте раздел Deploys в Netlify.
pause
exit /b 1
:done
endlocal
exit /b 0
