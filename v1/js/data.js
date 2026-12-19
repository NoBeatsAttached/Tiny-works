// Shared static data. Owned by the lead; Systems may tune numbers, not ids or shape.
window.TW = window.TW || {};
TW.DATA = {
  // Each station consumes `need` units of the previous station's good per unit it makes.
  stations: [
    { id: 'wood',   name: 'Grove',        good: 'Logs',        color: '#E39B5B', need: 0, cycle: 1.0, baseOut: 1,  price: 1,   baseCost: 10,    growth: 1.18, helper: { name: 'Moss',  cost: 300 } },
    { id: 'plank',  name: 'Sawmill',      good: 'Planks',      color: '#F2C14E', need: 2, cycle: 1.6, baseOut: 10, price: 6,   baseCost: 7500,   growth: 1.19, helper: { name: 'Pip',   cost: 6000 } },
    { id: 'toy',    name: 'Toy Bench',    good: 'Toys',        color: '#EF7B6C', need: 2, cycle: 2.4, baseOut: 11, price: 36,  baseCost: 42000,  growth: 1.18, helper: { name: 'Juno',  cost: 80000 } },
    { id: 'music',  name: 'Music Studio', good: 'Music Boxes', color: '#6C8AE4', need: 2, cycle: 3.6, baseOut: 8,  price: 220, baseCost: 175000, growth: 1.14, helper: { name: 'Otto',  cost: 1200000 } }
  ],
  milestones: [10, 25, 50, 100, 150, 200, 300], // each reached doubles that station's output
  boost: { mult: 3, duration: 15, cooldown: 60 },
  orders: { firstDelay: 45, interval: 75, duration: 60 },
  offline: { capHours: 8, rate: 0.5 },
  franchise: { unlockEarned: 2.5e7 } // stars = floor(sqrt(runEarned / unlockEarned))
};
