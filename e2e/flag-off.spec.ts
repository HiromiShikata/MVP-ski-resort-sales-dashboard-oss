import { expect, test } from "@playwright/test";
import { APP_BASE_PATH } from "../src/shared/app-path.ts";

test("with the prototype flag off, the app path answers 404 and the login screen is not served", async ({ request }) => {
  const appRoot = await request.get(`${APP_BASE_PATH}/`);
  expect(appRoot.status()).toBe(404);
  const appLogin = await request.get(`${APP_BASE_PATH}/login`);
  expect(appLogin.status()).toBe(404);
});
