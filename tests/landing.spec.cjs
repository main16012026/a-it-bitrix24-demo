const { test, expect } = require("@playwright/test");

test("desktop: load, language switch, theme persistence, segments and eligibility", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  await expect(page).toHaveTitle(/A-IT.*Битрикс24/);
  await expect(page.locator(".mockDashboard")).toBeVisible();
  await expect(page.locator(".trustStrip")).toContainText("Золотой партнёр Битрикс24");

  await page.locator('[data-lang="uz"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "uz");
  await expect(page.locator("#heroTitle")).toContainText("Bitrix24");
  await expect(page.locator(".trustStrip")).toContainText("Bitrix24 Oltin hamkori");
  await page.locator('[data-lang="ru"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("#heroTitle")).toContainText("Битрикс24");

  const themeBefore = await page.locator("html").getAttribute("data-theme");
  await page.locator("#themeToggle").click();
  const themeAfter = await page.locator("html").getAttribute("data-theme");
  expect(themeAfter).not.toBe(themeBefore);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", themeAfter);

  await page.locator('[data-segment="upgrade"]').click();
  await expect(page.locator('[data-segment="upgrade"]')).toHaveClass(/active/);

  await page.locator("#check").scrollIntoViewIfNeeded();
  await page.locator("#history").selectOption("new");
  await page.locator("#currentPlan").selectOption("basic");
  await page.locator("#targetPlan").selectOption("standard");
  await page.locator('#eligibilityForm button[type="submit"]').click();
  await expect(page.locator("#checkResult")).toBeVisible();
  await expect(page.locator("#checkResult")).toContainText("Предварительно");

  expect(errors, "page should not produce uncaught JS errors").toEqual([]);
});

test("desktop: all primary navigation anchors and package/license cards work", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  for (const id of ["license", "packages", "check", "tanis", "request"]) {
    const link = page.locator('a[href="#' + id + '"]').first();
    if (await link.count()) {
      await link.click();
      await expect(page).toHaveURL(new RegExp("#" + id + "$"));
      await page.locator("#" + id).scrollIntoViewIfNeeded();
      await expect(page.locator("#" + id)).toBeVisible();
    }
  }
  await page.locator("#license").scrollIntoViewIfNeeded();
  await expect(page.locator("#licenseGrid .licenseCard")).toHaveCount(4);
  await page.locator("#packages").scrollIntoViewIfNeeded();
  await expect(page.locator(".matrixScroll")).toBeVisible();
  await expect(page.locator(".matrixMobile")).toBeHidden();
  await expect(page.locator(".serviceMatrix")).toContainText("Enterprise");
});

test("mobile: menu, language, no overflow, and all mobile package tabs", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#mobileMenuToggle")).toBeVisible();

  await page.locator("#mobileMenuToggle").click();
  await expect(page.locator("#mainNav")).toHaveClass(/mobileOpen/);
  await page.locator('#mainNav a[href="#packages"]').click();
  await expect(page.locator("#mainNav")).not.toHaveClass(/mobileOpen/);
  await expect(page.locator("#packages")).toBeVisible();

  await expect(page.locator(".matrixMobile")).toBeVisible();
  await expect(page.locator(".matrixScroll")).toBeHidden();
  const expected = [
    ["basic", "Basic"],
    ["standard", "Standard"],
    ["pro", "Pro"],
    ["full", "Enterprise"]
  ];
  for (const [id, label] of expected) {
    await page.locator('[data-mobile-package="' + id + '"]').click();
    await expect(page.locator("#matrixMobilePanel .matrixMobileSelectedName")).toHaveText(label);
    await expect(page.locator("#matrixMobilePanel [data-pick-package]")).toBeVisible();
  }

  await page.locator('[data-lang="uz"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "uz");
  await expect(page.locator("#matrixMobileIntro")).toContainText("ISHLAR TARKIBI");
  await page.locator('[data-lang="ru"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");

  const metrics = await page.evaluate(() => ({
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth
  }));
  expect(metrics.scrollWidth, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.width);
  expect(errors, "mobile page should not produce uncaught JS errors").toEqual([]);
});

test("lead form enforces required name, phone and consent without sending an enquiry", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const form = page.locator("#leadForm");
  expect(await form.evaluate(el => el.checkValidity())).toBe(false);
  await expect(page.locator("#leadName")).toHaveAttribute("required", "");
  await expect(page.locator("#leadPhone")).toHaveAttribute("required", "");
  await expect(page.locator("#consent")).toHaveAttribute("required", "");
  await page.locator("#leadName").fill("Test");
  await expect(form).not.toBeVisible(); // lead form is below the fold; visibility is not required for native validity
  const status = await form.evaluate(el => el.checkValidity());
  expect(status).toBe(false);
});
