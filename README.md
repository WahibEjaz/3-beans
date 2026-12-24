# 3 Beans

Landing page for a concept restaurant. The menu is built from three beans: kidney beans for food, coffee beans for drinks, cocoa beans for dessert.

Plain HTML, CSS and JavaScript. There is no framework and no build step.

## Run it

Open `index.html` in a browser, or start a small server:

```
python3 -m http.server
```

## What is in it

- `index.html` has the page content: hero, menu, cooking timeline, booking form, footer
- `styles.css` has the layout. Colours and fonts are set as variables at the top
- `script.js` runs the menu tabs and the booking form
- `images` holds the bean renders
- `fonts` holds Bagel Fat One and Figtree, both under the SIL Open Font License

## Details worth a look

- The three beans are the menu tabs. They work with the arrow keys, and all three menus still show if JavaScript is off
- The cooking bar is to scale: 720 minutes of soaking, 10 of boiling, 120 of simmering
- The booking form checks the name and date, and refuses Mondays because the restaurant is closed
- Animations turn off for people who ask their device for less motion

The restaurant is not real, so the menu, prices and hours are made up and the form does not send anything.

Live at https://3-beans-restaurant.vercel.app
