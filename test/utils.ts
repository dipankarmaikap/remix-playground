import * as assert from "remix/assert";
import { routes } from "../app/routes.ts";
import type { createTestRouter } from "./router.ts";

/** Origin sent on every request because csrf({ allowMissingOrigin: false }). */
const origin = "http://localhost";

export type TestRouter = Awaited<ReturnType<typeof createTestRouter>>;

export function request(path: string, init: RequestInit = {}): Request {
  let headers = new Headers(init.headers);
  if (!headers.has("Origin")) headers.set("Origin", origin);
  return new Request(new URL(path, origin), { ...init, headers });
}

export function get(
  router: TestRouter,
  path: string,
  cookie = "",
): Promise<Response> {
  return router.fetch(
    request(path, cookie ? { headers: { Cookie: cookie } } : {}),
  );
}

export function post(
  router: TestRouter,
  path: string,
  body: Record<string, string>,
  cookie = "",
): Promise<Response> {
  return router.fetch(
    request(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: new URLSearchParams(body),
    }),
  );
}

export function assertInvalidField(
  html: string,
  name: string,
  message: string,
): void {
  let id = html.match(new RegExp(`id="([^"]+)" name="${name}"`))?.[1];
  assert.ok(id, `expected a ${name} input`);
  assert.match(html, new RegExp(`<label for="${id}"`));
  assert.match(html, new RegExp(`id="${id}"[^>]*aria-invalid="true"`));
  let escaped = message.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.match(html, new RegExp(`id="${id}-error"[^>]*>${escaped}<`));
}

export function hasSessionCookie(response: Response): boolean {
  return response.headers
    .getSetCookie()
    .some((header) => header.startsWith("__session="));
}

/**
 * Return the `__session` name=value pair from a response, failing loudly when a
 * session was expected but no cookie was set (testing guide, "Isolate stateful
 * app tests").
 */
export function readCookie(response: Response): string {
  let setCookie = response.headers
    .getSetCookie()
    .find((header) => header.startsWith("__session="));

  assert.ok(setCookie, "Expected a __session cookie in the response");
  return setCookie.split(";", 1)[0];
}

export async function loadForm(
  router: TestRouter,
  path: string,
  cookie = "",
): Promise<{ token: string; cookie: string }> {
  let response = await get(router, path, cookie);
  let html = await response.text();
  let token = html.match(/name="_csrf" value="([^"]+)"/)?.[1];

  assert.ok(token, `No CSRF token rendered at ${path}`);
  // A request that already carries a session with a token need not set a new
  // cookie; keep the incoming one in that case.
  return {
    token,
    cookie: hasSessionCookie(response) ? readCookie(response) : cookie,
  };
}

export async function signIn(
  router: TestRouter,
  email: string,
  password: string,
): Promise<string> {
  let form = await loadForm(router, routes.login.index.href());
  let response = await post(
    router,
    routes.login.action.href(),
    { _csrf: form.token, email, password },
    form.cookie,
  );
  assert.equal(response.status, 303);
  return readCookie(response);
}

export async function registerAccount(
  router: TestRouter,
  input: { name: string; email: string; password: string },
): Promise<string> {
  let form = await loadForm(router, routes.register.index.href());
  let response = await post(
    router,
    routes.register.action.href(),
    { _csrf: form.token, ...input },
    form.cookie,
  );
  assert.equal(response.status, 303);
  return readCookie(response);
}
