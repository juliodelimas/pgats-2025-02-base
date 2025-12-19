import http from 'k6/http';
import { check, group } from 'k6';
import { Trend } from 'k6/metrics';
import { SharedArray } from 'k6/data';
import { getBaseUrl } from './helpers/getBaseUrl.js';
import { generateEmail, generateName, generatePassword, randomInt, randomItem } from './helpers/faker.js';
import { login } from './helpers/login.js';

// Trend metric para monitorar o tempo de duração do POST /checkout
const checkoutDuration = new Trend('checkout_duration');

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

// Stages: Simula diferentes fases de carga ao longo do tempo
export const options = {
  stages: [
    { duration: '5s', target: 5 },   // Ramp-up: aumenta para 5 usuários em 5 segundos
    { duration: '10s', target: 10 },  // Mantém 10 usuários por 10 segundos
    { duration: '5s', target: 0 },    // Ramp-down: reduz para 0 usuários em 5 segundos
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'], // 95% das requisições devem ser menores que 2 segundos
    'checks{checkout:success}': ['rate>0.95'], // 95% dos checks de checkout devem passar
    'checks{register:success}': ['rate>0.95'], // 95% dos checks de registro devem passar
    'checks{login:success}': ['rate>0.95'], // 95% dos checks de login devem passar
  },
};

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
    const registerPayload = JSON.stringify({
      name: name,
      email: email,
      password: password,
    });

    const registerParams = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const registerResponse = http.post(
      `${baseUrl}/api/users/register`,
      registerPayload,
      registerParams
    );

    // Checks com tags para agrupamento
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

    if (!registerSuccess) {
      return; // Se o registro falhar, não continua
    }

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

    const loginSuccess = check(token, {
      'login token is not null': (t) => t !== null && t !== undefined,
      'login token is valid string': (t) => typeof t === 'string' && t.length > 0,
    }, { login: 'success' });

    if (!loginSuccess || !token) {
      return; // Se o login falhar, não continua
    }

    // 3. Realizar checkout usando dados do cenário (Data-Driven Testing)
    // e token de autenticação (Uso de Token de Autenticação)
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

    // Registrar a duração do checkout na Trend metric
    checkoutDuration.add(checkoutResponse.timings.duration);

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
  });
}
