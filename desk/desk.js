// The desk of 3 Beans: who is coming, what is on the menu, and when we are closed.

import { openDoor, safe } from './door.js';
import { sample } from './sample.js';

const box = document.getElementById('desk');
const BEANS = { kidney: 'Kidney, food', coffee: 'Coffee, drinks', cocoa: 'Cocoa, dessert' };

const dateText = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dayName = (day) => new Date(`${day}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const clock = (time) => { const hour = Number(time.slice(0, 2)); return `${hour > 12 ? hour - 12 : hour}${time.slice(2)} pm`; };

// The dishes that are written in index.html, until the menu is saved here for the first time
async function menuOfPage() {
  const page = new DOMParser().parseFromString(await (await fetch('/')).text(), 'text/html');
  const dishes = Object.keys(BEANS).flatMap((bean) => [...page.querySelectorAll(`#panel-${bean} li`)].map((line) => ({
    bean, name: line.querySelector('h3').textContent, price: line.querySelector('.price').textContent, note: line.querySelector('p').textContent,
  })));
  return Object.fromEntries(dishes.map((dish, order) => [`dish${order}`, { ...dish, order }]));
}

function onOpen({ store, demo, leave }) {
  const data = { bookings: undefined, menu: undefined, settings: {} };
  let tab = 'bookings';
  let past = false;
  let first; // the menu of the page

  box.innerHTML = `
    <div class="head">
      <h1>${demo ? 'Desk, demo' : 'Desk'}</h1>
      <button type="button" data-leave>${demo ? 'Leave the demo' : 'Log out'}</button>
    </div>
    <div class="tabs" role="group" aria-label="Pages">
      ${Object.entries({ bookings: 'Bookings', menu: 'Menu', settings: 'Settings' }).map(([id, name]) => `<button type="button" data-tab="${id}">${name}</button>`).join('')}
    </div>
    <p class="saved" role="status"></p>
    <div class="view"></div>
    <dialog aria-labelledby="dialog-title"></dialog>`;
  const view = box.querySelector('.view');
  const dialog = box.querySelector('dialog');
  const say = (text) => { box.querySelector('.saved').textContent = text; };

  async function save(changes, message) {
    try { await store.update(changes); say(message); return true; } catch { say('That was not saved. Check your connection and try again.'); return false; }
  }

  const pages = {
    bookings() {
      if (data.bookings === undefined) return '<p role="status">Loading the bookings</p>';
      const today = dateText(new Date());
      const days = Object.keys(data.bookings ?? {}).filter((day) => (past ? day < today : day >= today)).sort();
      if (past) days.reverse();
      const list = days.map((day) => {
        const bookings = Object.entries(data.bookings[day]).sort(([, a], [, b]) => a.time.localeCompare(b.time));
        const guests = bookings.reduce((sum, [, booking]) => sum + booking.guests, 0);
        return `<section class="day">
          <h2>${day === today ? 'Today, ' : ''}${dayName(day)} <span>${bookings.length} ${bookings.length === 1 ? 'table' : 'tables'}, ${guests} ${guests === 1 ? 'guest' : 'guests'}</span></h2>
          <ul class="rows">${bookings.map(([id, b]) => `<li>
            <b>${clock(b.time)}</b>
            <div><b>${safe(b.name)}</b>, ${b.guests} ${b.guests === 1 ? 'guest' : 'guests'}, table ${safe(b.table)}
              <p><a href="tel:${safe(b.phone.replace(/[^+\d]/g, ''))}">${safe(b.phone)}</a>${b.note ? `. ${safe(b.note)}` : ''}</p></div>
            <div class="do">${past ? '' : `<button type="button" data-cancel="${day}/${safe(id)}">Cancel<span hidden> ${safe(b.name)}</span></button>`}</div>
          </li>`).join('')}</ul>
        </section>`;
      }).join('');
      return `${list || `<p>${past ? 'No earlier bookings.' : 'No bookings yet. They show up here the moment somebody books on the website.'}</p><br>`}
        <button type="button" class="plain" data-past>${past ? 'Back to the coming days' : 'See earlier bookings'}</button>`;
    },

    menu() {
      const menu = data.menu ?? first;
      if (!menu) return '<p role="status">Loading the menu</p>';
      return Object.entries(BEANS).map(([bean, name]) => `<section class="day">
        <h2>${name} <button type="button" data-add="${bean}">Add a dish</button></h2>
        <ul class="rows dishes-list">${Object.entries(menu).filter(([, dish]) => dish.bean === bean).sort(([, a], [, b]) => a.order - b.order).map(([id, dish]) => `<li>
          <div><b>${safe(dish.name)}</b><p>${safe(dish.note)}</p></div><b>${safe(dish.price)}</b>
          <div class="do"><button type="button" data-dish="${safe(id)}" aria-label="Change ${safe(dish.name)}">Change</button></div>
        </li>`).join('')}</ul>
      </section>`).join('');
    },

    settings() {
      const { tables = 8, phone = '', address = '', closed } = data.settings ?? {};
      const days = Object.keys(closed ?? {}).filter((day) => day >= dateText(new Date())).sort();
      return `<section class="panel-box"><h2>The restaurant</h2>
        <form data-form="settings">
          <label class="half">Tables <input name="tables" type="number" min="1" max="20" value="${tables}" required></label>
          <label class="half">Phone <input name="phone" type="tel" maxlength="30" value="${safe(phone)}"></label>
          <label>Address <input name="address" maxlength="100" value="${safe(address)}"></label>
          <p>A table is kept for two hours. The website stops taking bookings for a time when every table is taken.</p>
          <div><button class="main">Save</button></div>
        </form></section>
        <section class="panel-box"><h2>Days we are closed</h2>
        <form data-form="closed">
          <p>Mondays are always closed. Add holidays and private evenings here.</p>
          ${days.length ? `<ul class="closed">${days.map((day) => `<li><button type="button" data-open="${day}" aria-label="Open again on ${dayName(day)}">${dayName(day)}, open again</button></li>`).join('')}</ul>` : ''}
          <label class="half">Date <input name="day" type="date" min="${dateText(new Date())}" required></label>
          <div><button>Close that day</button></div>
        </form></section>`;
    },
  };

  function draw() {
    box.querySelectorAll('[data-tab]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.tab === tab));
    view.innerHTML = pages[tab]();
  }

  function dishDialog(id, bean) {
    const menu = data.menu ?? first;
    const dish = menu[id] ?? { bean, name: '', price: 'Rs ', note: '' };
    dialog.innerHTML = `<h2 id="dialog-title">${id ? 'Change the dish' : 'New dish'}</h2>
      <form method="dialog" data-form="dish" data-id="${safe(id ?? '')}">
        <label>Name <input name="name" maxlength="60" value="${safe(dish.name)}" required></label>
        <label class="half">Price <input name="price" maxlength="20" value="${safe(dish.price)}" required></label>
        <label class="half">Bean <select name="bean">${Object.entries(BEANS).map(([key, name]) => `<option value="${key}" ${key === dish.bean ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
        <label>What is in it? <input name="note" maxlength="120" value="${safe(dish.note)}"></label>
        <div class="do"><button class="main">Save</button>${id ? `<button type="button" data-remove="${safe(id)}">Take it off</button>` : ''}<button type="button" data-close>Close</button></div>
      </form>`;
    dialog.showModal();
  }

  // Everything is saved together the first time, so the other dishes do not disappear
  const wholeMenu = () => (data.menu ? {} : Object.fromEntries(Object.entries(first).map(([id, dish]) => [`menu/${id}`, dish])));

  box.onclick = async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { tab: page, past: older, cancel, add, dish, remove, close, open } = button.dataset;
    if ('leave' in button.dataset) { stops.forEach((stop) => stop?.()); box.onclick = null; box.onsubmit = null; leave(); return; }
    if (page) { tab = page; say(''); draw(); }
    if (older !== undefined) { past = !past; draw(); }
    if (cancel) {
      if (!button.dataset.sure) { button.dataset.sure = 'yes'; button.classList.add('main'); button.textContent = 'Really cancel?'; return; }
      const [day, id] = cancel.split('/');
      const booking = data.bookings[day][id];
      save({ [`bookings/${day}/${id}`]: null, [`taken/${day}/${booking.time}/${booking.table}`]: null }, `The booking of ${booking.name} is cancelled, and the table is free again. Call ${booking.phone} to let them know.`);
    }
    if (add) dishDialog(null, add);
    if (dish) dishDialog(dish);
    if (close !== undefined) dialog.close();
    if (remove) { dialog.close(); save({ ...wholeMenu(), [`menu/${remove}`]: null }, 'The dish is off the menu.'); }
    if (open) save({ [`settings/closed/${open}`]: null }, `Open again on ${dayName(open)}.`);
  };

  box.onsubmit = (event) => {
    const form = event.target;
    event.preventDefault();
    const values = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    if (form.dataset.form === 'settings') {
      save({ 'settings/tables': Number(values.tables), 'settings/phone': values.phone || null, 'settings/address': values.address || null }, 'Saved. The website shows it now.');
    }
    if (form.dataset.form === 'closed') {
      const booked = Object.keys(data.bookings?.[values.day] ?? {}).length;
      save({ [`settings/closed/${values.day}`]: true }, `Closed on ${dayName(values.day)}.${booked ? ` There ${booked === 1 ? 'is already 1 booking' : `are already ${booked} bookings`} for that day, so call them.` : ''}`);
    }
    if (form.dataset.form === 'dish') {
      const id = form.dataset.id || crypto.randomUUID();
      const order = (data.menu ?? first)[id]?.order ?? Date.now();
      if (!values.note) delete values.note;
      dialog.close();
      save({ ...wholeMenu(), [`menu/${id}`]: { ...values, order } }, `${values.name} is saved. The website shows it now.`);
    }
  };

  draw();
  menuOfPage().then((menu) => { first = menu; if (tab === 'menu') draw(); });
  const stops = ['bookings', 'menu', 'settings'].map((part) => store.watch(part, (found) => {
    data[part] = found;
    if (tab === part) draw();
  }, () => say('Your account can no longer open the desk.')));
}

openDoor({ box, name: '3 Beans', sample, onOpen });
