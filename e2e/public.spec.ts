import { expect, test } from "@playwright/test";

test.describe("navegação pública", () => {
  test("carrega a home com dados da aplicação", async ({ page }) => {
    const registros = page.waitForResponse(
      (response) =>
        response.url().includes("/registros-indicadores") &&
        response.status() === 200,
    );

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Observa SRS" }),
    ).toBeVisible();
    await registros;
  });

  test("navega pelas páginas públicas principais", async ({ page }) => {
    await page.goto("/indicadores");
    await expect(
      page.getByRole("heading", { name: "Indicadores de turismo" }),
    ).toBeVisible();

    await page.goto("/inventario");
    await expect(
      page.getByRole("heading", {
        name: "PIT — Plano de Inventário Turístico",
      }),
    ).toBeVisible();

    await page.goto("/coleta");
    await expect(
      page.getByRole("heading", {
        name: "Informe os dados do seu estabelecimento",
      }),
    ).toBeVisible();

    await page.goto("/cadastur");
    await expect(
      page.getByRole("heading", { name: "Cadastur & FNRH Digital" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Acessar Cadastur/ }),
    ).toHaveAttribute("href", "https://cadastur.turismo.gov.br");
  });

  test("aplica filtros de Indicadores e PIT sobre dados reais", async ({
    page,
  }) => {
    await page.goto("/indicadores");
    await expect(
      page.getByRole("heading", { name: "Indicadores de turismo" }),
    ).toBeVisible();
    const sectorFilter = page.getByRole("combobox", {
      name: "Setor",
      exact: true,
    });
    await sectorFilter.selectOption({ label: "E2E Turismo" });
    // O valor do <select> é o id do setor; o nome aparece na opção escolhida.
    await expect(sectorFilter.locator("option:checked")).toHaveText(
      "E2E Turismo",
    );
    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await expect(sectorFilter).toHaveValue("");

    await page.goto("/inventario");
    await expect(
      page.getByRole("heading", { name: "E2E Museu Municipal" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "E2E Item PIT Inativo" }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "Cultura", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "E2E Museu Municipal" }),
    ).toBeVisible();
  });

  test("exibe estado vazio ao filtrar uma categoria PIT sem itens", async ({
    page,
  }) => {
    await page.route("**/itens-pit**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          itens: [
            {
              id: "e2e-pit-estado-vazio",
              nome: "E2E Item Ativo",
              categoria: "Cultura",
              descricao: "Item usado para validar o filtro vazio.",
              imagemUrl: null,
              localizacao: "Centro",
              atualizadoEm: "2026-01-15T12:00:00.000Z",
            },
          ],
          paginacao: { pagina: 1, limite: 100, total: 1, totalPaginas: 1 },
        }),
      });
    });
    await page.goto("/inventario");
    await page
      .getByRole("button", { name: "Arte / Cultura", exact: true })
      .click();
    await expect(
      page.getByText("Nenhum item cadastrado nesta categoria.", { exact: true }),
    ).toBeVisible();
  });

  test("abre o menu mobile e redireciona rotas desconhecidas", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    const mobileNavigation = page.getByRole("navigation", {
      name: "Navegação principal (mobile)",
    });
    await expect(mobileNavigation).toBeVisible();
    await mobileNavigation.getByRole("link", { name: "Coleta" }).click();
    await expect(page).toHaveURL(/\/coleta$/);

    await page.goto("/rota-que-nao-existe");
    await expect(page).toHaveURL(/\/$/);
  });
});
