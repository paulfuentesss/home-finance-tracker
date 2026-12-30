# Receipts

## Status
✅ Working: the admin attaches proof to bills and payments; a housemate's "I paid" on Settle Up
comes with its screenshot ([settle-up.md](settle-up.md)).

## What it does
- **Payment Proofs / Receipts tab** (tab 3): every bill of the month as a card, and every
  payment recorded on Settle Up as a row, each with its proof — screenshots of bank transfers
  and bill payments. Images only: a phone screenshot is enough proof, so PDFs (e.g. e-bills)
  aren't accepted.
- **No card for the Helper:** her bill is many small payments by whoever was home, and its
  record is the Helper Visits tab ([helper.md](helper.md)). A Helper bill that already has a proof
  keeps its card, so the proof stays reachable.
- **Attach proof** (PA, open month): pick one or more screenshots. Each bill or payment holds a
  few (`MAX_RECEIPTS_PER_ITEM` in `lib/receipts.ts`), so a mis-tap can't attach a whole camera
  roll; at the limit, Attach is replaced by a note to delete one first. On a phone the picker
  offers Photos and Files; there's no forced camera.
- Tap a proof to see it full size, open the original in a new tab, or (PA, open month) delete it.
- Everyone signed in can see every **bill** proof, like the rest of the month. A **payment's**
  proof — a bank-transfer screenshot, which can show someone's bank and balance — only PA and
  the people in the payment see (the House Budget side is PA's; `canSeePaymentProof` in
  `lib/permissions.ts`); everyone still sees the payment and its amount.
- A housemate's own payment proof comes from "I paid" ([settle-up.md](settle-up.md)), uploaded
  the same way (shrunk in the browser, checked on the server); PA can attach more to it. PA's
  **Record payment** can take one too (optional), saved with the payment the same way.
- Receipts never change the math.

## How it's built
- Route: `app/periods/[year]/[month]/receipts/page.tsx`; UI: `components/receipts.tsx`
  (`ReceiptsCard` for bills, `ReceiptsRow` for payments, the viewer dialog).
- **Files** live in the **private** Supabase Storage bucket `receipts`
  (`npm run storage:setup` creates it: private, with the size limit `MAX_RECEIPT_BYTES` and only
  the `RECEIPT_TYPES` images from `lib/receipts.ts`), named `YYYY/MM/<random id>.<ext>`.
- **Table** `receipts`: one row per file, belonging to exactly one bill or payment
  (`receipts_one_owner`), plus who uploaded it. Rows go when their bill or payment is deleted.
- **Before upload, in the browser** (`lib/receipt-image.ts`): images are redrawn as JPEG,
  capped in width but not in height so long screenshots stay readable
  (`fitReceiptSize`). A phone screenshot of a few MB becomes a few hundred KB, and photo
  details such as location (EXIF) are dropped.
- **Upload** (`uploadReceipt` in `actions.ts`, `run("admin", …)`): the server checks the file's
  real type from its first bytes and its size (`checkReceiptFile` in `lib/receipts.ts`), then
  checks the bill or payment is in an open month and below the per-item limit (again when saving,
  with the row locked, so two uploads at once can't both be the last one). It uploads the file,
  then saves the row (and removes the file again if that fails). Server Action bodies are
  capped by `bodySizeLimit` in `next.config.ts`.
- **Viewing** goes through `app/receipts/[id]/route.ts`, which checks the login — and, for a
  payment's proof, that the viewer may see it (otherwise "not found", as for a missing one) —
  and redirects to a link to the file that works for one minute. Whether a proof is a payment's
  comes from `receipts.payment_id`, never from the payment's sides, since a House Budget side is
  NULL too (`canOpenReceipt`). The lists only include proofs
  the page's viewer may open (`getPeriodReceipts`, for a previewed housemate too). The page links there, so links never go stale.
  The images are plain `<img>`s: `next/image` would copy private files into its disk cache.
- **Deleting** a receipt, a bill or a payment removes the rows first, then the files once that
  has committed (best effort: a leftover file is invisible and only takes space).
- Uses the server-only secret key through `receiptStorage()` in `lib/supabase/admin-server.ts`;
  the publishable key can't see the bucket.
- Backups: the Download backup zip (Manage) and `npm run storage:backup` include the files;
  `npm run storage:restore` puts them back ([operations.md](../operations.md#backups)).

## Rules
[Receipts](../settlement-rules.md#receipts)

## Open items
In [TODO.md](../TODO.md): proof for advances.

## Built in
`feat/receipts`.
