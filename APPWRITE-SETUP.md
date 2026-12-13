# ASCEND — Appwrite setup

Create a new dedicated Appwrite project named ASCEND in your Personal Projects organization, not the GVA or SolvaHub project. No billing upgrades are required by this code. If your free plan has reached its project limit, review the console's options before spending money.

1. Add a Web platform, hostname `solvaton473.github.io`. Use localhost separately for local testing if desired.
2. In Auth → Settings → OAuth2 providers, enable Google. In Google Cloud Console create a Web application OAuth client and configure the consent screen; add the exact authorized redirect URI displayed in Appwrite. Enter the client ID and client secret in the Appwrite console only. Do not commit secrets.
3. Create a TablesDB database with ID `ascend`. Create a table with ID `progress`.
4. Enable row security. Grant **create** to authenticated users (role Users) at table level; do not grant table-wide read, update or delete permissions. No guest access. Each row is created with read/update/delete permissions for its owner only.
5. Add a required Mediumtext column named `payload` and wait until available. This holds a versioned progress snapshot (not credentials).
6. Edit `cloud-config.js`: set endpoint to your project's actual regional API endpoint ending /v1 and projectId to its ID; leave databaseId and tableId as above. These are public identifiers, not secrets.
7. After Pages publishes, open the website, select Continue with Google, authorize, and check that the account panel reports success. Try a small workout, sync, and verify the row exists. Sign out, sign in and verify restoration; verify another test account cannot read the first user's row. Google sign-in can depend on browser cookie policy; use Appwrite's supported custom-domain approach if needed.
8. Back up local records before signing in. On first sign-in, local guest data can be copied only with confirmation; existing cloud records take precedence unless there are unsynced per-account records. Sync attempts to detect changed cloud snapshots, but simultaneous writes are not atomic; avoid editing on two devices at the same moment and export backups. Local caches are not encrypted. Sign-out restores the guest profile; use a trusted browser.

Official docs: https://appwrite.io/docs/products/auth/oauth2 and https://appwrite.io/docs/quick-starts/web

Cloud integration is inactive until the project is configured and OAuth is enabled. No API key is required in the browser.
