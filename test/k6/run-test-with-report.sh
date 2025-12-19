#!/bin/bash

# Script para executar o teste K6 e gerar relatório HTML automaticamente

BASE_URL=${BASE_URL:-http://localhost:3000}
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

echo "🚀 Executando teste de performance K6..."
echo "📍 BASE_URL: $BASE_URL"
echo ""

# Executa o teste e gera JSON
k6 run --env BASE_URL=$BASE_URL --out json=$SCRIPT_DIR/results.json $SCRIPT_DIR/checkout.test.js

if [ $? -eq 0 ]; then
    echo ""
    echo "📊 Gerando relatório HTML..."
    node $SCRIPT_DIR/generate-report.js
    
    if [ $? -eq 0 ]; then
        echo ""
        echo "✅ Teste concluído com sucesso!"
        echo "📄 Relatório disponível em: $SCRIPT_DIR/report.html"
        echo ""
        
        # Tenta abrir o relatório no navegador (macOS)
        if [[ "$OSTYPE" == "darwin"* ]]; then
            open $SCRIPT_DIR/report.html
        elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
            xdg-open $SCRIPT_DIR/report.html 2>/dev/null || echo "Abra manualmente: $SCRIPT_DIR/report.html"
        else
            echo "Abra manualmente: $SCRIPT_DIR/report.html"
        fi
    else
        echo "❌ Erro ao gerar relatório HTML"
        exit 1
    fi
else
    echo "❌ Erro ao executar teste"
    exit 1
fi

