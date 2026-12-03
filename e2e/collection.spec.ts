import { expect, test } from "@playwright/test";

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

test.describe("coleta autônoma", () => {
  test("exibe validações ao enviar o formulário vazio", async ({ page }) => {
    await page.goto("/coleta");
    await page.getByRole("button", { name: "Enviar" }).click();

    await expect(
      page.getByText(
        "Informe o nome do estabelecimento (mínimo 3 caracteres).",
      ),
    ).toBeVisible();
    await expect(
      page.getByText("Informe um CNPJ ou Cadastur válido."),
    ).toBeVisible();
    await expect(
      page.getByText("Selecione o período de referência."),
    ).toBeVisible();
    await expect(
      page.getByText("Informe o número de leitos ocupados (valor ≥ 0)."),
    ).toBeVisible();
  });

  test("valida CNPJ inválido e período futuro", async ({ page }) => {
    await page.goto("/coleta");
    await page.getByLabel("Nome do Estabelecimento").fill("E2E Pousada Teste");
    await page.getByLabel("CNPJ / Cadastur").fill("12345678901234");
    await page.getByLabel("Período de Referência").fill("2099-12");
    await page.getByLabel("Nº de Leitos Ocupados").fill("10");
    await page.getByRole("button", { name: "Enviar" }).click();

    await expect(
      page.getByText("Informe um CNPJ ou Cadastur válido."),
    ).toBeVisible();
    await expect(
      page.getByText("O período de referência não pode ser futuro."),
    ).toBeVisible();
  });

  test("envia uma coleta válida para validação da SMCELT", async ({ page }) => {
    await page.goto("/coleta");
    await page.getByLabel("Nome do Estabelecimento").fill("E2E Pousada Teste");
    await page.getByLabel("CNPJ / Cadastur").fill(`E2E${Date.now()}`);
    await page.getByLabel("Período de Referência").fill(currentMonth());
    await page.getByLabel("Nº de Leitos Ocupados").fill("24");
    await page
      .getByLabel("Principal Origem dos Visitantes")
      .selectOption("local");
    await page.getByRole("button", { name: "Enviar" }).click();

    await expect(page.getByRole("status")).toContainText(
      "Coleta enviada para validacao",
    );
    await expect(page.getByLabel("Nome do Estabelecimento")).toHaveValue("");
  });
});
