@echo off
title Servidor SDR Camaqua - Atendimento Rural
cls

echo ============================================================
echo      INICIALIZANDO SISTEMA SDR - CAMAQUA
echo ============================================================
echo.

:: 1. Entra na pasta raiz onde o sistema está instalado
cd /d "%~dp0"

:: 2. Inicia o servidor com o motor estável (Desativa o Turbopack)
echo [INFO] Iniciando Motor de Processamento...
start /min cmd /c "set NEXT_TURBOPACK=0 && npm run dev"

:: 3. Aguarda a compilação inicial
echo [INFO] Carregando Banco de Dados e Interface...
timeout /t 15 /nobreak >nul

:: 4. Abre o Navegador no endereço oficial
echo [INFO] Abrindo o Sistema no Navegador...
start "" "http://localhost:3000"

exit