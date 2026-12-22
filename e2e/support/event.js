import { expect } from "@playwright/test";
import { apiBaseURL } from "../config.js";

const datePartsInBogota = (date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Bogota",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
};

export const addDays = (dateString, days) => {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day + days))
        .toISOString()
        .slice(0, 10);
};

export const nextWeekday = () => {
    let dateString = addDays(datePartsInBogota(new Date()), 1);

    while ([0, 6].includes(new Date(`${dateString}T12:00:00Z`).getUTCDay())) {
        dateString = addDays(dateString, 1);
    }

    return dateString;
};

export const createEventFromUI = async (page, name, startDate, endDate) => {
    await page.goto("/event");
    await page.getByRole("button", { name: "Nuevo Evento" }).click();
    const form = page.locator("#event-form-modal");
    await form.locator("input").first().fill(name);
    await form.locator("#event-date").fill(startDate);
    await form.locator("#event-time").fill("08:00");
    await form.locator('input[type="date"]').nth(1).fill(endDate);

    const responsePromise = page.waitForResponse(
        (response) =>
            /\/event\/create\/?$/.test(new URL(response.url()).pathname) &&
            response.request().method() === "POST"
    );

    await page.getByRole("button", { name: "Crear Evento" }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.success).toBe(true);

    const eventId = body.data.event_id;
    await page.getByRole("button", { name: "Aceptar" }).click();
    await expect(page.getByRole("link", { name })).toBeVisible();
    return eventId;
};

export const deleteEventByAPI = async (page, eventId) => {
    const auth = await page.evaluate(() => ({
        token: localStorage.getItem("token"),
        profile: localStorage.getItem("profile"),
    }));

    if (!auth.token || !auth.profile) {
        throw new Error("No se encontró la sesión de pruebas para limpiar el evento.");
    }

    const response = await page.request.delete(
        `${apiBaseURL}event/${eventId}/delete`,
        {
            headers: {
                Authorization: `Bearer ${auth.token}`,
                profile: auth.profile,
            },
        }
    );

    expect(response.status()).toBe(200);
};
