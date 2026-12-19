// Shared static data. Owned by the lead; Systems may tune numbers, not ids or shape.
window.TW = window.TW || {};
TW.DATA = {
  // Each district is its own 4-step chain. All open districts run at once and share one coin total.
  districts: [
    { id: 'toytown', name: 'Toy Town',       color: '#EF7B6C', cost: 0,    stars: 0, twist: null },
    { id: 'harbor',  name: 'Sugar Harbor',   color: '#E77FA3', cost: 2.5e6, stars: 0, twist: 'ferry' },
    { id: 'jungle', name: 'Chocolate Jungle', color: '#4FAE6A', cost: 1.5e8, stars: 1, twist: 'starfall' },
    { id: 'canyon', name: 'Robot Canyon', color: '#E0653A', cost: 3e11, stars: 5, twist: null },
    { id: 'carnival', name: 'Monster Carnival', color: '#F08A24', cost: 6e14, stars: 100, twist: null },
    { id: 'space', name: 'Space Station', color: '#4C7DF0', cost: 5.1e18, stars: 5000, twist: null }
  ],
  // Each station consumes `need` units of the previous station's good per unit it makes (first of a chain needs nothing).
  // Rule for every chain: you must be able to see each good inside the next one.
  // The Gift Shop keeps the id 'music' from its Music Studio days, so existing saves still load.
  stations: [
    { id: 'wood',    district: 'toytown', name: 'Grove',          good: 'Logs',          color: '#E39B5B', need: 0, cycle: 1.0, baseOut: 1,  price: 1,    baseCost: 10,     growth: 1.16, helper: { name: 'Moss',  cost: 400 } },
    { id: 'plank',   district: 'toytown', name: 'Sawmill',        good: 'Planks',        color: '#F2C14E', need: 2, cycle: 1.3, baseOut: 14, price: 6,    baseCost: 6000,   growth: 1.17, helper: { name: 'Pip',   cost: 4000 } },
    { id: 'toy',     district: 'toytown', name: 'Toy Bench',      good: 'Toys',          color: '#EF7B6C', need: 2, cycle: 1.6, baseOut: 8, price: 36,   baseCost: 24000,  growth: 1.12, helper: { name: 'Juno',  cost: 45000 } },
    { id: 'music',   district: 'toytown', name: 'Gift Shop',      good: 'Gifts',         color: '#6C8AE4', need: 2, cycle: 2.0, baseOut: 12,  price: 220,  baseCost: 300000, growth: 1.10, helper: { name: 'Otto',  cost: 7e5 } },
    { id: 'berry',   district: 'harbor',  name: 'Berry Patch',    good: 'Berries',       color: '#D9547C', need: 0, cycle: 1.0, baseOut: 20, price: 60,   baseCost: 3e5,    growth: 1.17, helper: { name: 'Clover', cost: 1.7e6 } },
    { id: 'jam',     district: 'harbor',  name: 'Jam Kitchen',    good: 'Jam',           color: '#B86BC2', need: 2, cycle: 1.3, baseOut: 96, price: 380,  baseCost: 6.7e6,    growth: 1.17, helper: { name: 'Basil', cost: 3.1e6 } },
    { id: 'pastry',  district: 'harbor',  name: 'Bakery',        good: 'Jam Sponges',  color: '#EBA353', need: 2, cycle: 1.6, baseOut: 76, price: 2300, baseCost: 6.1e6,  growth: 1.14, helper: { name: 'Nell',  cost: 1.9e7 } },
    { id: 'cake',    district: 'harbor',  name: 'Cake Pier',     good: 'Layer Cakes',  color: '#53B7B0', need: 2, cycle: 2.0, baseOut: 65,  price: 14000, baseCost: 1.8e8,   growth: 1.15, helper: { name: 'Captain Finn', cost: 9.3e7 } },
    { id: 'cocoa', district: 'jungle', name: 'Cocoa Grove', good: 'Cocoa Beans', color: '#D98A3D', need: 0, cycle: 1.1, baseOut: 24, price: 9000, baseCost: 3.5e7,    growth: 1.22, helper: { name: 'Kiko',  cost: 8.6e7 } },
    { id: 'choc', district: 'jungle', name: 'Chocolate Mill', good: 'Chocolate Bars', color: '#8A5238', need: 2, cycle: 1.4, baseOut: 136, price: 56000, baseCost: 9.5e8,   growth: 1.18, helper: { name: 'Bram',  cost: 2e8 } },
    { id: 'bonbon', district: 'jungle', name: 'Bonbon Kitchen', good: 'Bonbons', color: '#E5679A', need: 2, cycle: 1.7, baseOut: 78, price: 3.4e5, baseCost: 9.4e9,   growth: 1.14, helper: { name: 'Suki',  cost: 1.4e9 } },
    { id: 'box', district: 'jungle', name: 'Box Boutique', good: 'Bonbon Boxes', color: '#2FA58E', need: 2, cycle: 2.1, baseOut: 88,  price: 2.1e6, baseCost: 1.5e10, growth: 1.11, helper: { name: 'Coco', cost: 6.1e10 } },
    { id: 'ore', district: 'canyon', name: 'Ore Mine', good: 'Ore', color: '#C9683F', need: 0, cycle: 1.1, baseOut: 28, price: 1.5e6, baseCost: 4.8e10, growth: 1.22, helper: { name: 'Dusty', cost: 1.1e11 } },
    { id: 'bar', district: 'canyon', name: 'Smelter', good: 'Metal Bars', color: '#E8973A', need: 2, cycle: 1.4, baseOut: 150, price: 9.3e6, baseCost: 1.3e12, growth: 1.18, helper: { name: 'Ember', cost: 2.7e11 } },
    { id: 'gear', district: 'canyon', name: 'Gear Works', good: 'Gears', color: '#3E9CB5', need: 2, cycle: 1.7, baseOut: 86, price: 5.7e7, baseCost: 1.3e13, growth: 1.14, helper: { name: 'Cog', cost: 1.9e12 } },
    { id: 'robot', district: 'canyon', name: 'Robot Factory', good: 'Robots', color: '#6A7FD6', need: 2, cycle: 2.1, baseOut: 96, price: 3.5e8, baseCost: 2.1e13, growth: 1.11, helper: { name: 'Bolt', cost: 8e13 } },
    { id: 'pumpkin', district: 'carnival', name: 'Pumpkin Patch', good: 'Pumpkins', color: '#F08A24', need: 0, cycle: 1.1, baseOut: 32, price: 2.5e8, baseCost: 2e14, growth: 1.22, helper: { name: 'Hazel', cost: 4.6e14 } },
    { id: 'jack', district: 'carnival', name: 'Carving Tent', good: 'Jack-o’-lanterns', color: '#E5B93C', need: 2, cycle: 1.4, baseOut: 165, price: 1.6e9, baseCost: 5.4e15, growth: 1.18, helper: { name: 'Fang', cost: 1.1e15 } },
    { id: 'mask', district: 'carnival', name: 'Mask Maker', good: 'Spooky Masks', color: '#4FB87A', need: 2, cycle: 1.7, baseOut: 94, price: 9.6e9, baseCost: 5.4e16, growth: 1.14, helper: { name: 'Boo', cost: 8e15 } },
    { id: 'costume', district: 'carnival', name: 'Costume Coach', good: 'Monster Costumes', color: '#D65A8E', need: 2, cycle: 2.1, baseOut: 105, price: 5.9e10, baseCost: 8.8e16, growth: 1.11, helper: { name: 'Stitch', cost: 3.4e17 } },
    { id: 'rock', district: 'space', name: 'Moon Quarry', good: 'Moon Rocks', color: '#8E9BB8', need: 0, cycle: 1.1, baseOut: 36, price: 4.2e10, baseCost: 6.8e17, growth: 1.22, helper: { name: 'Luna', cost: 1.6e18 } },
    { id: 'fuel', district: 'space', name: 'Fuel Lab', good: 'Rocket Fuel', color: '#35B98F', need: 2, cycle: 1.4, baseOut: 180, price: 2.7e11, baseCost: 1.8e19, growth: 1.18, helper: { name: 'Zip', cost: 3.8e18 } },
    { id: 'rocket', district: 'space', name: 'Rocket Works', good: 'Rockets', color: '#EE6352', need: 2, cycle: 1.7, baseOut: 103, price: 1.6e12, baseCost: 1.8e20, growth: 1.14, helper: { name: 'Orbit', cost: 2.7e19 } },
    { id: 'fleet', district: 'space', name: 'Launch Pad', good: 'Rocket Fleets', color: '#F2B632', need: 2, cycle: 2.1, baseOut: 115, price: 1e13, baseCost: 3e20, growth: 1.11, helper: { name: 'Commander Nova', cost: 1.2e21 } }
  ],
  neighborBonus: 6, // each newly opened district multiplies the sale value of all earlier districts
  milestones: [10, 25, 50, 100, 150, 200, 300], // each reached doubles that station's output
  tap: {
    push: 0.2,                        // share of a cycle each tap adds
    streak: { perTap: 0.1, max: 1.5, hold: 1.5 }, // rapid taps raise push power x1 -> x1.5; fades after `hold` seconds without a tap
    gloves: { baseCost: 50, growth: 4, perLevel: 0.1, max: 8 } // upgrade: +10% tap power per level
  },
  ferry: { interval: 60, stay: 20, mult: 1.5 },               // while docked, all harbor goods sell for x1.5
  starfall: { interval: 7, life: 5, glowPer: 0.1, glowMax: 10, glowHold: 20 }, // each caught golden butterfly: +10% jungle output, stacks, then fades
  boost: { mult: 3, duration: 15, cooldown: 60 },
  orders: { firstDelay: 45, interval: 75, duration: 60 },
  offline: { capHours: 8, rate: 0.5 },
  franchise: { unlockEarned: 1e10 } // stars = floor(sqrt(runEarned / unlockEarned))
};
