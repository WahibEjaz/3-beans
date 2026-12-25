// What the demo account sees. Dates count from today.
const day = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  if (date.getDay() === 1) date.setDate(date.getDate() + 1); // never a Monday
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export const sample = () => ({
  bookings: {
    [day(0)]: {
      a: { name: 'Hira Aslam', phone: '0300 555 0101', guests: 4, time: '19:30', table: '1', note: 'One of us does not eat egg' },
      b: { name: 'Daniyal Shah', phone: '0300 555 0102', guests: 2, time: '20:00', table: '2' },
      c: { name: 'Mahnoor Tariq', phone: '0300 555 0103', guests: 6, time: '13:00', table: '1', note: 'Birthday' },
    },
    [day(3)]: { d: { name: 'Omar Farooq', phone: '0300 555 0104', guests: 3, time: '20:30', table: '1' } },
  },
  taken: {},
  settings: { tables: 8, phone: '0300 555 0100' },
});
