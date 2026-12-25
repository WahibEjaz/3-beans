// 3 Beans
// The bean tabs, the menu from the desk, and the booking form.

import { NOW, read, send } from './config.js';

document.documentElement.classList.add('js');

/* ---------- Menu tabs ---------- */
// Without JavaScript all three menus stay visible, so nothing is lost.

const tabs = [...document.querySelectorAll('[role="tab"]')];

function selectTab(tab) {
  tabs.forEach((t) => {
    const selected = t === tab;
    t.setAttribute('aria-selected', selected);
    t.tabIndex = selected ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !selected;
  });
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));

  // Left and right arrow keys move between tabs
  tab.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    const next = tabs[(i + move + tabs.length) % tabs.length];
    selectTab(next);
    next.focus();
  });
});

selectTab(tabs[0]);

/* ---------- What the restaurant changed at the desk ---------- */
// Until the menu is saved there, the page keeps the one in index.html.

const safe = (text) => String(text ?? '').replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

read('menu').then((menu) => {
  if (!menu) return;
  const dishes = Object.values(menu).sort((a, b) => a.order - b.order);
  for (const bean of ['kidney', 'coffee', 'cocoa']) {
    document.querySelector(`#panel-${bean} .dishes`).innerHTML = dishes.filter((dish) => dish.bean === bean)
      .map((dish) => `<li><h3>${safe(dish.name)}</h3><span class="price">${safe(dish.price)}</span><p>${safe(dish.note)}</p></li>`).join('');
  }
  document.getElementById('examples').hidden = true;
}).catch(() => { /* offline, so the page keeps its own menu */ });

let settings = {}; // { tables, phone, address, closed: { date: true } }
read('settings').then((found) => {
  settings = found ?? {};
  for (const part of ['address', 'phone']) {
    if (!settings[part]) continue;
    const line = document.getElementById(part);
    line.querySelector('dd').textContent = settings[part];
    line.hidden = false;
  }
}).catch(() => { /* offline */ });

/* ---------- Booking form ---------- */

const form = document.getElementById('booking');
const nameInput = document.getElementById('name');
const phoneInput = document.getElementById('phone-number');
const dateInput = document.getElementById('date');
const timeSelect = document.getElementById('time');
const guestsOutput = document.getElementById('guests');
const result = document.getElementById('result');

const HOLD = 120; // minutes a table is kept for one booking

// Turn a Date into the yyyy-mm-dd text that date inputs use
function toInputDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const today = toInputDate(new Date());
dateInput.min = today;

// Time slots: every half hour from 12:00 pm to 9:00 pm, so everybody has two hours before closing
const minutesOf = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
for (let minutes = 12 * 60; minutes <= 21 * 60; minutes += 30) {
  const hour = Math.floor(minutes / 60);
  const half = minutes % 60 ? '30' : '00';
  const value = `${hour}:${half}`;
  timeSelect.add(new Option(`${hour > 12 ? hour - 12 : hour}:${half} pm`, value, false, value === '20:00'));
}

/* Which tables are free. `taken` is { time: { table: true } } for the chosen day. */

let taken = {};

function freeTable(time) {
  const busy = new Set(Object.entries(taken)
    .filter(([other]) => Math.abs(minutesOf(other) - minutesOf(time)) < HOLD)
    .flatMap(([, tables]) => Object.keys(tables)));
  for (let table = 1; table <= (settings.tables ?? 8); table++) if (!busy.has(String(table))) return String(table);
  return null;
}

async function loadDay() {
  const day = dateInput.value;
  if (!day) return;
  const found = await read(`taken/${day}`).catch(() => null) ?? {};
  if (day !== dateInput.value) return; // another day was chosen meanwhile
  taken = found;
  const now = new Date();
  const passed = day === today ? now.getHours() * 60 + now.getMinutes() : 0;
  for (const option of timeSelect.options) {
    const gone = minutesOf(option.value) <= passed;
    option.disabled = gone || !freeTable(option.value);
    option.text = option.text.replace(/,.*/, '') + (option.disabled && !gone ? ', full' : '');
  }
  if (timeSelect.selectedOptions[0]?.disabled) timeSelect.value = [...timeSelect.options].find((option) => !option.disabled)?.value ?? '';
  showError(dateInput, timeSelect.value ? '' : 'We are full on that day. Pick another one.');
}

