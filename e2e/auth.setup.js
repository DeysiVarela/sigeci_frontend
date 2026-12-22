import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import process from "node:process";
import { chromium } from "@playwright/test";
import {
    authStatePath,
    baseURL,
} from "./config.js";

const email = process.env.E2E_USER_EMAIL;
const password = process.env.E2E_USER_PASSWORD;

if (!email || !password) {
    throw new Error(
        "Configura E2E_USER_EMAIL y E2E_USER_PASSWORD en .env.e2e antes de iniciar la sesión de pruebas."
    );
}

const browser = await chromium.launch({
    headless: false,
    slowMo: 100,
    args: ["--start-maximized"],
});
const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
});
const page = await context.newPage();

try {
    await page.goto(`${baseURL}/login`);
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);

    console.log(
        "Completa el reCAPTCHA y envía el formulario. Si SIGECI solicita perfil, selecciona el perfil de pruebas."
    );

    await page.waitForURL(
        (url) => !url.pathname.endsWith("/login"),
        { timeout: 300_000 }
    );
    await page.waitForFunction(
        () =>
            localStorage.getItem("token") &&
            localStorage.getItem("profile")
    );

    await mkdir(dirname(authStatePath), { recursive: true });
    await context.storageState({ path: authStatePath });
    console.log("Sesión de pruebas guardada localmente (archivo ignorado por Git).");
} finally {
    await browser.close();
}
