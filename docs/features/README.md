# Features

Where My House stands. **This table is the only status list**: when a feature lands or changes,
update its row and its page. Not started yet? It's a line in [TODO.md](../TODO.md) until work
begins, then it gets a page here.

✅ Working · 🚧 Partly built · ⏳ Planned

| Feature | Status | What it does | Page |
|---|---|---|---|
| Monthly Split Table | ✅ | Every bill and shared column split per person, Month Final, carry-over, Final, a House Budget row; "Who owes what" cards; a greeting with your own number, and "You" on your row | [split-table.md](split-table.md) |
| Advances | ✅ | Log household purchases into shared columns; filter by column (linked from the Split Table); report cards whose totals match the log's | [advances.md](advances.md) |
| Helper | ✅ | Her visits and early pay: whoever paid her gets it back, the Helper column fills in by itself, and what she owes carries across months; a Total row under the list | [helper.md](helper.md) |
| Settle Up | ✅ | Who owes whom, settled through the House Budget; PA records a payment in one tap (optionally with the transfer's screenshot), a housemate sends theirs with “I paid” and a screenshot for PA to confirm | [settle-up.md](settle-up.md) |
| Months | ✅ | Month picker (with a Back to the newest month link on older months), the next month starting by itself (or by hand), live carry-over, locked for housemates once it ends, closing / reopening, the backup reminder | [months.md](months.md) |
| Reminders & bill emails | ✅ | Emails housemates before the month ends and on its last day to log their expenses; starts the next month by itself; the admin emails everyone their own bill from Settle Up and sees who has seen it since (view-only logins get a "the bills are in" note) and is nudged when it's time to email or close; a reminder a few days after a bill that's still unpaid, then every few days; matching banners; the admin's bills to pay the billers as their due dates near (a banner with "Paid today", an email and push; housemates see a "coming up" note) | [reminders.md](reminders.md) |
| Notifications (push) | ✅ | A short push on the phone with every housemate email (the month-end reminders, the bill, still unpaid) and when an "I paid" is confirmed/rejected; for the admin: a housemate paid, a bill came in, the nudges. Alongside the emails, no amounts. Turned on per device | [notifications.md](notifications.md) |
| Manage Columns & People | ✅ | Bill and shared columns, Meralco points, housemates moving in and out, an emoji for each person (in place of the colour dot; housemates can set their own) and for the House Budget, who's using it (last seen, app or web), Download backup | [manage.md](manage.md) |
| Login | ✅ | Google or an emailed code; invite-only; the admin edits everything, housemates log their own advances and Helper visits; view-only logins only look; the admin can preview as a housemate | [auth.md](auth.md) |
| Email-imported bills | 🚧 | Bill emails, sent hourly by a script in the My House Gmail, become Pending bills with the payment fee added (an "Include … fee" reminder under a bill typed in by hand); Bill Inbox. Waiting for its first real bill | [email-bills.md](email-bills.md) |
| Receipts | ✅ | Proof (screenshots) on each bill and payment, in a private bucket; the admin attaches | [receipts.md](receipts.md) |
| Install as an app | ✅ | Installs on phones and computers and opens full-screen from the home screen on a launch screen; an Install card (instructions on iPhone); a "No connection" screen ([offline](offline.md)); no pull-to-refresh inside the app; a "My House was updated" reload after a deploy. Not offline viewing yet | [install-app.md](install-app.md) |
| No connection | ✅ | In a tab or the app: a "No connection" strip; the open page stays; saves and month switches wait and go through by themselves once the connection is back. Not offline viewing yet | [offline.md](offline.md) |
| Spending Trends | ✅ | The household's spending over the last 1, 3 or 6 months as stacked bars (each bill and advance category), where it went (tap a line to see its purchases or months), and insights: the biggest spend, what grew, a bill above its usual, the biggest purchases, per person | [trends.md](trends.md) |
| Billers & Accounts | ✅ | Each company the household pays, with account numbers, how it's paid, links and passwords (encrypted, revealed on tap); the admin edits, housemates see what's shared | [billers.md](billers.md) |
| Cash Drawer | ✅ | The admin's cash at home, admin only and outside the split: cash on hand, who owes the drawer, every line in and out with what was left. Helper entries and advances ticked "Paid from the cash drawer" show up there by themselves | [cash-drawer.md](cash-drawer.md) |

Also running, not features of the app itself:
- **How it works page** (`/how-it-works`) — the household-facing explanation of the rules and
  FAQ, grouped (Paying, Splitting, Emails & the app, Less common) with jump links. It must change
  whenever a rule does ([settlement-rules.md](../settlement-rules.md)) or something housemates
  see or do does (CLAUDE.md → Keeping docs up to date). Its Meralco
  points table shows the newest of the last few months whose bill has an amount, so it isn't all
  ₱0.00 while this month's bill is still to come.
- **Keep-alive job** — keeps the free Supabase project awake ([operations.md](../operations.md#supabase-free-plan-the-project-goes-to-sleep)).

## Page template

Every feature page uses the same headings: **Status** · **What it does** · **How it's built**
· **Rules** · **Open items** · **Built in**.

## Glossary

| Term | Meaning |
|---|---|
| **Collector** | The member who pays the core bills upfront and looks after the House Budget (PA). Absorbs leftover centavos; gets what's left in the House Budget once everyone else is settled. |
| **House Budget** | The household's collection account: housemates pay into it, the collector pays out of it. A side of a payment, not a member ([rules](../settlement-rules.md#house-budget)). |
| **Admin / member / view only** | Login roles ([auth.md](auth.md)). The admin (PA) can change everything; members see everything and manage their own advances; a view-only login sees what members see, changes nothing, and is in no month, so shares in no cost. |
| **Invite** | A member's login email, set in Manage. Only invited emails can sign in. |
| **Bill column** | A bill in the Split Table (Meralco, Water, PLDT Wifi, Helper, …), split equally, by points or manually. |
| **Daily pay / early pay** | The Helper's pay for a visit / money given to her before she works, which she owes until it's taken off her daily pay ([helper.md](helper.md)). |
| **Shared column** | A column of advances split among who shares it ("Advances Shared", "w/o PA", a Manual one). |
| **Advance** | A household purchase one member paid for themselves; logged into a shared column. |
| **Points** | Meralco's split: each member's share of electricity use. |
| **Own Adv (−)** | What a member paid this month: their advances plus bills they paid. |
| **Month Final** | Share of everything − what they paid. Positive = owes, negative = is owed. Everyone's sums to ₱0.00. |
| **Prev Month Unsettled** | Last month's Final, carried over. |
| **Final** | Prev Month Unsettled + Month Final − paid out + received. What's left to settle. |
| **Ended month** | Its last day has passed: locked for housemates, the admin can still change it until it's closed. |
| **Closed month** | Locked; Finals saved as the next month's opening balances. |
| **Pending bill** | Filled in from a bill email; not counted until confirmed. |
| **Bill Inbox** | Bill emails that couldn't go straight into a month, with the reason. |
