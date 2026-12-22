import { test, expect } from "@playwright/test";

test("la ruta protegida dirige a una sesión no autenticada al login", async ({ page }) => {
    await page.goto("/event");
    await page
        .getByText("La sesión ha expirado. Inicia sesión nuevamente.")
        .waitFor({ state: "visible", timeout: 15_000 });
    await page.getByRole("button", { name: "OK", exact: true }).click();
    await expect(page).toHaveURL(/\/login\/?$/);
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
});

test("el login valida correo inválido y campos requeridos", async ({ page }) => {
    await page.goto("/login");

    await page.locator('input[type="email"]').fill("no-es-un-correo");
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await expect(
        page.getByText("Este campo debe ser un correo electrónico válido")
    ).toBeVisible();

    await page.locator('input[type="email"]').fill("");
    await page.locator('input[type="password"]').fill("");
    await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
    await expect(page.getByText("Este campo es obligatorio").first()).toBeVisible();
    await expect(page.getByText("Este campo es obligatorio")).toHaveCount(2);
});
