// Check 1 (docs/framing.md): any API request without sign-in returns 401.
// Only sign-up and sign-in are public ("Accounts and sign-in").
import type { Config } from "@netlify/functions";
import { describe, expect, it } from "vitest";
import { PUBLIC_PATHS } from "../../server/routes";
import { call, hasSupabase, type Handler } from "./helpers";

const modules = import.meta.glob<{ default: Handler; config: Config }>("../../netlify/functions/*.ts", {
  eager: true,
});

const FAKE_ID = "00000000-0000-4000-8000-000000000000";
const METHODS = ["GET", "POST", "PATCH", "PUT", "DELETE"];

const routes = Object.entries(modules).flatMap(([file, mod]) => {
  const paths = "path" in mod.config && mod.config.path ? [mod.config.path].flat() : [];
  return paths.map((path) => ({ file, path, handler: mod.default }));
});

describe("check 1: sign-in is required", () => {
  it("every API function declares an /api path", () => {
    expect(Object.keys(modules).length).toBeGreaterThan(0);
    for (const [file, mod] of Object.entries(modules)) {
      expect("path" in mod.config && mod.config.path, file).toBeTruthy();
    }
  });

  it("the only public paths are sign-up and sign-in", () => {
    const publicRoutes = routes.filter((r) => PUBLIC_PATHS.includes(r.path)).map((r) => r.path);
    expect(publicRoutes.sort()).toEqual(["/api/login", "/api/signup"]);
  });

  const privateRoutes = routes.filter((r) => !PUBLIC_PATHS.includes(r.path));

  for (const { path, handler } of privateRoutes) {
    const url = path.replace(":id", FAKE_ID);
    const params: Record<string, string> = path.includes(":id") ? { id: FAKE_ID } : {};
    for (const method of METHODS) {
      it(`${method} ${path} without sign-in → 401`, async () => {
        const res = await call(handler, method, url, { params, body: method === "GET" || method === "DELETE" ? undefined : {} });
        expect(res.status).toBe(401);
      });

      it.skipIf(!hasSupabase)(`${method} ${path} with a fake token → 401`, async () => {
        const res = await call(handler, method, url, {
          params,
          token: "not-a-real-token",
          body: method === "GET" || method === "DELETE" ? undefined : {},
        });
        expect(res.status).toBe(401);
      });
    }
  }
});
