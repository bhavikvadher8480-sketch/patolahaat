# Changes made (on top of patola.zip)

## Backend marketplace audit additions

1. Added PostgreSQL product fields and persistent payment/payout structures for catalog and settlement workflows.
2. Added server-authoritative public, seller, and admin product APIs with seller ownership checks and admin approval.
3. Seller order responses now strip buyer name and shipping address.
4. Added Razorpay server checkout order creation, idempotency keys, paise-based server calculations, stock reservation, and signed webhook handling.
5. Replaced password-reset demo success behavior with an explicit external-email-service limitation.
6. Browser catalog/payment code now exposes API-backed fetch and checkout idempotency while preserving the existing UI.
7. Added hashed, expiring OTP challenges for customer/seller registration and password recovery through email or mobile.
8. Added SMTP and Twilio delivery configuration; OTPs are not issued or displayed when a provider is not configured.

### Remaining external setup

- A production-approved Razorpay marketplace account and credentials are still required.
- Razorpay Route/split settlement must be confirmed by the gateway; the current implementation creates a standard Razorpay order only.
- KYC documents, seller bank details, payout verification, password reset email delivery, file storage, and live courier credentials require external configuration.
- Configure SMTP for email OTP or Twilio for phone OTP; without one of these providers, verification delivery returns a configuration error.

1. Try the Look: 7 new real model photos (assets/images/looks/), 7 new patola products (prod-33 to prod-39) with patola names.
2. Pick a Patola: patola weave names, 7 equal-size cards, dynamic count.
3. Rack product box: no Front/Back, 2 views per saree (saree + on model), background rack locked while open, cleaner spacing.
4. Old 6 model photos moved to assets/images/rack-models/ (still used by rack product box).
