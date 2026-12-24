// 3 Beans
// Two small features: the bean tabs in the menu, and the booking form.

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

/* ---------- Booking form ---------- */

const form = document.getElementById('booking');
const nameInput = document.getElementById('name');
const dateInput = document.getElementById('date');
const timeSelect = document.getElementById('time');
const guestsOutput = document.getElementById('guests');
const result = document.getElementById('result');

// Turn a Date into the yyyy-mm-dd text that date inputs use
function toInputDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const today = toInputDate(new Date());
dateInput.min = today;

// Time slots: every half hour from 12:00 pm to 9:30 pm
for (let minutes = 12 * 60; minutes <= 21 * 60 + 30; minutes += 30) {
  const hour = Math.floor(minutes / 60);
  const label = `${hour > 12 ? hour - 12 : hour}:${minutes % 60 ? '30' : '00'} pm`;
  timeSelect.add(new Option(label, label, false, label === '8:00 pm'));
}

// Guests: between 1 and 10
let guests = 2;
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

function checkDate() {
  let message = '';
  if (!dateInput.value) message = 'Pick a date.';
  else if (dateInput.value < today) message = 'That date has passed. Pick a later one.';
  else if (new Date(`${dateInput.value}T00:00`).getDay() === 1) message = 'We are closed on Mondays. Pick another day.';
  showError(dateInput, message);
  return !message;
}

nameInput.addEventListener('input', () => nameInput.hasAttribute('aria-invalid') && checkName());
dateInput.addEventListener('change', checkDate);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  result.textContent = '';

  const nameOk = checkName();
  const dateOk = checkDate();
  if (!nameOk) return nameInput.focus();
  if (!dateOk) return dateInput.focus();

  const day = new Date(`${dateInput.value}T00:00`).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
  const people = guests === 1 ? '1 guest' : `${guests} guests`;
  result.textContent =
    `${nameInput.value.trim()}, ${people}, ${day} at ${timeSelect.value}. ` +
    'This is a demo, so nothing was sent and no table is held.';
});
