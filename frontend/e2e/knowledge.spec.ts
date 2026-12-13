import { expect, test } from "./fixtures";

test("synthetic corpus answers a question with visible source evidence", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Explorar demonstração/ }).click();
  await page
    .getByRole("button", { name: /Carregar acervo de demonstração/ })
    .click();
  await expect(
    page.getByText("Três documentos sintéticos adicionados.", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Sua pergunta", { exact: true })
    .fill("Qual é a antecedência mínima para solicitar férias?");
  await page.getByRole("button", { name: /Perguntar/ }).click();
  await expect(
    page.getByText("Resposta extrativa · demonstração", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("blockquote")).toContainText("30 dias");
  await expect(
    page.getByText("synthetic:aurora-v1", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a separate demo session starts with an empty isolated corpus", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Explorar demonstração/ }).click();
  await expect(
    page.getByRole("heading", { name: "Seu acervo começa com uma fonte." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Carregar acervo de demonstração/ }),
  ).toBeVisible();
});
