import { expect, type APIRequestContext } from "@playwright/test";
import { ORIGIN, TEST_ADMIN_USERNAME, TEST_ADMIN_PASSWORD } from "./environment";
export async function adminCredentials() {
  return { username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD };
}
export async function loginAsAdmin(request: APIRequestContext) {
  const response = await request.post("/api/admin/login", {
    headers: ORIGIN,
    data: await adminCredentials(),
  });
  expect(response.status(), "Administrator login should succeed").toBe(200);
}
