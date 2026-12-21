import { test, expect } from "@playwright/test";
import { authStateExists } from "./config.js";
import {
    addDays,
    createEventFromUI,
    deleteEventByAPI,
    nextWeekday,
} from "./support/event.js";

test.skip(
    !authStateExists,
    "Ejecuta npm run test:e2e:auth para crear una sesión de pruebas."
);

test("crea agenda por tópico y día y muestra el detalle de horarios", async ({ page }) => {
    const startDate = nextWeekday();
    const eventEndDate = addDays(startDate, 2);
    const eventName = `E2E agenda ${Date.now()}`;
    let eventId;

    try {
        eventId = await createEventFromUI(
            page,
            eventName,
            startDate,
            eventEndDate
        );

        const scheduleResponsePromise = page.waitForResponse(
            (response) =>
                new URL(response.url()).pathname.endsWith(
                    `/event/${eventId}/schedule`
                ) && response.request().method() === "GET"
        );
        await page.getByRole("link", { name: eventName }).click();
        const scheduleResponse = await scheduleResponsePromise;
        expect(scheduleResponse.status()).toBe(200);

        const scheduleResult = await scheduleResponse.json();
        expect(scheduleResult.success).toBe(true);
        expect(Array.isArray(scheduleResult.data)).toBe(true);
        expect(scheduleResult.data.length).toBeGreaterThan(0);

        const dates = [startDate, addDays(startDate, 1), eventEndDate];
        for (const date of dates) {
            const daySlots = scheduleResult.data.filter(
                (slot) => slot.schedule_date === date
            );
            expect(daySlots.length, `Debe haber tópicos programados para ${date}`).toBeGreaterThan(0);
            expect(daySlots[0].schedule_hour_short).toBe("08:00");
            expect(daySlots.every((slot) => slot.application_id === null)).toBe(true);

            for (let index = 1; index < daySlots.length; index += 1) {
                const previousMinutes = daySlots[index - 1].schedule_hour_short
                    .split(":")
                    .map(Number)
                    .reduce((hours, minutes) => hours * 60 + minutes);
                const currentMinutes = daySlots[index].schedule_hour_short
                    .split(":")
                    .map(Number)
                    .reduce((hours, minutes) => hours * 60 + minutes);
                expect(currentMinutes - previousMinutes).toBe(30);
            }
        }

        const tableRows = page.locator("tbody tr");
        const startDayCount = scheduleResult.data.filter(
            (slot) => slot.schedule_date === startDate
        ).length;
        await expect(tableRows).toHaveCount(startDayCount);

        await page.getByLabel("Fecha de la agenda").fill(eventEndDate);
        const endDayCount = scheduleResult.data.filter(
            (slot) => slot.schedule_date === eventEndDate
        ).length;
        await expect(tableRows).toHaveCount(endDayCount);
        await expect(tableRows.first()).toContainText(eventEndDate);
    } finally {
        if (eventId) {
            await deleteEventByAPI(page, eventId);
        }
    }
});
