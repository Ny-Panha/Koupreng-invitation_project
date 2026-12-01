export async function chooseStudioSection(page, tab, section) {
  await page.locator('.studio-guide-modes, [data-studio-tab], .studio-section-select select').filter({ visible: true }).first().waitFor();
  const tabButton = page.locator(`[data-studio-tab="${tab}"]`);
  const selector = page.locator('.studio-section-select select');
  if (!await tabButton.isVisible() && !await selector.isVisible()) {
    const advanced = page.locator('.studio-guide-modes button').nth(1);
    if (await advanced.isVisible()) await advanced.click();
  }
  if (await selector.isVisible()) await selector.selectOption(tab);
  else await tabButton.click();
  if (section) {
    const summary = page.locator('.pe-editor-scroll-body details > summary').filter({ hasText: section }).filter({ visible: true });
    if (await summary.locator('..').getAttribute('open') === null) await summary.click();
  }
}
