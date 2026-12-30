// A payment saved together with its transfer screenshot: PA's Record payment (optional) and a
// housemate's "I paid" (required) — docs/features/settle-up.md, docs/features/receipts.md.
// Through the real Server Actions against a real Postgres (PGlite: docs/testing.md → Database
// tests), with the made-up August 2026. Logins, refreshes, pushes and Storage are faked.

import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { billingPeriods, payments, receipts } from "@/db/schema";
import { loadAugust, type LoadedAugust } from "@/lib/__fixtures__/load-august";
import type { Viewer } from "@/lib/permissions";
import { HOUSE_BUDGET } from "@/lib/settlement";
import { resetDb, testDatabase } from "./test-db";

const auth = vi.hoisted(() => ({ viewer: null as Viewer | null }));
// The receipts bucket: records each upload / remove; `onUpload` can fail it or act meanwhile.
const storage = vi.hoisted(() => ({
  uploads: [] as string[],
  removes: [] as string[][],
  onUpload: null as null | (() => Promise<{ error: unknown }>),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/db", async () => (await import("./test-db")).dbModule());
vi.mock("@/lib/auth", () => ({
  getViewer: async () => auth.viewer,
  previewFor: async () => null,
  requireViewer: async () => auth.viewer,
  getPreview: async () => null,
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect to ${to}`);
  },
}));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("@/lib/push", () => ({ pushToAdmin: async () => {}, sendPush: async () => {} }));
vi.mock("@/lib/supabase/admin-server", () => ({
  authAdmin: () => {
    throw new Error("not used here");
  },
  receiptStorage: () => ({
    upload: async (path: string) => {
      storage.uploads.push(path);
      return storage.onUpload ? storage.onUpload() : { error: null };
    },
    remove: async (paths: string[]) => {
      storage.removes.push(paths);
      return { error: null };
    },
  }),
}));

const { addPayment, submitPayment } = await import("@/app/periods/[year]/[month]/actions");
const { pg, db } = await testDatabase();
let august: LoadedAugust;

// Mid-August in Manila: August is the open, latest month.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-08-15T04:00:00Z"));
});
afterAll(() => vi.useRealTimers());

beforeEach(async () => {
  await resetDb(pg);
  august = await db.transaction((tx) => loadAugust(tx));
  storage.uploads = [];
  storage.removes = [];
  storage.onUpload = null;
  signInAs("PA");
});

function signInAs(name: "PA" | "Ben") {
  auth.viewer = { memberId: august.idOf(name), name, role: name === "PA" ? "admin" : "member", email: null };
}

// The smallest file the server takes for a PNG: its 8-byte signature, then anything.
const png = () => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])], "transfer.png");

/** Record payment: Ben → House Budget, ₱500.00, with whatever file is given. */
function recordForm(file?: File, fields: Record<string, string> = {}) {
  const data = new FormData();
  const values = {
    periodId: String(august.periodId),
    fromMemberId: String(august.idOf("Ben")),
    toMemberId: HOUSE_BUDGET,
    amount: "500.00",
    paidOn: "2026-08-14",
    ...fields,
  };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  if (file) data.set("file", file);
  return data;
}

/** I paid: ₱500.00 into the House Budget. */
function sentForm(file?: File) {
  const data = new FormData();
  data.set("periodId", String(august.periodId));
  data.set("amount", "500.00");
  data.set("paidOn", "2026-08-14");
  if (file) data.set("file", file);
  return data;
}

const allPayments = () => db.select().from(payments).orderBy(asc(payments.id));
const allReceipts = () => db.select().from(receipts).orderBy(asc(receipts.id));

async function newPayments(before: number) {
  return (await allPayments()).slice(before);
}

describe("Record payment (PA)", () => {
  it("saves as before with no screenshot, or an empty one: counted, nothing uploaded", async () => {
    const before = (await allPayments()).length;
    const receiptsBefore = (await allReceipts()).length;
    expect(await addPayment(null, recordForm())).toEqual({ ok: true });
    expect(await addPayment(null, recordForm(new File([], "")))).toEqual({ ok: true });

    const added = await newPayments(before);
    expect(added).toHaveLength(2);
    for (const p of added) {
      expect(p).toMatchObject({ amount: "500.00", fromMemberId: august.idOf("Ben"), toMemberId: null, status: "confirmed" });
    }
    expect(await allReceipts()).toHaveLength(receiptsBefore);
    expect(storage.uploads).toEqual([]);
  });

  it("saves the screenshot with the payment, uploaded under the month", async () => {
    const before = (await allPayments()).length;
    expect(await addPayment(null, recordForm(png()))).toEqual({ ok: true });

    const [payment] = await newPayments(before);
    expect(payment).toMatchObject({ amount: "500.00", toMemberId: null, status: "confirmed" });
    const proofs = (await allReceipts()).filter((r) => r.paymentId === payment.id);
    expect(proofs).toHaveLength(1);
    expect(proofs[0]).toMatchObject({
      billItemId: null,
      contentType: "image/png",
      sizeBytes: 10,
      originalName: "transfer.png",
      uploadedById: august.idOf("PA"),
    });
    expect(proofs[0].storagePath).toMatch(/^2026\/08\/[0-9a-f-]{36}\.png$/);
    expect(storage.uploads).toEqual([proofs[0].storagePath]);
  });

  it("refuses a file that isn't an image, saving and uploading nothing", async () => {
    const before = (await allPayments()).length;
    const notImage = new File([new TextEncoder().encode("hello")], "transfer.png");
    expect(await addPayment(null, recordForm(notImage))).toEqual({
      ok: false,
      error: "Attach a screenshot or photo (JPG, PNG or WebP).",
    });
    expect(await allPayments()).toHaveLength(before);
    expect(storage.uploads).toEqual([]);
  });

  it("refuses a payment it can't save before uploading its screenshot", async () => {
    const before = (await allPayments()).length;
    const ben = String(august.idOf("Ben"));
    expect(await addPayment(null, recordForm(png(), { toMemberId: ben }))).toEqual({
      ok: false,
      error: "Pick two different people.",
    });
    await db.update(billingPeriods).set({ status: "closed" }).where(eq(billingPeriods.id, august.periodId));
    expect(await addPayment(null, recordForm(png()))).toEqual({
      ok: false,
      error: "This month is closed, so it can't be changed.",
    });
    expect(await allPayments()).toHaveLength(before);
    expect(storage.uploads).toEqual([]);
  });

  it("saves nothing when the upload fails", async () => {
    const before = (await allPayments()).length;
    storage.onUpload = async () => ({ error: new Error("storage down") });
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await addPayment(null, recordForm(png()))).toEqual({
      ok: false,
      error: "Couldn't upload the screenshot. Please try again.",
    });
    quiet.mockRestore();
    expect(await allPayments()).toHaveLength(before);
  });

  it("removes the uploaded file again when the month closes during the upload", async () => {
    const before = (await allPayments()).length;
    const receiptsBefore = (await allReceipts()).length;
    storage.onUpload = async () => {
      await db.update(billingPeriods).set({ status: "closed" }).where(eq(billingPeriods.id, august.periodId));
      return { error: null };
    };
    expect(await addPayment(null, recordForm(png()))).toEqual({
      ok: false,
      error: "This month is closed, so it can't be changed.",
    });
    expect(await allPayments()).toHaveLength(before);
    expect(await allReceipts()).toHaveLength(receiptsBefore);
    expect(storage.uploads).toHaveLength(1);
    expect(storage.removes).toEqual([storage.uploads]);
  });

  it("is the admin's only", async () => {
    signInAs("Ben");
    const before = (await allPayments()).length;
    expect(await addPayment(null, recordForm(png()))).toEqual({ ok: false, error: "Only the admin can change this." });
    expect(await allPayments()).toHaveLength(before);
    expect(storage.uploads).toEqual([]);
  });
});

describe("I paid (a housemate), on the same path", () => {
  it("saves a waiting payment from them into the House Budget, with their screenshot", async () => {
    signInAs("Ben");
    const before = (await allPayments()).length;
    expect(await submitPayment(null, sentForm(png()))).toEqual({ ok: true });

    const [payment] = await newPayments(before);
    expect(payment).toMatchObject({
      amount: "500.00",
      fromMemberId: august.idOf("Ben"),
      toMemberId: null,
      status: "pending",
    });
    const proofs = (await allReceipts()).filter((r) => r.paymentId === payment.id);
    expect(proofs).toHaveLength(1);
    expect(proofs[0]).toMatchObject({ uploadedById: august.idOf("Ben"), contentType: "image/png" });
    expect(storage.uploads).toEqual([proofs[0].storagePath]);
  });

  it("still needs the screenshot", async () => {
    signInAs("Ben");
    const before = (await allPayments()).length;
    expect(await submitPayment(null, sentForm())).toEqual({
      ok: false,
      error: "Attach the screenshot of your transfer.",
    });
    expect(await allPayments()).toHaveLength(before);
  });

  it("isn't for the collector, who records it instead, and uploads nothing", async () => {
    const before = (await allPayments()).length;
    expect(await submitPayment(null, sentForm(png()))).toEqual({
      ok: false,
      error: "You confirm the payments — record it under Payments instead.",
    });
    expect(await allPayments()).toHaveLength(before);
    expect(storage.uploads).toEqual([]);
  });
});
