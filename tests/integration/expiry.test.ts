// docs/framing.md → "Expired items", through the real API as test user A.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pantry from "../../netlify/functions/pantry";
import { todayInIsrael } from "../../shared/pantry";
import { call, hasSupabase, signIn, tag } from "./helpers";

function shift(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

describe.skipIf(!hasSupabase)("expired items", () => {
  let token: string;
  const created: string[] = [];
  const today = todayInIsrael();

  beforeAll(async () => {
    token = (await signIn("A")).token;
  });

  afterAll(async () => {
    for (const id of created) await call(pantry, "DELETE", `/api/pantry/${id}`, { token, params: { id } });
  });

  async function add(name: string, expiresOn: string | null) {
    const res = await call(pantry, "POST", "/api/pantry", { token, body: { name, quantity: 1, unit: "pcs", expiresOn } });
    if (res.body?.item?.id && !created.includes(res.body.item.id)) created.push(res.body.item.id);
    return res;
  }

  it("refuses an item that expired yesterday, and saves nothing", async () => {
    const name = tag();
    const res = await add(name, shift(today, -1));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already passed/);
    const list = await call(pantry, "GET", "/api/pantry", { token });
    expect(list.body.items.map((i: { name: string }) => i.name.toLowerCase())).not.toContain(name.toLowerCase());
  });

  it("accepts an item that expires today, tomorrow, or has no date", async () => {
    expect((await add(tag(), today)).status).toBe(201);
    expect((await add(tag(), shift(today, 1))).status).toBe(201);
    expect((await add(tag(), null)).status).toBe(201);
  });

  it("refuses changing an item's expiry date to the past, and keeps the old date", async () => {
    const res = await add(tag(), shift(today, 5));
    const id = res.body.item.id as string;
    const edit = await call(pantry, "PATCH", `/api/pantry/${id}`, { token, params: { id }, body: { expiresOn: shift(today, -2) } });
    expect(edit.status).toBe(400);
    const list = await call(pantry, "GET", "/api/pantry", { token });
    expect(list.body.items.find((i: { id: string }) => i.id === id).expiresOn).toBe(shift(today, 5));
  });

  it("still lets you edit the amount without touching the date", async () => {
    const res = await add(tag(), shift(today, 3));
    const id = res.body.item.id as string;
    const edit = await call(pantry, "PATCH", `/api/pantry/${id}`, { token, params: { id }, body: { quantity: 4 } });
    expect(edit.status).toBe(200);
    expect(edit.body.item.quantity).toBe(4);
  });
});
