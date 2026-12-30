// All school facts live here. Update this file when the school publishes changes.
const DATA = {
  year: 2027,
  termStart: '2027-01-04',
  pickup: '17:30',

  periods: [
    { from: '2027-01-04', to: '2027-03-12', type: 'term', name: 'Term 1' },
    { from: '2027-03-15', to: '2027-03-19', type: 'holiday', name: 'Term 1 holiday programme' },
    { from: '2027-03-22', to: '2027-05-28', type: 'term', name: 'Term 2' },
    { from: '2027-05-31', to: '2027-06-18', type: 'holiday', name: 'Term 2 holiday programme' },
    { from: '2027-06-21', to: '2027-06-25', type: 'childcare', name: 'Childcare only (no school bus)' },
    { from: '2027-06-28', to: '2027-09-03', type: 'term', name: 'Term 3' },
    { from: '2027-09-06', to: '2027-09-10', type: 'holiday', name: 'Term 3 holiday programme' },
    { from: '2027-09-13', to: '2027-11-19', type: 'term', name: 'Term 4' },
    { from: '2027-11-22', to: '2027-12-18', type: 'holiday', name: 'Term 4 holiday programme' },
    { from: '2027-12-20', to: '2027-12-31', type: 'childcare', name: 'Childcare only (no school bus)' }
  ],

  // Public holidays: Ministry of Manpower list for 2027.
  // School closures: "2027 School Terms and Closure" (updated December 2026).
  closures: {
    '2027-01-01': "New Year's Day",
    '2027-02-06': 'Chinese New Year',
    '2027-02-07': 'Chinese New Year',
    '2027-02-08': 'Chinese New Year (substitute holiday)',
    '2027-03-10': 'Hari Raya Puasa',
    '2027-03-19': 'Development Day',
    '2027-03-26': 'Good Friday',
    '2027-05-01': 'Labour Day',
    '2027-05-17': 'Hari Raya Haji',
    '2027-05-20': 'Vesak Day',
    '2027-07-16': 'Development Day',
    '2027-08-09': 'National Day',
    '2027-08-20': 'Development Day',
    '2027-09-03': "Teachers' Day",
    '2027-10-08': "Children's Day",
    '2027-10-28': 'Deepavali',
    '2027-11-15': 'K2 Graduation',
    '2027-11-29': 'Development Day',
    '2027-11-30': 'Development Day',
    '2027-12-25': 'Christmas Day'
  },

  earlyClose: {
    '2027-02-05': { time: '15:00', reason: 'Eve of Chinese New Year' },
    '2027-12-31': { time: '15:00', reason: "New Year's Eve" }
  },

  events: {
    '2027-03-13': 'Parent-teacher meeting',
    '2027-08-28': 'Parent-teacher meeting'
  },

  // Nursery timetable. Keys 1-5 are Monday to Friday.
  // A string applies every day; an object applies only to the days listed.
  timetable: [
    ['08:30', 'Breakfast', { meal: true }],
    ['09:00', { 1: 'Assembly / class meeting', 2: 'Real World (CL)', 3: 'Real World (CL)', 4: 'Real World (CL)', 5: 'Changemakers (CL)' }],
    ['09:30', { 1: 'Water Play', 2: 'Sand Play', 3: 'Bikes & Trikes', 4: 'Fun & Move', 5: 'Playground' }, { note: 'Urban Wellness' }],
    ['10:30', { 1: 'Changemakers (EL)', 2: 'Real World (EL)', 3: 'Real World, BB Math (EL)', 4: 'Real World (EL)', 5: 'Changemakers (EL)' }],
    ['11:00', { 1: 'Music Around the World', 2: 'Music Around the World', 4: 'Music Around the World', 5: 'Play Stations' }],
    ['11:30', { 1: 'Changemakers (CL)', 2: 'Play Stations', 3: 'Play Stations', 4: 'Play Stations', 5: 'Author Study' }],
    ['12:00', 'Lunch', { meal: true }],
    ['12:30', 'Library / story time'],
    ['13:00', 'Nap time'],
    ['15:00', 'Tea break', { meal: true }],
    ['15:30', { 1: 'Readers Workshop', 2: 'Theatre House', 3: 'Readers Workshop', 4: 'Maker House', 5: 'Project Time (EL & CL)' }],
    ['16:30', { 1: 'My Time', 2: 'My Time', 3: 'My Time', 4: 'My Time', 5: 'Class Reflection' }],
    ['17:30', 'Dismissal']
  ],

  // Monday lessons from "Enrichment Calendar 2027 V2". The school says dates can change.
  soccer: { day: 1, start: '16:00', end: '16:45', name: 'Soccer Stars', dates: [
    '2027-01-11', '2027-01-18', '2027-01-25',
    '2027-02-01', '2027-02-15', '2027-02-22',
    '2027-03-01', '2027-03-08', '2027-03-15', '2027-03-22', '2027-03-29',
    '2027-04-05', '2027-04-12', '2027-04-19', '2027-04-26',
    '2027-05-03', '2027-05-10', '2027-05-24', '2027-05-31',
    '2027-06-07', '2027-06-14', '2027-06-21', '2027-06-28',
    '2027-07-05', '2027-07-12', '2027-07-19', '2027-07-26',
    '2027-08-02', '2027-08-16', '2027-08-23', '2027-08-30',
    '2027-09-06', '2027-09-13', '2027-09-20', '2027-09-27',
    '2027-10-04', '2027-10-11', '2027-10-18', '2027-10-25',
    '2027-11-01', '2027-11-08', '2027-11-15', '2027-11-22',
    '2027-12-06', '2027-12-13'
  ] },

  bringNap: 'Optional for nap: child-sized pillow and blanket',
  bringWater: ['Swimwear', 'Extra set of clothes', 'Bath towel', 'Plastic bag for wet clothes']
};
