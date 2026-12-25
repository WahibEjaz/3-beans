# 3 Beans

Website and booking desk for a restaurant. The menu is built from three beans: kidney beans for food, coffee beans for drinks, cocoa beans for dessert.

**Live:** https://3-beans-restaurant.vercel.app

Plain HTML, CSS and JavaScript. There is no framework and no build step.

## What it does

- Guests book a table. The form only offers times when a table is free, and keeps each table for two hours.
- The owner opens `/desk/` to see who is coming, cancel a booking, change the menu, and close the restaurant on a day. The website shows the changes right away.
- The three beans are the menu tabs. They work with the arrow keys, and all three menus still show if JavaScript is off.
- The cooking bar is to scale: 720 minutes of soaking, 10 of boiling, 120 of simmering.
- Animations turn off for people who ask their device for less motion.

## Open the desk for the first time

1. Go to `/desk/` and create an account.
2. The page shows an id. In the Firebase console, add it under `beans / staff` with your name as the value.
3. The desk opens. Fill in Settings first, then the menu.

The login page also has a demo account with sample bookings. Set `DEMO` to `false` in `config.js` to take it off.

## Run it

There is no build step. Start a small server and open http://localhost:8000:

```
python3 -m http.server
```

## Files

- `index.html`, `styles.css` and `script.js` are the website
- `desk` is the owner's side: `door.js` is the login, `desk.js` the pages, `sample.js` the demo
- `config.js` has the demo switch and the address of the database
- `database.rules.json` says who may read and write what. Publish it in your own Firebase project, together with Email/Password login, and put that project's settings in `config.js` and `desk/door.js`
- `images` holds the bean renders, and `fonts` holds Bagel Fat One and Figtree, both under the SIL Open Font License

Mondays are closed and the opening hours are written in `index.html` and `script.js`.
