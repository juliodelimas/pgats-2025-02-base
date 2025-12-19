# Relatório HTML de Performance K6

Este documento explica como gerar e visualizar o relatório HTML dos testes de performance.

## 📊 Gerando o Relatório

### Método 1: Script Automatizado (Recomendado)

Execute o script que roda o teste e gera o relatório automaticamente:

```bash
cd test/k6
./run-test-with-report.sh
```

Ou com BASE_URL customizado:

```bash
BASE_URL=http://localhost:3000 ./run-test-with-report.sh
```

### Método 2: Manual

1. Execute o teste gerando o arquivo JSON:
```bash
k6 run --env BASE_URL=http://localhost:3000 --out json=test/k6/results.json test/k6/checkout.test.js
```

2. Gere o relatório HTML:
```bash
node test/k6/generate-report.js
```

3. Abra o arquivo `test/k6/report.html` no navegador.

## 📄 Conteúdo do Relatório

O relatório HTML inclui:

### 1. Resumo Executivo
- Total de requisições
- Taxa de sucesso
- Iterações completas
- Tempo médio de resposta
- Percentil 95
- Dados recebidos

### 2. Thresholds
- Status de cada threshold (PASS/FAIL)
- Valores alcançados
- Indicadores visuais de sucesso/falha

### 3. Checks
- Tabela detalhada de todos os checks executados
- Taxa de sucesso por check
- Status individual (PASS/FAIL)

### 4. Métricas HTTP
- Estatísticas detalhadas (média, mínimo, máximo, mediana, percentis)
- Tempo de resposta das requisições

### 5. Métrica Customizada (Checkout Duration)
- Estatísticas da Trend metric `checkout_duration`
- Análise específica do endpoint de checkout

### 6. Informações do Teste
- Total de requisições e falhas
- Taxa de falha
- Dados enviados e recebidos
- Duração do teste

## 🎨 Características do Relatório

- **Design Moderno**: Interface limpa e profissional
- **Responsivo**: Funciona bem em diferentes tamanhos de tela
- **Visual**: Cores e badges para fácil identificação de status
- **Completo**: Todas as métricas importantes em um único lugar
- **Fácil de Compartilhar**: Arquivo HTML único, sem dependências externas

## 📍 Localização dos Arquivos

- **Relatório HTML**: `test/k6/report.html`
- **Dados JSON**: `test/k6/results.json`
- **Script de Geração**: `test/k6/generate-report.js`
- **Script de Execução**: `test/k6/run-test-with-report.sh`

## 🔄 Atualizando o Relatório

Para gerar um novo relatório com os dados mais recentes:

1. Execute o teste novamente (isso sobrescreve `results.json`)
2. Execute `node test/k6/generate-report.js`
3. Atualize a página no navegador

## 💡 Dicas

- Mantenha o servidor rodando antes de executar o teste
- O relatório é gerado automaticamente após cada execução do script
- Você pode compartilhar o arquivo HTML com a equipe
- O relatório inclui timestamp da execução

