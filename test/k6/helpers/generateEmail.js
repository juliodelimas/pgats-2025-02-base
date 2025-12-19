/**
 * @deprecated Use faker.js generateEmail() instead
 * Gera um email aleatório único para testes
 * @returns {string} Email aleatório no formato test-{timestamp}-{random}@example.com
 */
export function generateEmail() {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `test-${timestamp}-${random}@example.com`;
}


