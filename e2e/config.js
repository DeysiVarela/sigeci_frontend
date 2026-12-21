import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

const envFilePath = resolve(".env.e2e");

if (existsSync(envFilePath)) {
    const envContent = readFileSync(envFilePath, "utf8");
    for (const line of envContent.split(/\r?\n/)) {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
        if (match && !Object.hasOwn(process.env, match[1])) {
            process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
        }
    }
}

export const baseURL =
    process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:5173";
export const apiBaseURL = (
    process.env.E2E_API_URL || "http://127.0.0.1:8000/api/v1"
).replace(/\/?$/, "/");
export const authStatePath = resolve("playwright/.auth/admin.json");
export const authStateExists = existsSync(authStatePath);
