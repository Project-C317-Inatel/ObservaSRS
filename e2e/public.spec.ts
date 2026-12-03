import { expect, test } from '@playwright/test';

test.describe('navegação pública', () => {
  test('carrega a home com dados da aplicação', async ({ page }) => {
    const registros = page.waitForResponse(
      (response) => response.url().includes('/registros-indicadores') && response.status() === 200,
    );

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Observa SRS' })).toBeVisible();
    await registros;
  });

  test('navega pelas páginas públicas principais', async ({ page }) => {
    await page.goto('/indicadores');
    await expect(page.getByRole('heading', { name: 'Indicadores de turismo' })).toBeVisible();

    await page.goto('/inventario');
    await expect(
      page.getByRole('heading', { name: 'PIT — Plano de Inventário Turístico' }),
    ).toBeVisible();

    await page.goto('/coleta');
    await expect(
      page.getByRole('heading', { name: 'Informe os dados do seu estabelecimento' }),
    ).toBeVisible();
  });
});
