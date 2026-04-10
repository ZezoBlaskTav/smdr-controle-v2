@echo off
title Servidor SDR Camaqua - Atendimento Rural
cls

echo ============================================================
echo      INICIALIZANDO SISTEMA SDR - CAMAQUA
echo ============================================================
echo.

:: 1. Entra na pasta onde o arquivo .bat está (que deve ser a raiz do projeto)
cd /d "%~dp0"

:: 2. Inicia o servidor em uma janela oculta (minimizada)
echo [INFO] Iniciando Servidor...
start /min cmd /c "npm run dev"

:: 3. Aguarda o servidor carregar (15 segundos para garantir)
echo [INFO] Carregando Banco de Dados e Interface...
timeout /t 15 /nobreak >nul

:: 4. Abre o Navegador no endereço local
echo [INFO] Abrindo o Navegador...
start "" "http://localhost:3000"

exit