// The demo account on the desk's login page. Change DEMO to false when the site is handed over.
export const DEMO = true;

// Bookings, the menu and the settings are kept under this name in the database
export const ROOT = 'beans';
export const DATABASE = 'https://codealpha-taskmanager-default-rtdb.firebaseio.com';

// Reading and saving without a login. The rules in database.rules.json decide what is allowed.
export async function read(path) {
  const answer = await fetch(`${DATABASE}/${ROOT}/${path}.json`);
  if (!answer.ok) throw new Error(`Reading ${path}: ${answer.status}`);
  return answer.json();
}

// Saves several places at once, all of them or none
export async function send(changes) {
  const answer = await fetch(`${DATABASE}/${ROOT}.json`, { method: 'PATCH', body: JSON.stringify(changes) });
  if (!answer.ok) throw new Error(`Saving: ${answer.status}`);
}
export const NOW = { '.sv': 'timestamp' }; // the server fills in the time
