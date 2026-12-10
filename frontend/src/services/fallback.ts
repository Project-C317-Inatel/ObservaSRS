/**
 * Retorna true exclusivamente quando a flag VITE_USE_MOCKS estiver configurada como 'true',
 * indicando que os hooks devem retornar os dados simulados locais sem chamar a API.
 */
export function isMockMode(): boolean {
  return import.meta.env.VITE_USE_MOCKS === 'true';
}

/**
 * Dados demonstrativos exigem a flag explícita, inclusive no desenvolvimento.
 * Falhas da API não devem ser escondidas por exemplos locais.
 */
export function shouldUseFallback(): boolean {
  return isMockMode();
}
