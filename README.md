# API Checkout Rest e GraphQL

Se você é aluno da Pós-Graduação em Automação de Testes de Software (Turma 2), faça um fork desse repositório e boa sorte em seu trabalho de conclusão da disciplina.

## Instalação

```bash
npm install express jsonwebtoken swagger-ui-express apollo-server-express graphql
```

## Exemplos de chamadas

### REST

#### Registro de usuário
```bash
curl -X POST http://localhost:3000/api/users/register \
	-H "Content-Type: application/json" \
	-d '{"name":"Novo Usuário","email":"novo@email.com","password":"senha123"}'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/users/login \
	-H "Content-Type: application/json" \
	-d '{"email":"novo@email.com","password":"senha123"}'
```

#### Checkout (boleto)
```bash
curl -X POST http://localhost:3000/api/checkout \
	-H "Content-Type: application/json" \
	-H "Authorization: Bearer <TOKEN_JWT>" \
	-d '{
		"items": [{"productId":1,"quantity":2}],
		"freight": 20,
		"paymentMethod": "boleto"
	}'
```

#### Checkout (cartão de crédito)
```bash
curl -X POST http://localhost:3000/api/checkout \
	-H "Content-Type: application/json" \
	-H "Authorization: Bearer <TOKEN_JWT>" \
	-d '{
		"items": [{"productId":2,"quantity":1}],
		"freight": 15,
		"paymentMethod": "credit_card",
		"cardData": {
			"number": "4111111111111111",
			"name": "Nome do Titular",
			"expiry": "12/30",
			"cvv": "123"
		}
	}'
```

### GraphQL

#### Registro de usuário
Mutation:
```graphql
mutation Register($name: String!, $email: String!, $password: String!) {
  register(name: $name, email: $email, password: $password) {
    email
    name
  }
}

Variables:
{
  "name": "Julio",
  "email": "julio@abc.com",
  "password": "123456"
}
```

#### Login
Mutation:
```graphql
mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) {
    token
  }
}

Variables:
{
  "email": "alice@email.com",
  "password": "123456"
}
```


#### Checkout (boleto)
Mutation (envie o token JWT no header Authorization: Bearer <TOKEN_JWT>):
```graphql
mutation Checkout($items: [CheckoutItemInput!]!, $freight: Float!, $paymentMethod: String!, $cardData: CardDataInput) {
  checkout(items: $items, freight: $freight, paymentMethod: $paymentMethod, cardData: $cardData) {
    freight
    items {
      productId
      quantity
    }
    paymentMethod
    userId
    valorFinal
  }
}

Variables:
{
  "items": [
    {
      "productId": 1,
      "quantity": 2
    },
    {
      "productId": 2,
      "quantity": 1
    }
  ],
  "freight": 10,
  "paymentMethod": "boleto"
}
```

#### Checkout (cartão de crédito)
Mutation (envie o token JWT no header Authorization: Bearer <TOKEN_JWT>):
```graphql
mutation {
	checkout(
		items: [{productId: 2, quantity: 1}],
		freight: 15,
		paymentMethod: "credit_card",
		cardData: {
			number: "4111111111111111",
			name: "Nome do Titular",
			expiry: "12/30",
			cvv: "123"
		}
	) {
		valorFinal
		paymentMethod
		freight
		items { productId quantity }
	}
}

Variables:
{
  "items": [
    {
      "productId": 1,
      "quantity": 2
    },
    {
      "productId": 2,
      "quantity": 1
    }
  ],
  "freight": 10,
  "paymentMethod": "credit_card",
  "cardData": {
    "cvv": "123",
    "expiry": "10/04",
    "name": "Julio Costa",
    "number": "1234432112344321"
  }
}
```

#### Consulta de usuários
Query:
```graphql
query Users {
  users {
    email
    name
  }
}
```

## Como rodar

