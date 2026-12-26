# charades-page

A responsive landing page and download counter for the Malawi Charades Android
game. The Cloudflare Worker serves the static files, records APK download
requests in D1, and exposes aggregate totals to the page.

## Set up Cloudflare D1

1. Install dependencies with `npm install`.
2. Create a D1 database named `charades-downloads` with
   `npx wrangler d1 create charades-downloads`.
3. Copy its ID into `wrangler.jsonc`, replacing the all-zero placeholder ID.
4. Apply the schema with
   `npx wrangler d1 migrations apply charades-downloads --remote`.
5. Push to the connected Git branch to deploy the Worker.

The download routes `/download/standard` and `/download/older-phones` increment
separate aggregate totals before redirecting to the public APK files. No visitor
or device information is stored. The initial totals are seeded to 42 standard
and 24 older-phone downloads.

Run `npm test` to verify the Worker routes locally.
