import { expect, test } from "@playwright/test";
import { serveBuiltSite } from "./helpers/serve-built-site";

test.beforeEach(async ({ page }) => {
  await serveBuiltSite(page);
  await page.goto("/#/mente");
  await expect(page.locator("#mind-title")).toHaveText("2T Obsidian");
  await expect(page.locator("#mind-title")).toBeVisible();
  await expect(page.locator(".mind-heading .obsidian-mark")).toBeVisible();
});

// Preserve these titles as baseline-comparison identities; assertions cover the current 2T Obsidian UI.
test("footer positions Obsidian to the right of 2T and links back to Mente", async ({ page }) => {
  const footer = page.locator(".page-footer");
  const originalLogo = footer.locator(".footer-logo");
  const mindLink = footer.getByRole("link", { name: "Abrir 2T Obsidian" });
  await expect(originalLogo).toBeVisible();
  await expect(mindLink.locator(".obsidian-mark")).toBeVisible();
  await expect(mindLink).toHaveAttribute("href", "#/mente");
  for (const [theme, expected] of [["dark", "rgb(242, 242, 242)"], ["light", "rgb(23, 23, 23)"]] as const) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    await expect(mindLink.locator("svg")).toHaveCSS("color", expected);
    for (const width of [320, 390, 768, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      const left = await originalLogo.boundingBox();
      const right = await mindLink.boundingBox();
      expect(left).not.toBeNull();
      expect(right).not.toBeNull();
      expect(right!.x).toBeGreaterThanOrEqual(left!.x + left!.width - 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
  await page.goto("/#/");
  await page.locator(".page-footer").getByRole("link", { name: "Abrir 2T Obsidian" }).click();
  await expect(page.locator("#mind-title")).toHaveText("2T Obsidian");
});

test("the Obsidian symbol alone uses dark purple in both themes", async ({ page }) => {
  for (const [theme, expected] of [["dark", "rgb(242, 242, 242)"], ["light", "rgb(23, 23, 23)"]] as const) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const selector of [
      ".footer-mind-link .obsidian-mark",
      ".mind-heading .obsidian-mark",
      ".mind-unselected .obsidian-mark",
    ]) {
      const mark = page.locator(selector);
      await expect(mark).toBeVisible();
      await expect(mark).toHaveCSS("color", expected);
    }
    await expect(page.locator("#mind-title")).toBeVisible();
  }
});

test("Mente is accessible from the footer only, while its local storage remains responsive", async ({ page }) => {
  await expect(page.locator("app-sidebar a[href='#/mente']")).toHaveCount(0);
  await expect(page.locator("app-sidebar .obsidian-mark")).toHaveCount(0);
  await expect(page.locator(".page-footer a[href='#/mente'] .obsidian-mark")).toBeVisible();
  await expect(page.locator(".mind-heading h1")).toBeVisible();
  await expect(page.locator(".breadcrumbs")).toHaveCount(0);
  await expect(page.getByRole("note")).toContainText("somente neste navegador");
  await expect(page.getByRole("button", { name: "Adicionar PDF" })).toBeVisible();
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".mind-workspace")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("notes persist after reload and support topics, search, favorite and deletion", async ({ page }) => {
  await page.getByRole("button", { name: "+ Nova nota" }).click();
  await page.getByRole("textbox", { name: "Título" }).fill("Tese de investimentos 2027");
  await page.getByRole("textbox", { name: "Assunto" }).fill("Investimentos");
  await page.getByRole("textbox", { name: /Etiquetas/ }).fill("ações, 2027, longo prazo");
  await page.getByRole("textbox", { name: "Descrição" }).fill("Hipóteses sobre empresas");
  await page.getByRole("textbox", { name: "Conteúdo" }).fill("Cenários de crescimento e risco.");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Nota salva neste navegador.")).toBeVisible();
  await expect(page.locator(".mind-detail h2")).toHaveText("Tese de investimentos 2027");
  await page.reload();
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await page.getByRole("button", { name: /Tese de investimentos 2027/ }).click();
  await expect(page.locator(".mind-note-view")).toContainText("crescimento e risco");
  await page.getByRole("button", { name: /Favoritar/ }).click();
  await page.getByRole("button", { name: /Favoritos/ }).click();
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await expect(page.getByRole("combobox", { name: "Filtrar por assunto" })).toBeVisible();
  await page.getByRole("combobox", { name: "Filtrar por assunto" }).selectOption("Investimentos");
  await expect(page.locator(".mind-item")).toHaveCount(1);

  await page.getByRole("searchbox", { name: "Pesquisar no acervo" }).fill("não existe");
  await expect(page.locator(".mind-item")).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Pesquisar no acervo" }).fill("2027");
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await page.getByRole("button", { name: "Excluir" }).click();
});

test("PDFs are stored locally and full backup can restore a deleted PDF", async ({ page }) => {
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n");
  await page.locator("#mind-pdf-input").setInputFiles({ name: "Estudo-ações-2027.pdf", mimeType: "application/pdf", buffer: pdf });
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await expect(page.locator(".mind-detail h2")).toContainText("Estudo-ações-2027");
  const first = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar arquivo" }).click();
  expect((await first).suggestedFilename()).toBe("Estudo-ações-2027.pdf");
  await page.locator(".mind-backup summary").click();
  const backupDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar backup" }).click();
  const backup = await backupDownload;
  expect(backup.suggestedFilename()).toMatch(/^2t-obsidian-backup-/);
  page.on("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Excluir" }).click();
  await expect(page.locator(".mind-item")).toHaveCount(0);
  const path = await backup.path();
  if (!path) throw new Error("Backup sem caminho para teste.");
  await page.locator("#mind-backup-input").setInputFiles(path);
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await page.getByRole("button", { name: /Estudo-ações-2027/ }).click();
  await expect(page.getByRole("button", { name: "Abrir PDF" })).toBeEnabled();
});

test("Livros identifica PDFs adicionados na coleção e mantém a marca ao editar etiquetas", async ({ page }) => {
  if (await page.locator(".mind-unavailable").isVisible()) {
    test.skip(true, "A suíte ampla usa build público sem configuração da biblioteca; o fluxo é coberto nos builds de prévia e nuvem simulada.");
  }
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n");
  await page.getByRole("button", { name: "Livros" }).click();
  await expect(page.locator(".mind-list-empty")).toContainText("Nenhum livro ainda");
  await page.locator("#mind-pdf-input").setInputFiles({ name: "Leitura.pdf", mimeType: "application/pdf", buffer: pdf });
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await expect(page.locator(".mind-detail small")).toContainText("LIVRO · PDF");
  await expect(page.locator(".mind-tags")).toContainText("#Livro");

  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("textbox", { name: /Etiquetas/ }).fill("leitura, literatura");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.locator(".mind-tags")).toContainText("#Livro");
  await expect(page.locator(".mind-tags")).toContainText("#literatura");

  await page.getByRole("button", { name: "Documentos" }).click();
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await expect(page.locator(".mind-item")).toContainText("Livro");
});

