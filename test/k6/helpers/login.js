import http from 'k6/http';
import { check } from 'k6';
import { getBaseUrl } from './getBaseUrl.js';

/**
 * Realiza login do usuário e retorna o token JWT
 * @param {string} email - Email do usuário
 * @param {string} password - Senha do usuário
 * @returns {string|null} Token JWT ou null se o login falhar
 */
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
        // Verifica tanto data.token quanto token diretamente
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
      // Tenta primeiro data.token, depois token diretamente
      return body.data?.token || body.token;
    } catch (e) {
      return null;
    }
  }

  return null;
}
