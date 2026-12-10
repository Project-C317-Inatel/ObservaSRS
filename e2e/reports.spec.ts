import { expect, test } from "@playwright/test";

test("lista relatório publicado e permite baixar o PDF", async ({ page }) => {
  await page.goto("/relatorios");
  await expect(
    page.getByRole("heading", { name: "Relatórios públicos" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "E2E Relatorio Publicado" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "E2E Relatorio Rascunho" }),
  ).toHaveCount(0);

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Baixar PDF" }).click();
  const downloadedFile = await download;
  expect(downloadedFile.suggestedFilename()).toBe(
    "relatorio-00000000-0000-4000-8000-000000000071.pdf",
  );
});
