@echo off
title SISTEMA DE CONTROLE SMDR - CAMAQUÃ
echo Verificando ambiente operacional...

:: 1. Tenta instalar dependencias se a pasta node_modules nao existir
if not exist node_modules (
    echo Instalando bibliotecas necessarias...
    call npm install --legacy-peer-deps
)

:: 2. Sincroniza o banco de dados local pgAdmin
echo Sincronizando banco de dados local...
call npx prisma generate

:: 3. Inicia o servidor no modo de compatibilidade (Sem Turbo/BMI2)
echo Iniciando Servidor na porta 3000...
set NEXT_TURBOPACK=0
start http://localhost:3000
call npx next dev
pause