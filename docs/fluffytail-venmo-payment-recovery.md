# Payment-link repair and external deposit reconciliation — November 29, 2026

This focused release starts from production `094cc85`. The owner authorized one external-payment reconciliation, closure of duplicate deposit requests, one acknowledgment in the existing family conversation, and publication of the evidenced payment repair. No other pending feature is included.

## Customer reconciliation

- The owner confirmed a $400 Venmo deposit dated November 29, 2026. It is a private external Venmo payment record, not a Stripe payment. The full $400 is credited against the existing $1,600 quote, leaving $1,200. The existing puppy reservation, price, messages and request history are preserved.
- The record retains the source of evidence: owner confirmation. The reported Venmo hold is separate from customer credit. No exact provider fee or release date was verified or invented.
- The earlier deposit request is closed and linked to that receipt. It had no Stripe Checkout session; the inspected live Stripe account also showed no payment or API activity for the failed attempt. There was no payable Checkout to expire.
- One acknowledgment was sent in the existing email thread. Pair accepted one attempt on November 29; delivery remains unconfirmed. The message says the Venmo payment covers the deposit and the earlier link must not be paid. No payment, refund, payout or second acknowledgment was initiated.
- Customer identifiers, full payment capabilities and evidence snapshots remain private, outside this repository.

## Evidenced failure and correction

The hosted staff workspace runs on `admin.fluffytailshihtzu.com`. Checkout preparation required the public website origin instead, rejecting the normal staff request before reaching Stripe. The payment projection nevertheless exposed an opaque public payment URL without a prepared Checkout session, so the public payment resolver could not open it.

The live adapter now accepts only the exact approved public or admin origin and always generates customer links on `www.fluffytailshihtzu.com`. A token alone is not presented as a ready link. Preparation failures retain the original request, personal draft and attachments, explain the failure, and allow retrying that same request through the existing idempotent preparation path.

The current request has Open and Copy controls beside the composer, and Payment requests is expanded in the details panel. Opening/copying does not send email or SMS. Adding the request to email prepares the existing branded message; it does not send until staff select Send. Readiness, email acceptance and verified payment remain distinct.

The first attempted payment email contained only a short typed message without a payment attachment; a later email contained the unusable URL. Both were accepted by Pair. No evidence establishes the customer's inbox placement or why an accepted message was not seen. The repair does not describe SMTP acceptance as delivery.

Closed external-payment requests cannot be prepared, sent as outstanding, or converted into a Stripe confirmation. The previously issued customer link instead displays the recorded Venmo deposit and balance with no checkout action. Staff see the external provider, original payment date, full credit, unverified fee and reported funds hold separately. Date-only receipts retain their actual calendar date in all timezones.

## Verification and limits

The isolated application-handler tests cover the real production adapter's exact host restrictions, prepared links, same-request retries, external receipt idempotency, closed-request send/checkout rejection, preserved drafts/history/reservations, and a fictional final balance after an external deposit. Signed fixture callbacks credit that balance once; duplicate callbacks do not duplicate credit. Test/live and retired-account guards remain in place.

At the initial release checkpoint all 422 regression tests passed. The final calendar-date regression and the other six focused UI checks also pass. TypeScript and lint have no errors (16 existing image warnings), the optimized build passes, and GitHub's required verification and Vercel Preview build pass.

Visible browser checks against the actual built application with separate fictional providers confirmed a failed preparation followed by retry of the same request, working Copy (verified by pasting), preserved personal text, matching branded email preview, closed external request send blocking, and the external receipt with no checkout. At 390 CSS pixels the composer payment controls and receipt fit without horizontal overflow. Existing fixture histories were not reset, and no test send or real provider call occurred. The local email fixture uses an HTTPS-shaped fictional capability to exercise the existing template URL guard; it does not establish actual hosted Stripe Checkout or email delivery. Final production commit and readback are recorded in PR #48 and the owner completion report.

Fictional provider results do not demonstrate real card acceptance, real webhook delivery or bank settlement. No new customer Checkout, charge, message or reservation is authorized as part of release verification. The next genuine buyer payment remains the checkpoint for a live end-to-end Stripe transaction.
