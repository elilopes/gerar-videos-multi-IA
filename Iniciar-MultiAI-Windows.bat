@echo off
setlocal
cd /d "%~dp0"
title MultiAI Film Studio - Inicializador
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao foi encontrado.
  echo Instale a versao LTS em https://nodejs.org/ e execute este arquivo novamente.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm nao foi encontrado. Reinstale o Node.js LTS com npm habilitado.
  pause
  exit /b 1
)
if not exist "node_modules\vite" (
  echo Preparando o MultiAI Film Studio pela primeira vez...
  call npm install
  if errorlevel 1 (
    echo Falha ao instalar as dependencias. Verifique sua conexao e tente novamente.
    pause
    exit /b 1
  )
)
echo Iniciando MultiAI Film Studio...
call npm run start
if errorlevel 1 (
  echo O sistema foi encerrado com erro. Consulte as mensagens acima.
  pause
)
endlocal
