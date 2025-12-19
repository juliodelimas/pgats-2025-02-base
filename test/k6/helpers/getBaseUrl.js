/**
 * Obtém a URL base da API a partir da variável de ambiente BASE_URL
 * @returns {string} URL base da API
 */
export function getBaseUrl() {
  const baseUrl = __ENV.BASE_URL;
  if (!baseUrl) {
    throw new Error('BASE_URL environment variable is required');
  }
  // Remove trailing slash if present
  return baseUrl.replace(/\/$/, '');
}


