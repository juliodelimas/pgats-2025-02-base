/**
 * Helper functions para geração de dados aleatórios (simulando Faker)
 * Gera dados realistas para testes de performance
 */

const firstNames = ['João', 'Maria', 'Pedro', 'Ana', 'Carlos', 'Julia', 'Lucas', 'Fernanda', 'Rafael', 'Beatriz'];
const lastNames = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Costa', 'Pereira', 'Rodrigues', 'Almeida', 'Nascimento', 'Lima'];
const domains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'example.com'];

/**
 * Gera um nome completo aleatório
 * @returns {string} Nome completo
 */
export function generateName() {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${firstName} ${lastName}`;
}

/**
 * Gera um email aleatório único usando Faker-like approach
 * @returns {string} Email aleatório
 */
export function generateEmail() {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  const domain = domains[Math.floor(Math.random() * domains.length)];
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)].toLowerCase();
  return `${firstName}.${timestamp}.${random}@${domain}`;
}

/**
 * Gera uma senha aleatória
 * @param {number} length - Tamanho da senha (padrão: 12)
 * @returns {string} Senha aleatória
 */
export function generatePassword(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

/**
 * Gera um número aleatório entre min e max
 * @param {number} min - Valor mínimo
 * @param {number} max - Valor máximo
 * @returns {number} Número aleatório
 */
export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Seleciona um item aleatório de um array
 * @param {Array} array - Array de itens
 * @returns {*} Item aleatório
 */
export function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

