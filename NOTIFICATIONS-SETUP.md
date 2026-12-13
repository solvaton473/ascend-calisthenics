# ASCEND birthday notifications

The notification_prefs and notification_ledger tables and disabled ascend-birthdays function have been provisioned. No delivery provider is connected. No notifications have been sent.

1. Appwrite Console > Ascend > Messaging > Providers > Add provider > Email. Connect a verified sender using Resend or SMTP. Enter provider credentials directly in the console. Verify sender/domain and test with the owner's verified address only.
2. For Web Push, generate a VAPID key pair using `npx web-push generate-vapid-keys`. Keep the private key secret; set VAPID_PRIVATE_KEY (Secret), VAPID_PUBLIC_KEY, VAPID_SUBJECT (mailto: verified operator address) on ascend-birthdays. Only public key goes into cloud-config.js.
3. Deploy functions/ascend-birthdays (Node 22, src/main.js, npm install --omit=dev). Keep NOTIFICATIONS_ACTIVE=false until testing. Set EMAIL_ACTIVE/PUSH_ACTIVE true only for configured channels. Keep execute permissions empty; schedule `0 * * * *` only after review. Confirm scheduled trigger and real delivery using a consented test account. Set NOTIFICATIONS_ACTIVE=true only after approval; set browser channel switches only after verification.
4. The worker reads opted-in accounts, verifies private row ownership and current saved birthday, and reserves an annual channel-specific delivery before sending. Failed reservations or attempts are not retried automatically. Pilot capped at 100 preference rows. No marketing or bulk sends. On iOS install to Home Screen. Unsubscribe on device or toggle off in Menu. Physical-device tests pending.

## Appwrite setup progress
Email provider ascend-email created as disabled Resend provider; add a valid Resend API key and verified sender directly in Appwrite. VAPID key pair generated and stored in the birthday function; private key marked Secret; public key wired into the preview client. No need to generate a second pair. NOTIFICATIONS_ACTIVE, EMAIL_ACTIVE and PUSH_ACTIVE remain false. No schedule or delivery activated; verify a consented device and verified recipient before enabling. Do not expose credentials in GitHub.
