import { expect, test, type Page } from "@playwright/test";

const superAdmin = {
  email:
    process.env.E2E_SUPER_ADMIN_EMAIL ?? "e2e-super-admin@observasrs.local",
  senha: process.env.E2E_SUPER_ADMIN_SEED_SENHA ?? "senha-e2e-super-admin",
};

const admin = {
  email: process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@observasrs.local",
  senha: process.env.E2E_ADMIN_SEED_SENHA ?? "senha-e2e-admin",
};

async function login(page: Page, credentials: typeof admin) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(credentials.email);
  await page.getByLabel("Senha").fill(credentials.senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("autenticação e autorização", () => {
  test("usuário anônimo é redirecionado ao tentar acessar o painel", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Área restrita SMCELT" }),
    ).toBeVisible();
  });

  test("rejeita credenciais inválidas sem criar sessão", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill(superAdmin.email);
    await page.getByLabel("Senha").fill("senha-incorreta");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page.getByRole("status")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("bloqueia contas pendentes e rejeitadas", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill("e2e-pendente@observasrs.local");
    await page.getByLabel("Senha").fill("senha-e2e-admin");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("status")).toContainText("aguarda aprovacao");

    await page.getByLabel("E-mail").fill("e2e-rejeitada@observasrs.local");
    await page.getByLabel("Senha").fill("senha-e2e-admin");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("status")).toContainText("foi rejeitada");
  });

  test("ADMIN acessa o painel, mas não a área de solicitações", async ({
    page,
  }) => {
    await login(page, admin);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(
      page.getByRole("heading", { name: "Painel administrativo" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Solicitações de acesso" }),
    ).toHaveCount(0);

    await page.goto("/admin/solicitacoes");
    await expect(page).toHaveURL(/\/$/);
  });

  test("SUPER_ADMIN acessa solicitações e consegue encerrar a sessão", async ({
    page,
  }) => {
    await login(page, superAdmin);
    await expect(page).toHaveURL(/\/admin$/);
    await page.getByRole("link", { name: "Solicitações de acesso" }).click();

    await expect(page).toHaveURL(/\/admin\/solicitacoes$/);
    await expect(
      page.getByRole("heading", { name: "Solicitações de acesso" }),
    ).toBeVisible();

    // Desde a #40 o "Sair" fica no menu da conta, no cabeçalho do site.
    await page.getByRole("link", { name: "Voltar ao site" }).click();
    await page.getByRole("button", { name: /^Conta de / }).click();
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(
      page.getByRole("link", { name: "Login SMCELT" }),
    ).toBeVisible();

    // Sem sessão, o painel volta a mandar para o login.
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("mantém a sessão ao recarregar o painel", async ({ page }) => {
    await login(page, superAdmin);
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Painel administrativo" }),
    ).toBeVisible();
  });

  test("SUPER_ADMIN aprova uma solicitação de acesso criada pela API", async ({
    page,
    request,
  }) => {
    const email = `e2e-novo-${Date.now()}@observasrs.local`;
    const registration = await request.post(
      "http://localhost:3333/auth/registro",
      {
        data: { nome: "E2E Nova Solicitação", email, senha: "senha-e2e-nova" },
      },
    );
    expect(registration.ok()).toBeTruthy();

    await login(page, superAdmin);
    await page.goto("/admin/solicitacoes");
    const row = page.locator("tr").filter({ hasText: email });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Aprovar" }).click();
    await page
      .getByRole("alertdialog", { name: "Aprovar solicitação" })
      .getByRole("button", { name: "Aprovar", exact: true })
      .click();
    await expect(row).toHaveCount(0);
  });

  test("SUPER_ADMIN rejeita uma solicitação de acesso criada pela API", async ({
    page,
    request,
  }) => {
    const email = `e2e-rejeitar-${Date.now()}@observasrs.local`;
    const registration = await request.post(
      "http://localhost:3333/auth/registro",
      {
        data: {
          nome: "E2E Solicitação Rejeitada",
          email,
          senha: "senha-e2e-nova",
        },
      },
    );
    expect(registration.ok()).toBeTruthy();

    await login(page, superAdmin);
    await page.goto("/admin/solicitacoes");
    const row = page.locator("tr").filter({ hasText: email });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Rejeitar" }).click();
    await page
      .getByRole("alertdialog", { name: "Rejeitar solicitação" })
      .getByRole("button", { name: "Rejeitar", exact: true })
      .click();
    await expect(row).toHaveCount(0);
  });
});
