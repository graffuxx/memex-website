# Shard checkout (v81)

The approved one-time EUR packages are 150/1.99, 800/9.99 and 1800/19.99.
`public/game/platform/shard-packs81.mjs` is the public price list. PostgreSQL
snapshots the approved package; the browser never chooses the credited amount.

Apply `supabase/migrations/202611200007_shard_payments81.sql` and
`202611290003_shard_withdrawal.sql` and `202611290004_shard_delivery_confirmation.sql`
after earlier migrations. Only service_role can prepare or fulfill purchases. No existing wallet
balances, decks, cards or presale records are migrated. Both retired presale
purchase endpoints now return 410.

## Server settings

Use the existing Vercel project. Never commit credentials or put a secret in a
NEXT_PUBLIC variable. These settings are server-only:

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: existing project connection.
- `DV_SHARD_PAYMENTS_ENABLED=true`: explicit checkout switch; unset is disabled.
- `DV_SHARD_PAYMENT_MODE=sandbox` or `live`: independent of legacy presale settings.
- Sandbox: `PAYPAL_SANDBOX_CLIENT_ID`, `PAYPAL_SANDBOX_CLIENT_SECRET`,
  `PAYPAL_SANDBOX_MERCHANT_ID`, `PAYPAL_SANDBOX_WEBHOOK_ID`.
- `DV_SHARD_SANDBOX_USER_ID`: required designated account UUID for private tests.
- Live: existing `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, plus
  `PAYPAL_MERCHANT_ID` and `PAYPAL_WEBHOOK_ID`. All must match one merchant/app.
  Reuse `SUPPORTER_RESEND_API_KEY` and `SUPPORTER_MAIL_FROM` for the order and withdrawal emails.

Sandbox and live orders are separate. Sandbox is account restricted and cannot
credit playable Shards. Live requires its own webhook ID before checkout enables.
Do not activate live until a real provider sandbox approval/capture/reload test
passes, and seller/contact and digital-content checkout requirements are completed.

Webhook URL: `https://www.memexduelverse.com/api/shop/paypal/webhook`
Subscribe to PAYMENT.CAPTURE.COMPLETED, PAYMENT.CAPTURE.REFUNDED,
PAYMENT.CAPTURE.REVERSED. The handler verifies signatures via PayPal, re-fetches
completed order receipts and checks merchant, metadata, currency and full amount.
Do not attach live events while the service is in sandbox mode.

## Delivery confirmation

New live Shard orders require the unchecked confirmation for immediate credit
to be actively selected before opening PayPal. The server stores the wording
version and the first confirmation time on that order, and includes both the
confirmation wording and time in its purchase email. The existing withdrawal
process and earlier PayPal orders remain available.

## Recovery and accounting

The local request UUID is persisted per user and environment. PayPal order creation
and capture each use stable request IDs. A paid order can be restored without a
second capture. Purchase, capture and ledger constraints prevent duplicate credit.
The server-owned purchase log stays available after browser storage is cleared.

Verified partial/full refunds proportionally reclaim Shards. Already-spent refunded
Shards become server-only debt, settled against later purchases; wallet balances
never become negative. No refund is initiated by this integration. The Shard shop links to
`/support/widerruf?product=shards`, where customers can file a withdrawal against
a verified live order and receive a confirmation. A withdrawal request alone
does not alter the wallet or trigger a refund.

`tests/shard-payments81.test.mjs` verifies SQL permissions, cross-account isolation,
receipt tampering, capture recovery, sandbox isolation, refunds/debt and forged
webhooks. Provider sandbox end-to-end testing is additional, not replaced by mocks.

## Provider test evidence · 20 November 2026

On the deployed website the designated account completed sandbox purchases for
150 Shards / EUR 1.99 and 800 Shards / EUR 9.99 using the existing PayPal sandbox
buyer. The second checkout was interrupted by a page reload and resumed with the
same PayPal order ID. Both purchases display as completed in the account history.
Real wallet Shards and paid-credit ledger entries remained zero. The price/recipient
checks ran against actual provider receipts, not just the mocked test fixtures.
Public/live purchases remain disabled; only the designated account sees sandbox
checkout. Merchant disclosures and live webhook configuration are still pending.

## Supporter checkout test

Support the Duelverse lives at `/support`. It uses the same PayPal order and
receipt verification as Shards with separate supporter orders and an independent
payment mode. The Shard settings do not enable Supporter purchasing.

For an isolated preview, apply `202611280006_supporter_sandbox.sql` and
`202611280007_supporter_cash_cow.sql` with the base migrations to the test database. Set `DV_SUPPORTER_SANDBOX_ENABLED=true`,
`DV_SUPPORTER_SANDBOX_DB_URL`, `DV_SUPPORTER_SANDBOX_DB_KEY` (server role),
and `DV_SUPPORTER_SANDBOX_USER_ID` to the confirmed test account in that project.
Build the preview with the matching
`NEXT_PUBLIC_SUPPORTER_SANDBOX_DB_URL` and
`NEXT_PUBLIC_SUPPORTER_SANDBOX_PUBLISHABLE_KEY` for test login and inventory.
Reuse the existing `PAYPAL_SANDBOX_*` app settings. The checkout refuses the
production game database. Keep the preview settings separate from production.

Once a sandbox receipt is verified, the database appends the approved Alpha
boosters and unlocks the pack's portrait, title and any exclusive sticker in one transaction. A repeat
capture check returns the same rewards. The optional `/api/support/checkout/webhook`
accepts verified completion events. The test case uses the isolated database.

## Supporter live settings

Apply the two Supporter migrations above, `202611290001_supporter_live.sql`, and
`202611290002_supporter_withdrawal.sql` to the production game database. Use `DV_SUPPORTER_PAYMENT_MODE=live` with
the production Supabase connection and PayPal live client credentials.
Set `PAYPAL_MERCHANT_ID` to the recipient of the live payments. Register
`https://www.memexduelverse.com/api/support/checkout/webhook` for
`PAYMENT.CAPTURE.COMPLETED` in the same live PayPal app and store its ID as
`PAYPAL_SUPPORTER_WEBHOOK_ID`. The Shards webhook has its own ID and URL.

Set `SUPPORTER_RESEND_API_KEY` to a sending-only domain key and
`SUPPORTER_MAIL_FROM` to a sender on that verified domain. Purchases include
an email with the summary and the withdrawal information. The public
`/support/widerruf` form matches a completed live order against the verified
account email, persists the withdrawal before emailing the confirmation, and
copies it to the merchant contact. Failed sends can be retried on the same order.

Enable new sales with `DV_SUPPORTER_LIVE_ENABLED=true` after merchant setup
and checkout disclosures are complete. Removing that setting pauses new orders
while existing orders remain recoverable. Do not use the public sandbox
Supabase settings on the production site. Refunds are handled by the merchant
in PayPal. Supporter rewards are not automatically revoked.

`tests/supporter-payments.test.mjs` exercises all four packages with simulated
provider responses and the actual database migrations. It does not make an
external PayPal test transaction.
