import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import process from "node:process";
import { authStatePath, baseURL } from "./e2e/config.js";

const authenticatedState = existsSync(authStatePath) ? authStatePath : undefined;

export default defineConfig({
    testDir: "./e2e",
    testMatch: "**/*.spec.js",
    fullyParallel: false,
    timeout: 60_000,
    expect: {
        timeout: 10_000,
    },
    reporter: [
        ["list"],
        ["html", { outputFolder: "playwright-report", open: "never" }],
    ],
    use: {
        baseURL,
        browserName: "chromium",
        headless: true,
        screenshot: "only-on-failure",
        trace: "off",
        video: "retain-on-failure",
    },
    projects: [
        {
            name: "public",
            testMatch: "**/public.spec.js",
        },
        {
            name: "authenticated",
            testMatch: ["**/events.spec.js", "**/event-schedule.spec.js"],
            use: {
                storageState: authenticatedState,
            },
        },
    ],
    webServer: {
        command: "npm run dev -- --host 127.0.0.1",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});
