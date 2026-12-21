import { existsSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { authStateExists } from "./config.js";
import {
    createEventFromUI,
    deleteEventByAPI,
    nextWeekday,
} from "./support/event.js";

test.skip(
    !authStateExists || !existsSync("playwright/.auth/admin.json"),
    "Ejecuta npm run test:e2e:auth para crear una sesión de pruebas."
);

test("crea, actualiza y elimina un evento desde la interfaz", async ({ page }) => {
    const suffix = `${Date.now()}`;
    const originalName = `E2E evento ${suffix}`;
    const updatedName = `E2E evento editado ${suffix}`;
    const startDate = nextWeekday();
    let eventId;
    let eventDeleted = false;

    try {
        eventId = await createEventFromUI(
            page,
            originalName,
            startDate,
            startDate
        );

        const eventRow = page
            .locator("tr")
            .filter({ has: page.getByRole("link", { name: originalName }) });
        await eventRow.getByRole("button", { name: "Editar evento" }).click();
        await page.locator('input[name="event_name"]').fill(updatedName);

        const updateResponsePromise = page.waitForResponse(
            (response) =>
                new URL(response.url()).pathname.endsWith(
                    `/event/${eventId}/update`
                ) && response.request().method() === "PUT"
        );
        await page.getByRole("button", { name: "Guardar Cambios" }).click();
        const updateResponse = await updateResponsePromise;
        expect(updateResponse.status()).toBe(200);
        await page.getByRole("button", { name: "Aceptar" }).click();
        await expect(page.getByRole("link", { name: updatedName })).toBeVisible();

        const updatedRow = page
            .locator("tr")
            .filter({ has: page.getByRole("link", { name: updatedName }) });
        await updatedRow.getByRole("button", { name: "Eliminar evento" }).click();
        const deleteResponsePromise = page.waitForResponse(
            (response) =>
                new URL(response.url()).pathname.endsWith(
                    `/event/${eventId}/delete`
                ) && response.request().method() === "DELETE"
        );
        await page.getByRole("button", { name: "Sí, eliminar" }).click();
        const deleteResponse = await deleteResponsePromise;
        expect(deleteResponse.status()).toBe(200);
        eventDeleted = true;
        await page.getByRole("button", { name: "Aceptar" }).click();
        await expect(page.getByRole("link", { name: updatedName })).toHaveCount(0);
    } finally {
        if (eventId && !eventDeleted) {
            await deleteEventByAPI(page, eventId);
        }
    }
});
