# Turning on sync between devices

The planner can keep one plan in step across a phone and a computer. It doesn't use accounts.

- On the first device, **Settings › Sync between devices › Start syncing** makes a private sync code.
- On the other device, you scan its QR code or open its link.
- Plans are stored by a tiny free service on Cloudflare that you set up once (about 15 minutes).
- Until you do, the site works exactly as before, saving on each device only.

## What you need

- A free Cloudflare account: https://dash.cloudflare.com/sign-up
- The two files in this folder: `worker.js` (the service) and `schema.sql` (the table it uses).

## Quickest way: one command (if you have a terminal)

On a computer with Node.js installed:

1. Download or clone this repository.
2. In a terminal, run `bash sync/setup.sh`.

The script:

- logs you in to Cloudflare in your browser
- creates the database and its table
- deploys the Worker, already connected to the database and limited to `https://willwaygalloway.github.io`
- prints the address to put in `data/sync-config.js`

The deploy settings are in `sync/wrangler.jsonc`. Otherwise, follow the dashboard steps below.

## Steps (in the Cloudflare dashboard, no terminal needed)

1. **Create the database**
   - In the Cloudflare dashboard, go to **Storage & databases › D1 SQL database › Create database**.
   - Name it `allotment-sync` and create it.
   - Open the database's **Console** tab.
   - Paste in everything from `schema.sql` and click **Execute**.
2. **Create the Worker**
   - Go to **Compute › Workers & Pages › Create › Start with Hello World**.
   - Name it `allotment-sync` and click **Deploy**.
   - Click **Edit code**.
   - Delete what's there, paste in everything from `worker.js`, and click **Deploy**.
3. **Connect the two**
   - In the Worker, go to **Settings › Bindings › Add binding › D1 database**.
   - Set **Variable name** to `DB` (capitals) and choose `allotment-sync`.
   - Save, and deploy if it asks.
4. **Optional: only allow your site**
   - In the Worker, go to **Settings › Variables and secrets** and add a text variable `ALLOWED_ORIGIN`.
   - Set its value to your Pages address without a path, for example `https://willwaygalloway.github.io`.
5. **Check it works**
   - Open the Worker's address, something like `https://allotment-sync.yourname.workers.dev`.
   - You should see `{"ok":true,"app":"allotment-sync"}`.
6. **Tell the planner**
   - On GitHub, edit `data/sync-config.js` so the line reads `window.SYNC_URL = "https://allotment-sync.yourname.workers.dev";`
   - Use your Worker's address, with no slash at the end. Commit the change.
   - The site updates in a minute or two.

## Using it

- **First device:** go to Settings › Sync between devices › **Start syncing**.
- **Other device:** scan the QR code with the camera, or open the link. Then choose **Use the synced plan**.
  - You can also paste the link or type the code into Settings on that device.
- Changes save online about 2 seconds after you make them.
- The other device picks them up when you switch back to it, or within a minute.
- **Offline:** the planner keeps working and catches up when you're back online.
- **If both devices changed the plan before syncing,** the newer version wins and **Undo** brings back the other one.
- **Stop syncing here** disconnects a device. Its plan stays on it.

## Privacy and limits

- **The sync code works like a password.** Anyone who has it can open and change that plan. The service only stores a scrambled (SHA-256) version of each code, so the database alone can't be used to find or open a plan.
- **Plans are capped at 1 MB.** A full allotment plan is about 50 KB.
- **The free Cloudflare plan is plenty.** One person saving all day uses a tiny fraction of the daily allowance. If the site gets busy, Cloudflare's usage page shows how close you are.
- **Keep a backup.** Save a plan file now and then.

## Feedback from people trying the planner

The same Worker collects feedback. Anyone using the planner can send a message from the link at the bottom of each page; only you can read them.

- The messages are kept in the `feedback` table (created by `schema.sql`).
- To read them you need an owner key. Make up a long random one, then store its SHA-256 hash as a Worker secret: in this folder run `npx wrangler secret put OWNER_KEY_HASH` and paste the hash. Never put the key itself in the code.
- Open the planner once on each of your devices with `#owner=YOUR-KEY` on the end of the address. Settings then shows a **Feedback inbox**.

## Visitor count

The same Worker keeps a daily tally of visits in the `visits` table: one row per site and day, holding totals only (visits, first ever, first this week, first this month, on a phone). Nothing identifies a visitor, and only the owner key can read it. If you set the service up before January 2027, run `schema.sql` again to add the table; it leaves everything else alone.