// Guests: between 1 and 10
let guests = 2;
form.addEventListener('reset', () => { guests = 2; guestsOutput.value = 2; stepButtons.forEach((button) => { button.disabled = false; }); });
const stepButtons = document.querySelectorAll('[data-step]');
stepButtons.forEach((button) => {
  button.addEventListener('click', () => {
    guests = Math.min(10, Math.max(1, guests + Number(button.dataset.step)));
    guestsOutput.value = guests;
    stepButtons[0].disabled = guests === 1;
    stepButtons[1].disabled = guests === 10;
  });
});

function showError(input, message) {
  document.getElementById(`${input.id}-error`).textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

function checkName() {
  const message = nameInput.value.trim() ? '' : 'Add a name for the booking.';
  showError(nameInput, message);
  return !message;
}

function checkPhone() {
  const message = phoneInput.value.replace(/\D/g, '').length >= 7 ? '' : 'Add a phone number we can call.';
  showError(phoneInput, message);
  return !message;
}

function checkDate() {
  let message = '';
  if (!dateInput.value) message = 'Pick a date.';
  else if (dateInput.value < today) message = 'That date has passed. Pick a later one.';
  else if (new Date(`${dateInput.value}T00:00`).getDay() === 1) message = 'We are closed on Mondays. Pick another day.';
  else if (settings.closed?.[dateInput.value]) message = 'We are closed on that day. Pick another one.';
  else if (!timeSelect.value) message = 'We are full on that day. Pick another one.';
  showError(dateInput, message);
  return !message;
}

nameInput.addEventListener('input', () => nameInput.hasAttribute('aria-invalid') && checkName());
phoneInput.addEventListener('input', () => phoneInput.hasAttribute('aria-invalid') && checkPhone());
dateInput.addEventListener('change', () => { if (!timeSelect.value) timeSelect.value = '20:00'; if (checkDate()) loadDay(); });

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  result.textContent = '';

  const nameOk = checkName();
  const phoneOk = checkPhone();
  const dateOk = checkDate();
  if (!nameOk) return nameInput.focus();
  if (!phoneOk) return phoneInput.focus();
  if (!dateOk) return dateInput.focus();

  const button = form.querySelector('[type=submit]');
  button.disabled = true;
  const day = dateInput.value;
  const time = timeSelect.value;
  const booking = { name: nameInput.value.trim(), phone: phoneInput.value.trim(), guests, time, at: NOW };
  if (form.note.value.trim()) booking.note = form.note.value.trim();

  // Somebody can take the same table in this second. Then the save is refused, and we try the next one.
  let saved = false;
  let full = false;
  for (let tries = 0; tries < 4 && !saved && !full; tries++) {
    await loadDay();
    const table = freeTable(time);
    full = !table;
    if (!full) saved = await send({ [`taken/${day}/${time}/${table}`]: true, [`bookings/${day}/${crypto.randomUUID()}`]: { ...booking, table } }).then(() => true, () => false);
  }
  button.disabled = false;

  if (!saved) {
    result.textContent = full ? 'That time has just filled up. Pick another one.' : 'The booking was not saved. Check your connection and try again.';
    return;
  }
  const date = new Date(`${day}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const people = guests === 1 ? '1 guest' : `${guests} guests`;
  const label = [...timeSelect.options].find((option) => option.value === time).text.replace(/,.*/, '');
  form.reset();
  timeSelect.value = '20:00';
  result.textContent = `Booked: ${booking.name}, ${people}, ${date} at ${label}. The table is yours for two hours.`
    + (settings.phone ? ` To change it, call ${settings.phone}.` : '');
});
