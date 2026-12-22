# DERMA SCOPE
## Deploy
1. On github.com, create a repository.
2. "Add file" > "Upload files": upload all files to the top level, then commit.
3. Cloudflare dashboard > Workers & Pages > create a Pages project > connect the repository.
4. Framework preset: None. Build command: empty. Build output directory: /
5. Deploy. Cloudflare shows the https://….pages.dev address.
## iPhone
Open the address in Safari, then Share > Add to Home Screen. Open the installed app once while online; after that it works offline (except external links). Allow camera access if asked. Records made in Safari may not appear in the installed app, so use the installed one.
## Updating
When you change any file, change `dermascope-v1` in service-worker.js to v2, v3 and so on. Close and reopen the app twice.
## Limits
Not a diagnostic device. Not tested on a physical iPhone. No encryption, no import of exported data, no notifications.
