const fs = require('fs');
const path = require('path');

// Lê o arquivo JSON de resultados
const resultsFile = path.join(__dirname, 'results.json');
const outputFile = path.join(__dirname, 'report.html');

if (!fs.existsSync(resultsFile)) {
  console.error('Arquivo results.json não encontrado! Execute o teste primeiro com --out json=results.json');
  process.exit(1);
}

// Processa o arquivo JSON linha por linha
const lines = fs.readFileSync(resultsFile, 'utf8').split('\n').filter(line => line.trim());

const metrics = {};
const checks = {};
const thresholds = {};
let testStartTime = null;
let testEndTime = null;

// Processa cada linha do JSON
lines.forEach(line => {
  try {
    const data = JSON.parse(line);
    
    if (data.type === 'Metric') {
      const metricName = data.metric;
      if (!metrics[metricName]) {
        metrics[metricName] = {
          name: metricName,
          type: data.data.type,
          values: [],
          thresholds: data.data.thresholds || []
        };
      }
    } else if (data.type === 'Point') {
      const metricName = data.metric;
      if (!testStartTime || new Date(data.data.time) < testStartTime) {
        testStartTime = new Date(data.data.time);
      }
      if (!testEndTime || new Date(data.data.time) > testEndTime) {
        testEndTime = new Date(data.data.time);
      }
      
      if (metricName === 'checks') {
        const checkName = data.data.tags.check || 'unknown';
        if (!checks[checkName]) {
          checks[checkName] = { passed: 0, failed: 0 };
        }
        if (data.data.value === 1) {
          checks[checkName].passed++;
        } else {
          checks[checkName].failed++;
        }
      } else {
        if (!metrics[metricName]) {
          metrics[metricName] = {
            name: metricName,
            type: 'trend',
            values: []
          };
        }
        metrics[metricName].values.push({
          time: new Date(data.data.time),
          value: data.data.value,
          tags: data.data.tags
        });
      }
    }
  } catch (e) {
    // Ignora linhas inválidas
  }
});

// Calcula estatísticas
function calculateStats(values) {
  if (!values || values.length === 0) return null;
  
  const nums = values.map(v => v.value).filter(v => typeof v === 'number');
  if (nums.length === 0) return null;
  
  nums.sort((a, b) => a - b);
  const sum = nums.reduce((a, b) => a + b, 0);
  const avg = sum / nums.length;
  const min = nums[0];
  const max = nums[nums.length - 1];
  const med = nums[Math.floor(nums.length / 2)];
  const p90 = nums[Math.floor(nums.length * 0.9)];
  const p95 = nums[Math.floor(nums.length * 0.95)];
  
  return { avg, min, max, med, p90, p95, count: nums.length };
}

// Processa métricas principais
const httpReqDuration = metrics.http_req_duration ? calculateStats(metrics.http_req_duration.values) : null;
const httpReqs = metrics.http_reqs ? metrics.http_reqs.values.reduce((sum, v) => sum + v.value, 0) : 0;
const httpReqFailed = metrics.http_req_failed ? metrics.http_req_failed.values.reduce((sum, v) => sum + v.value, 0) : 0;
const iterations = metrics.iterations ? metrics.iterations.values.reduce((sum, v) => sum + v.value, 0) : 0;
const checkoutDuration = metrics.checkout_duration ? calculateStats(metrics.checkout_duration.values) : null;
const dataReceived = metrics.data_received ? metrics.data_received.values.reduce((sum, v) => sum + v.value, 0) : 0;
const dataSent = metrics.data_sent ? metrics.data_sent.values.reduce((sum, v) => sum + v.value, 0) : 0;

// Verifica thresholds
const thresholdResults = [];
if (httpReqDuration && httpReqDuration.p95 < 2000) {
  thresholdResults.push({ name: 'http_req_duration p(95)<2000', status: 'PASS', value: `${httpReqDuration.p95.toFixed(2)}ms` });
} else if (httpReqDuration) {
  thresholdResults.push({ name: 'http_req_duration p(95)<2000', status: 'FAIL', value: `${httpReqDuration.p95.toFixed(2)}ms` });
}

// Calcula taxa de sucesso dos checks
const totalChecks = Object.values(checks).reduce((sum, c) => sum + c.passed + c.failed, 0);
const passedChecks = Object.values(checks).reduce((sum, c) => sum + c.passed, 0);
const checkRate = totalChecks > 0 ? (passedChecks / totalChecks * 100).toFixed(2) : 100;

Object.keys(checks).forEach(tag => {
  const check = checks[tag];
  const rate = (check.passed + check.failed) > 0 ? (check.passed / (check.passed + check.failed) * 100).toFixed(2) : 100;
  if (rate >= 95) {
    thresholdResults.push({ name: `checks{${tag}}`, status: 'PASS', value: `${rate}%` });
  } else {
    thresholdResults.push({ name: `checks{${tag}}`, status: 'FAIL', value: `${rate}%` });
  }
});

