import { expect, test, type Page } from "@playwright/test";

const MODULE_PATHS = [
  "/",
  "/progress",
  "/college",
  "/college/evidence",
  "/photos",
  "/diary",
  "/projects",
] as const;

/** Total entries from the chart caption, or 0 while the empty state is showing. */
async function readEntryCount(page: Page): Promise<number> {
  const caption = page.getByText(/^[\d,]+ entr(y|ies),/).first();
  const empty = page.getByText("Start your work log");
  await expect(caption.or(empty)).toBeVisible();
  if (await empty.isVisible()) return 0;
  const match = /^([\d,]+) entr/.exec((await caption.textContent()) ?? "");
  return Number((match?.[1] ?? "0").replaceAll(",", ""));
}

test("every module renders without horizontal scroll", async ({ page }) => {
  for (const path of MODULE_PATHS) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} scrolls horizontally`).toBeLessThanOrEqual(0);
  }
});

test("adding a progress entry updates the chart", async ({ page }, testInfo) => {
  // Writes data, so it runs once rather than at every width and scheme.
  test.skip(testInfo.project.name !== "1280-dark", "Write path covered by the 1280-dark project.");

  await page.goto("/progress");
  const before = await readEntryCount(page);
  const title = `Smoke check ${Date.now()}`;

  await page.getByRole("button", { name: "Add entry" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill(title);
  await dialog.getByLabel("Skills").fill("smoke-testing");
  await dialog.getByRole("button", { name: "Add entry" }).click();
  await expect(dialog).toBeHidden();

  await expect.poll(() => readEntryCount(page)).toBe(before + 1);
  await expect(page.getByText(title)).toBeVisible();

  // Leave the data as it was so the check can run again.
  await page.getByText(title).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete entry" }).click();
  await expect.poll(() => readEntryCount(page)).toBe(before);
});

test("importing a OneFile CSV creates evidence entries", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "1280-dark", "Write path covered by the 1280-dark project.");

  const ref = `SMOKE-${Date.now()}`;
  const csv = [
    "Evidence Ref,Evidence Title,Activity Date,Mapped KSBs,Off The Job Hours",
    `${ref},Smoke import ${ref},12/03/2026,"K1, S2",1.5`,
  ].join("\n");

  await page.goto("/college/evidence");
  await page.getByRole("button", { name: "Import" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("OneFile export")
    .setInputFiles({ name: "onefile.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(dialog.getByText(`Smoke import ${ref}`)).toBeVisible();
  await dialog.getByRole("button", { name: "Import 1 entry" }).click();
  await expect(dialog.getByText("1 entry added, 0 entries updated.")).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();

  await page.getByRole("link", { name: new RegExp(`Smoke import ${ref}`) }).click();
  await expect(page.getByText(`Ref ${ref}`)).toBeVisible();
  await expect(page.getByText("1 h 30 min off the job", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Delete evidence" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete evidence" }).click();
  await expect(page).toHaveURL(/\/college\/evidence$/);
});