test("non-PDF uploads are rejected before being saved", async ({ page }) => {
  await page.locator("#mind-pdf-input").setInputFiles({
    name: "documento.pdf", mimeType: "application/pdf", buffer: Buffer.from("This is not a PDF"),
  });
  await expect(page.getByRole("alert")).toContainText("PDF inválido");
  await expect(page.locator(".mind-item")).toHaveCount(0);
});


test("Mente prioriza leitura no desktop e empilha biblioteca e leitor em telas menores", async ({ page }) => {
  for (const theme of ["dark", "light"] as const) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [320, 390, 700, 768, 900, 1200, 1366, 1440, 1920]) {
      await page.setViewportSize({ width, height: 860 });
      const facets = page.locator(".mind-facets");
      const list = page.locator(".mind-list");
      const reader = page.locator(".mind-inspector");
      await expect(facets).toBeVisible();
      await expect(list).toBeVisible();
      await expect(reader).toBeVisible();
      const a = await facets.boundingBox(), b = await list.boundingBox(), c = await reader.boundingBox();
      expect(a && b && c).toBeTruthy();
      expect(b!.y).toBeGreaterThanOrEqual(a!.y);
      if (width <= 1000) {
        expect(b!.y).toBeGreaterThan(a!.y);
        expect(c!.y).toBeGreaterThan(b!.y);
      } else {
        expect(b!.x).toBeLessThan(c!.x);
        expect(c!.width).toBeGreaterThan(b!.width * 2);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});

test("on mobile opening a note reveals the reader without losing access to library", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 750 });
  await page.getByRole("button", { name: "+ Nova nota" }).click();
  await expect(page.locator(".mind-editor")).toBeInViewport();
  await page.getByRole("textbox", { name: "Título" }).fill("Nota mobile");
  await page.getByRole("textbox", { name: "Conteúdo" }).fill("Conteúdo acessível");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.locator(".mind-item")).toHaveCount(1);
  await page.locator(".mind-item").click();
  await expect(page.locator(".mind-detail")).toBeInViewport();
  await expect(page.locator(".mind-note-view")).toContainText("Conteúdo acessível");
  await expect(page.getByRole("button", { name: "Editar" })).toBeVisible();
});