### REST
```bash
node rest/server.js
```
Acesse a documentação Swagger em [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

### GraphQL
```bash
node graphql/app.js
```
Acesse o playground GraphQL em [http://localhost:4000/graphql](http://localhost:4000/graphql)

## Endpoints REST
- POST `/api/users/register` — Registro de usuário
- POST `/api/users/login` — Login (retorna token JWT)
- POST `/api/checkout` — Checkout (requer token JWT)

## Regras de Checkout
- Só pode fazer checkout com token JWT válido
- Informe lista de produtos, quantidades, valor do frete, método de pagamento e dados do cartão se necessário
- 5% de desconto no valor total se pagar com cartão
- Resposta do checkout contém valor final

## Banco de dados
- Usuários e produtos em memória (veja arquivos em `src/models`)

## Testes
- Para testes automatizados, importe o `app` de `rest/app.js` ou `graphql/app.js` sem o método `listen()`

## Documentação
- Swagger disponível em `/api-docs`
- Playground GraphQL disponível em `/graphql`


==========================================================================================================================================================================

# Teste de Performance K6 - Documentação de Conceitos

Este documento explica onde e como cada conceito de teste de performance foi aplicado no código do teste K6.

## 📋 Índice

1. [Thresholds](#1-thresholds)
2. [Checks](#2-checks)
3. [Helpers](#3-helpers)
4. [Trends](#4-trends)
5. [Faker](#5-faker)
6. [Variável de Ambiente](#6-variável-de-ambiente)
7. [Stages](#7-stages)
8. [Reaproveitamento de Resposta](#8-reaproveitamento-de-resposta)
9. [Uso de Token de Autenticação](#9-uso-de-token-de-autenticação)
10. [Data-Driven Testing](#10-data-driven-testing)
11. [Groups](#11-groups)

---

## 1. Thresholds

**Localização**: `test/k6/checkout.test.js` (linhas 30-35)

**Explicação**: Thresholds são limites de performance que definem critérios de sucesso ou falha do teste. Eles permitem que o K6 falhe automaticamente se os critérios não forem atendidos.

**Código**:
```javascript
thresholds: {
  http_req_duration: ['p(95)<2000'], // 95% das requisições devem ser menores que 2 segundos
  'checks{checkout:success}': ['rate>0.95'], // 95% dos checks de checkout devem passar
  'checks{register:success}': ['rate>0.95'], // 95% dos checks de registro devem passar
  'checks{login:success}': ['rate>0.95'], // 95% dos checks de login devem passar
},
```

**Como funciona**:
- `http_req_duration: ['p(95)<2000']` - Define que o percentil 95 do tempo de resposta deve ser menor que 2000ms (2 segundos)
- `checks{checkout:success}: ['rate>0.95']` - Define que pelo menos 95% dos checks com tag `checkout:success` devem passar
- Os thresholds são avaliados durante toda a execução do teste e o teste falha se algum não for atendido

---

## 2. Checks

**Localização**: `test/k6/checkout.test.js` (linhas 71-81, 99-102, 137-155)

**Explicação**: Checks são validações que verificam se as respostas das requisições atendem aos critérios esperados. Eles retornam `true` ou `false` e podem ser agrupados com tags.

**Código - Check de Registro**:
```javascript
const registerSuccess = check(registerResponse, {
  'register status is 201': (r) => r.status === 201,
  'register response has user': (r) => {
    try {
      const body = JSON.parse(r.body);
      return body.user !== undefined && body.user.email === email;
    } catch (e) {
      return false;
    }
  },
}, { register: 'success' });
```

**Código - Check de Login**:
```javascript
const loginSuccess = check(token, {
  'login token is not null': (t) => t !== null && t !== undefined,
  'login token is valid string': (t) => typeof t === 'string' && t.length > 0,
}, { login: 'success' });
```

**Código - Check de Checkout**:
```javascript
check(checkoutResponse, {
  'checkout status is 200': (r) => r.status === 200,
  'checkout response has total': (r) => {
    try {
      const body = JSON.parse(r.body);
      return body.total !== undefined && typeof body.total === 'number';
    } catch (e) {
      return false;
    }
  },
  'checkout response has correct userId': (r) => {
    try {
      const body = JSON.parse(r.body);
      return body.userId !== undefined;
    } catch (e) {
      return false;
    }
  },
}, { checkout: 'success' });
```

**Como funciona**:
- Cada check valida uma condição específica (status code, estrutura da resposta, etc.)
- As tags (`{ register: 'success' }`) permitem agrupar checks para thresholds específicos
- Os resultados dos checks aparecem no relatório final do K6

---

## 3. Helpers

**Localização**: `test/k6/helpers/`

**Explicação**: Helpers são funções reutilizáveis que encapsulam lógica comum, facilitando a manutenção e reutilização do código.

### 3.1. getBaseUrl.js

**Código**:
```javascript
export function getBaseUrl() {
  const baseUrl = __ENV.BASE_URL;
  if (!baseUrl) {
    throw new Error('BASE_URL environment variable is required');
  }
  // Remove trailing slash if present
  return baseUrl.replace(/\/$/, '');
}
```

**Uso no teste**:
```javascript
const baseUrl = getBaseUrl();
```

### 3.2. login.js

**Código**:
```javascript
export function login(email, password) {
  const baseUrl = getBaseUrl();
  const url = `${baseUrl}/api/users/login`;
  
  const payload = JSON.stringify({
    email: email,
    password: password
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const response = http.post(url, payload, params);

  const loginSuccess = check(response, {
    'login status is 200': (r) => r.status === 200,
    'login response has token': (r) => {
      try {
        const body = JSON.parse(r.body);
        return (body.data?.token !== undefined && body.data.token !== null) ||
               (body.token !== undefined && body.token !== null);
      } catch (e) {
        return false;
      }
    },
  });

  if (loginSuccess && response.status === 200) {
    try {
      const body = JSON.parse(response.body);
      return body.data?.token || body.token;
    } catch (e) {
      return null;
    }
  }

  return null;
}
```

**Uso no teste**:
```javascript
const token = login(email, password);
```

**Como funciona**:
- Encapsula toda a lógica de login em uma função reutilizável
- Retorna o token JWT ou `null` se o login falhar
- Pode ser reutilizado em outros testes

### 3.3. faker.js

Ver seção [5. Faker](#5-faker) para detalhes.

---

## 4. Trends

**Localização**: `test/k6/checkout.test.js` (linhas 9-10, 135)

**Explicação**: Trends são métricas customizadas que permitem rastrear valores numéricos ao longo do tempo. São úteis para monitorar métricas específicas do negócio.

**Código - Definição**:
```javascript
import { Trend } from 'k6/metrics';

// Trend metric para monitorar o tempo de duração do POST /checkout
const checkoutDuration = new Trend('checkout_duration');
```

**Código - Uso**:
```javascript
// Registrar a duração do checkout na Trend metric
checkoutDuration.add(checkoutResponse.timings.duration);
```

**Como funciona**:
- Cria uma métrica customizada chamada `checkout_duration`
- A cada requisição de checkout, adiciona o tempo de duração à métrica
- No relatório final, mostra estatísticas (média, min, max, percentis) dessa métrica

**Resultado no relatório**:
```
CUSTOM
checkout_duration..............: avg=2.715079 min=0.487 med=2.454  max=20.271  p(90)=4.819   p(95)=5.9126
```

---

## 5. Faker

**Localização**: `test/k6/helpers/faker.js`

**Explicação**: Faker é uma biblioteca para geração de dados aleatórios realistas. Como o K6 não tem suporte nativo ao Faker, criamos funções helper que simulam esse comportamento.

**Código**:
```javascript
const firstNames = ['João', 'Maria', 'Pedro', 'Ana', 'Carlos', 'Julia', 'Lucas', 'Fernanda', 'Rafael', 'Beatriz'];
const lastNames = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Costa', 'Pereira', 'Rodrigues', 'Almeida', 'Nascimento', 'Lima'];
const domains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'example.com'];

export function generateName() {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${firstName} ${lastName}`;
}

export function generateEmail() {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  const domain = domains[Math.floor(Math.random() * domains.length)];
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)].toLowerCase();
  return `${firstName}.${timestamp}.${random}@${domain}`;
}

export function generatePassword(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

export function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}
```

**Uso no teste**:
```javascript
import { generateEmail, generateName, generatePassword, randomItem } from './helpers/faker.js';

// Usando Faker para gerar dados realistas
const email = generateEmail();
const password = generatePassword(10);
const name = generateName();
```

**Como funciona**:
- `generateName()` - Gera nomes completos aleatórios combinando primeiro e último nome
- `generateEmail()` - Gera emails únicos usando timestamp e números aleatórios
- `generatePassword()` - Gera senhas aleatórias com caracteres especiais
- `randomItem()` - Seleciona um item aleatório de um array

---

## 6. Variável de Ambiente

**Localização**: `test/k6/helpers/getBaseUrl.js` (linha 6)

**Explicação**: Variáveis de ambiente permitem configurar valores sem modificar o código, facilitando a execução em diferentes ambientes.

**Código**:
```javascript
export function getBaseUrl() {
  const baseUrl = __ENV.BASE_URL;
  if (!baseUrl) {
    throw new Error('BASE_URL environment variable is required');
  }
  // Remove trailing slash if present
  return baseUrl.replace(/\/$/, '');
}
```

**Uso no teste**:
```javascript
const baseUrl = getBaseUrl();
```

**Como executar**:
```bash
k6 run --env BASE_URL=http://localhost:3000 test/k6/checkout.test.js
```

**Como funciona**:
- `__ENV.BASE_URL` acessa a variável de ambiente `BASE_URL`
- Se a variável não estiver definida, lança um erro
- Remove a barra final da URL se presente
- Permite executar o mesmo teste em diferentes ambientes (dev, staging, prod)

---

## 7. Stages

**Localização**: `test/k6/checkout.test.js` (linhas 24-29)

**Explicação**: Stages permitem simular diferentes fases de carga ao longo do tempo, simulando cenários realistas de uso.

**Código**:
```javascript
export const options = {
  stages: [
    { duration: '5s', target: 5 },   // Ramp-up: aumenta para 5 usuários em 5 segundos
    { duration: '10s', target: 10 },  // Mantém 10 usuários por 10 segundos
    { duration: '5s', target: 0 },    // Ramp-down: reduz para 0 usuários em 5 segundos
  ],
  // ... outros options
};
```

**Como funciona**:
- **Stage 1** (`5s`, `target: 5`): Aumenta gradualmente de 0 para 5 usuários virtuais em 5 segundos (ramp-up)
- **Stage 2** (`10s`, `target: 10`): Mantém 10 usuários virtuais por 10 segundos (carga constante)
- **Stage 3** (`5s`, `target: 0`): Reduz gradualmente de 10 para 0 usuários em 5 segundos (ramp-down)

**Benefícios**:
- Simula crescimento gradual de tráfego (mais realista)
- Permite identificar problemas durante o aumento de carga
- Testa estabilidade sob carga constante
- Simula redução gradual de tráfego

------

## 8. Reaproveitamento de Resposta

**Localização**: `test/k6/checkout.test.js` (linhas 87-94)

**Explicação**: Reaproveitamento de resposta consiste em extrair dados de uma resposta HTTP e reutilizá-los em requisições subsequentes, simulando fluxos reais de aplicação.

**Código**:
```javascript
// Reaproveitamento de Resposta: Extrai dados da resposta do registro
let registeredUser = null;
try {
  const registerBody = JSON.parse(registerResponse.body);
  registeredUser = registerBody.user;
} catch (e) {
  // Se não conseguir parsear, continua com os dados originais
}

// 2. Fazer login usando os dados do registro (reaproveitamento)
const token = login(email, password);
```

**Como funciona**:
1. Após o registro, extrai o objeto `user` da resposta
2. Reutiliza o `email` e `password` (que foram usados no registro) para fazer login
3. O token obtido do login é reutilizado na requisição de checkout

**Fluxo completo**:
```
Registro → Extrai user da resposta
    ↓
Login → Usa email/password do registro → Obtém token
    ↓
Checkout → Usa token do login
```

**Benefícios**:
- Simula fluxos reais de aplicação
- Evita duplicação de dados
- Garante consistência entre requisições relacionadas

---

## 9. Uso de Token de Autenticação

**Localização**: `test/k6/checkout.test.js` (linhas 97, 124)

**Explicação**: Autenticação via token JWT é essencial para APIs protegidas. O teste obtém o token do login e o utiliza nas requisições autenticadas.

**Código - Obtenção do Token**:
```javascript
// 2. Fazer login usando os dados do registro (reaproveitamento)
const token = login(email, password);

const loginSuccess = check(token, {
  'login token is not null': (t) => t !== null && t !== undefined,
  'login token is valid string': (t) => typeof t === 'string' && t.length > 0,
}, { login: 'success' });
```

**Código - Uso do Token**:
```javascript
const checkoutParams = {
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`, // Uso de Token de Autenticação
  },
};

const checkoutResponse = http.post(
  `${baseUrl}/api/checkout`,
  checkoutPayload,
  checkoutParams
);
```

**Como funciona**:
1. Faz login e obtém o token JWT da resposta
2. Valida se o token foi obtido com sucesso
3. Inclui o token no header `Authorization` usando o formato `Bearer <token>`
4. O servidor valida o token antes de processar a requisição de checkout

**Helper de Login** (em `helpers/login.js`):
```javascript
if (loginSuccess && response.status === 200) {
  try {
    const body = JSON.parse(response.body);
    // Tenta primeiro data.token, depois token diretamente
    return body.data?.token || body.token;
  } catch (e) {
    return null;
  }
}
```

---

## 10. Data-Driven Testing

**Localização**: `test/k6/checkout.test.js` (linhas 12-21, 42)

**Explicação**: Data-Driven Testing permite executar o mesmo teste com diferentes conjuntos de dados, aumentando a cobertura de cenários testados.

**Código - Definição dos Cenários**:
```javascript
import { SharedArray } from 'k6/data';

// Data-Driven Testing: Array de dados de teste para diferentes cenários
const testScenarios = new SharedArray('test_scenarios', function () {
  return [
    { productId: 1, quantity: 1, freight: 10, paymentMethod: 'cash' },
    { productId: 1, quantity: 2, freight: 15, paymentMethod: 'cash' },
    { productId: 2, quantity: 1, freight: 20, paymentMethod: 'cash' },
    { productId: 1, quantity: 1, freight: 10, paymentMethod: 'boleto' },
    { productId: 2, quantity: 2, freight: 25, paymentMethod: 'boleto' },
  ];
});
```

**Código - Seleção e Uso**:
```javascript
// Data-Driven Testing: Seleciona um cenário aleatório do array
const scenario = randomItem(testScenarios);

// 3. Realizar checkout usando dados do cenário (Data-Driven Testing)
const checkoutPayload = JSON.stringify({
  items: [
    {
      productId: scenario.productId,
      quantity: scenario.quantity,
    },
  ],
  freight: scenario.freight,
  paymentMethod: scenario.paymentMethod,
});
```

**Como funciona**:
- `SharedArray` é uma estrutura do K6 que permite compartilhar dados entre VUs de forma eficiente
- A cada iteração, seleciona aleatoriamente um cenário do array
- Usa os dados do cenário selecionado para montar a requisição de checkout
- Testa múltiplos cenários sem precisar escrever código duplicado

**Benefícios**:
- Aumenta a cobertura de testes
- Facilita adicionar novos cenários (basta adicionar ao array)
- Testa diferentes combinações de produtos, quantidades e métodos de pagamento
- Reduz duplicação de código

---

## 11. Groups

**Localização**: `test/k6/checkout.test.js` (linha 45)

**Explicação**: Groups permitem organizar o código em blocos lógicos, facilitando a análise de resultados e a organização do teste.

**Código**:
```javascript
import { group } from 'k6';

export default function () {
  const baseUrl = getBaseUrl();
  
  // Data-Driven Testing: Seleciona um cenário aleatório do array
  const scenario = randomItem(testScenarios);

  // Grupo: Fluxo completo de checkout (registro + login + checkout)
  group('Checkout Flow', () => {
    // Usando Faker para gerar dados realistas
    const email = generateEmail();
    const password = generatePassword(10);
    const name = generateName();

    // 1. Registrar usuário
    // ... código de registro ...

    // 2. Fazer login
    // ... código de login ...

    // 3. Realizar checkout
    // ... código de checkout ...
  });
}
```

**Como funciona**:
- `group('Checkout Flow', () => { ... })` agrupa todo o fluxo de checkout
- Todas as métricas e checks dentro do grupo são agrupadas com o nome do grupo
- Facilita identificar qual parte do teste está falhando ou sendo mais lenta

**Benefícios**:
- Organização clara do código
- Análise de resultados por grupo
- Facilita debugging (identifica qual grupo está com problema)
- Permite múltiplos grupos para testar diferentes fluxos

**Exemplo de múltiplos grupos**:
```javascript
group('User Registration', () => {
  // código de registro
});

group('User Login', () => {
  // código de login
});

group('Checkout Process', () => {
  // código de checkout
});
```

---

## 📊 Resumo dos Conceitos

| Conceito                         | Arquivo                 | Linhas                 | Status |
|----------------------------------|-------------------------|------------------------|--------|
| **Thresholds**                   | `checkout.test.js`      | 30-35                  | ✅     |
| **Checks**                       | `checkout.test.js`      | 71-81, 99-102, 137-155 | ✅     |
| **Helpers**                      | `helpers/`              | Vários arquivos        | ✅     |
| **Trends**                       | `checkout.test.js`      | 9-10, 135              | ✅     |
| **Faker**                        | `helpers/faker.js`      | Todo arquivo           | ✅     |
| **Variável de Ambiente**         | `helpers/getBaseUrl.js` | 6                      | ✅     |
| **Stages**                       | `checkout.test.js`      | 24-29                  | ✅     |
| **Reaproveitamento de Resposta** | `checkout.test.js`      | 87-94                  | ✅     |
| **Token de Autenticação**        | `checkout.test.js`      | 97, 124                | ✅     |
| **Data-Driven Testing**          | `checkout.test.js`      | 12-21, 42              | ✅     |
| **Groups**                       | `checkout.test.js`      | 45                     | ✅     |

---

## 🚀 Como Executar

```bash
# Certifique-se de que o servidor está rodando
node rest/server.js

# Em outro terminal, execute o teste:
k6 run --env BASE_URL=http://localhost:3000 test/k6/checkout.test.js
```

## 📈 Resultados Esperados

O teste deve passar com:
- ✅ Todos os thresholds atendidos
- ✅ 100% dos checks passando
- ✅ Percentil 95 < 2000ms
- ✅ Métricas de Trend disponíveis no relatório

---

## 📝 Notas

- Todos os conceitos foram implementados seguindo as melhores práticas do K6
- O código está modularizado e reutilizável
- Os helpers podem ser facilmente reutilizados em outros testes
- O teste simula um fluxo real de aplicação (registro → login → checkout)

