# QR Menu and Table Ordering

Customers scan the QR on their table, open the menu in the browser and order.
The order shows up on the kitchen screen right away. No app and no customer account.

## Run it

Double-click `START.bat`, or:

```
npm install
npm run seed     # demo hotel, only once
npm run build    # again after any code change
npm start        # http://localhost:3000
```

Demo logins are written to `data/demo-login.txt`. To start with your own hotel, open `/signup`.

| Page | Who |
| --- | --- |
| `/admin` | Owner: live orders, menu, tables and QR, history, settings |
| `/kitchen` | Kitchen screen |
| `/t/<code>` | Customer menu, opened by the QR |

## Phones

Phones must be on the same Wi-Fi as this PC. The QR codes contain the PC's Wi-Fi address.
Reserve that address in your router, otherwise it can change and printed codes stop working.
You can also set a fixed address in Settings.

## How it is built

- Next.js, TypeScript and Tailwind CSS
- SQLite through Node (`data/app.db`), so there is no database server to install
- Server-sent events for live orders, with polling every 3 seconds if that connection drops
- Pictures become WebP in `data/images`

Tables: `hotels`, `users`, `sessions`, `tables`, `qr_codes`, `categories`, `menu_items`, `orders`,
`order_items`, `order_status`. Every business row belongs to a hotel, so many hotels can share one install.

Back up the `data` folder: it holds everything. `npm test` checks the whole flow against a
throwaway database (run `npm run build` first).

## Free online demo

`render.yaml` sets up a free demo on render.com: New > Blueprint, then pick this repository.
Passwords are created there, under the service's Environment tab.

The free plan sleeps after 15 minutes without visitors (the next visit takes about a minute) and
wipes orders, menu edits and pictures on every restart. The demo hotel then rebuilds itself with
the same QR codes. This is for showing the product, not for a real hotel.

## Before going online

Put it behind HTTPS, set the real address in Settings, and move to PostgreSQL if you need more than one server
(`src/lib/db.ts` and `src/lib/events.ts` are the only files tied to a single machine, plus pictures in `src/lib/images.ts`).