const testDuration = testEndTime && testStartTime ? ((testEndTime - testStartTime) / 1000).toFixed(2) : 'N/A';

// Gera HTML
const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Relatório de Performance K6 - Checkout Test</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 20px;
            min-height: 100vh;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            overflow: hidden;
        }
        
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }
        
        .header h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
        }
        
        .header .subtitle {
            font-size: 1.2em;
            opacity: 0.9;
        }
        
        .content {
            padding: 40px;
        }
        
        .summary-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        
        .card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 25px;
            border-left: 4px solid #667eea;
            transition: transform 0.2s;
        }
        
        .card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        
        .card h3 {
            color: #667eea;
            font-size: 0.9em;
            text-transform: uppercase;
            margin-bottom: 10px;
            letter-spacing: 1px;
        }
        
        .card .value {
            font-size: 2em;
            font-weight: bold;
            color: #2d3748;
        }
        
        .card .unit {
            font-size: 0.8em;
            color: #718096;
            margin-left: 5px;
        }
        
        .section {
            margin-bottom: 40px;
        }
        
        .section h2 {
            color: #2d3748;
            font-size: 1.8em;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #e2e8f0;
        }
        
        .thresholds {
            display: grid;
            gap: 15px;
        }
        
        .threshold-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px 20px;
            background: #f8f9fa;
            border-radius: 8px;
            border-left: 4px solid #48bb78;
        }
        
        .threshold-item.fail {
            border-left-color: #f56565;
        }
        
        .threshold-item .status {
            padding: 5px 15px;
            border-radius: 20px;
            font-weight: bold;
            font-size: 0.9em;
        }
        
        .threshold-item .status.pass {
            background: #c6f6d5;
            color: #22543d;
        }
        
        .threshold-item .status.fail {
            background: #fed7d7;
            color: #742a2a;
        }
        
        .checks-table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        
        .checks-table th {
            background: #667eea;
            color: white;
            padding: 15px;
            text-align: left;
            font-weight: 600;
        }
        
        .checks-table td {
            padding: 15px;
            border-bottom: 1px solid #e2e8f0;
        }
        
        .checks-table tr:hover {
            background: #f8f9fa;
        }
        
        .badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 0.85em;
            font-weight: bold;
        }
        
        .badge.success {
            background: #c6f6d5;
            color: #22543d;
        }
        
        .badge.fail {
            background: #fed7d7;
            color: #742a2a;
        }
        
        .chart-container {
            position: relative;
            height: 400px;
            margin: 20px 0;
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-top: 20px;
        }
        
        .stat-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
        }
        
        .stat-item .label {
            font-size: 0.85em;
            color: #718096;
            margin-bottom: 5px;
        }
        
        .stat-item .value {
            font-size: 1.5em;
            font-weight: bold;
            color: #2d3748;
        }
        
        .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            color: #718096;
            font-size: 0.9em;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📊 Relatório de Performance K6</h1>
            <div class="subtitle">Teste de Checkout - Fluxo Completo</div>
            <div style="margin-top: 15px; font-size: 0.9em; opacity: 0.8;">
                Executado em: ${new Date().toLocaleString('pt-BR')} | Duração: ${testDuration}s
            </div>
        </div>
        
        <div class="content">
            <!-- Resumo Executivo -->
            <div class="section">
                <h2>📈 Resumo Executivo</h2>
                <div class="summary-cards">
                    <div class="card">
                        <h3>Total de Requisições</h3>
                        <div class="value">${httpReqs.toLocaleString()}<span class="unit">reqs</span></div>
                    </div>
                    <div class="card">
                        <h3>Taxa de Sucesso</h3>
                        <div class="value">${((1 - httpReqFailed / httpReqs) * 100).toFixed(2)}<span class="unit">%</span></div>
                    </div>
                    <div class="card">
                        <h3>Iterações Completas</h3>
                        <div class="value">${iterations.toLocaleString()}<span class="unit">iter</span></div>
                    </div>
                    <div class="card">
                        <h3>Tempo Médio de Resposta</h3>
                        <div class="value">${httpReqDuration ? httpReqDuration.avg.toFixed(2) : 'N/A'}<span class="unit">ms</span></div>
                    </div>
                    <div class="card">
                        <h3>Percentil 95</h3>
                        <div class="value">${httpReqDuration ? httpReqDuration.p95.toFixed(2) : 'N/A'}<span class="unit">ms</span></div>
                    </div>
                    <div class="card">
                        <h3>Dados Recebidos</h3>
                        <div class="value">${(dataReceived / 1024 / 1024).toFixed(2)}<span class="unit">MB</span></div>
                    </div>
                </div>
            </div>
            
            <!-- Thresholds -->
            <div class="section">
                <h2>✅ Thresholds</h2>
                <div class="thresholds">
                    ${thresholdResults.map(t => `
                        <div class="threshold-item ${t.status === 'FAIL' ? 'fail' : ''}">
                            <span><strong>${t.name}</strong></span>
                            <div>
                                <span class="status ${t.status.toLowerCase()}">${t.status}</span>
                                <span style="margin-left: 15px; color: #718096;">${t.value}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <!-- Checks -->
            <div class="section">
                <h2>✔️ Checks</h2>
                <table class="checks-table">
                    <thead>
                        <tr>
                            <th>Check</th>
                            <th>Passou</th>
                            <th>Falhou</th>
                            <th>Taxa de Sucesso</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${Object.entries(checks).map(([name, check]) => {
                            const total = check.passed + check.failed;
                            const rate = total > 0 ? ((check.passed / total) * 100).toFixed(2) : 100;
                            const status = rate >= 95 ? 'success' : 'fail';
                            return `
                                <tr>
                                    <td><strong>${name}</strong></td>
                                    <td>${check.passed}</td>
                                    <td>${check.failed}</td>
                                    <td>${rate}%</td>
                                    <td><span class="badge ${status}">${status === 'success' ? 'PASS' : 'FAIL'}</span></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
            
            <!-- Métricas HTTP -->
            <div class="section">
                <h2>🌐 Métricas HTTP</h2>
                ${httpReqDuration ? `
                    <div class="stats-grid">
                        <div class="stat-item">
                            <div class="label">Média</div>
                            <div class="value">${httpReqDuration.avg.toFixed(2)}ms</div>
                        </div>
                        <div class="stat-item">
                            <div class="label">Mínimo</div>
                            <div class="value">${httpReqDuration.min.toFixed(2)}ms</div>
                        </div>
                        <div class="stat-item">
                            <div class="label">Máximo</div>
                            <div class="value">${httpReqDuration.max.toFixed(2)}ms</div>
                        </div>
                        <div class="stat-item">
                            <div class="label">Mediana</div>
                            <div class="value">${httpReqDuration.med.toFixed(2)}ms</div>
                        </div>
                        <div class="stat-item">
                            <div class="label">Percentil 90</div>
                            <div class="value">${httpReqDuration.p90.toFixed(2)}ms</div>
                        </div>
                        <div class="stat-item">
                            <div class="label">Percentil 95</div>
                            <div class="value">${httpReqDuration.p95.toFixed(2)}ms</div>
                        </div>
                    </div>
                ` : '<p>Nenhuma métrica HTTP disponível</p>'}
            </div>
            
            <!-- Métrica Customizada: Checkout Duration -->
            ${checkoutDuration ? `
            <div class="section">
                <h2>⏱️ Duração do Checkout (Trend)</h2>
                <div class="stats-grid">
                    <div class="stat-item">
                        <div class="label">Média</div>
                        <div class="value">${checkoutDuration.avg.toFixed(2)}ms</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Mínimo</div>
                        <div class="value">${checkoutDuration.min.toFixed(2)}ms</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Máximo</div>
                        <div class="value">${checkoutDuration.max.toFixed(2)}ms</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Mediana</div>
                        <div class="value">${checkoutDuration.med.toFixed(2)}ms</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Percentil 90</div>
                        <div class="value">${checkoutDuration.p90.toFixed(2)}ms</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Percentil 95</div>
                        <div class="value">${checkoutDuration.p95.toFixed(2)}ms</div>
                    </div>
                </div>
            </div>
            ` : ''}
            
            <!-- Informações do Teste -->
            <div class="section">
                <h2>ℹ️ Informações do Teste</h2>
                <div class="stats-grid">
                    <div class="stat-item">
                        <div class="label">Total de Requisições</div>
                        <div class="value">${httpReqs.toLocaleString()}</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Requisições Falhadas</div>
                        <div class="value">${httpReqFailed}</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Taxa de Falha</div>
                        <div class="value">${((httpReqFailed / httpReqs) * 100).toFixed(2)}%</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Iterações</div>
                        <div class="value">${iterations.toLocaleString()}</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Dados Enviados</div>
                        <div class="value">${(dataSent / 1024 / 1024).toFixed(2)} MB</div>
                    </div>
                    <div class="stat-item">
                        <div class="label">Dados Recebidos</div>
                        <div class="value">${(dataReceived / 1024 / 1024).toFixed(2)} MB</div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="footer">
            Relatório gerado automaticamente pelo K6 Performance Testing Tool
        </div>
    </div>
</body>
</html>`;

// Salva o HTML
fs.writeFileSync(outputFile, html, 'utf8');
console.log(`✅ Relatório HTML gerado com sucesso: ${outputFile}`);
console.log(`📊 Abra o arquivo no navegador para visualizar o relatório completo.`);

