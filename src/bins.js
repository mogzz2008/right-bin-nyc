// The five destinations a NYC resident can choose from, as DSNY defines them.
export const BINS = {
  mgp: {
    id: 'mgp',
    name: 'Metal, Glass, Plastic & Cartons',
    short: 'Blue recycling',
    color: '#1f6fd1',
    how: 'Labeled bin with a secure lid, or a CLEAR bag. Empty and rinse containers.',
    source: 'mgp',
  },
  paper: {
    id: 'paper',
    name: 'Mixed Paper & Cardboard',
    short: 'Green recycling',
    color: '#1d8a4a',
    how: 'Labeled bin or CLEAR bag. Flatten and tie cardboard with twine next to it.',
    source: 'paper',
  },
  compost: {
    id: 'compost',
    name: 'Curbside Composting',
    short: 'Brown compost',
    color: '#8a5a2b',
    how: 'Brown bin or labeled bin (55 gal max) with a secure lid. Picked up weekly on your recycling day.',
    source: 'compost',
  },
  trash: {
    id: 'trash',
    name: 'Trash',
    short: 'Trash',
    color: '#4a4f57',
    how: 'Regular trash collection.',
    source: 'mgp',
  },
  special: {
    id: 'special',
    name: 'Special drop-off only',
    short: 'Drop-off',
    color: '#c0392b',
    how: 'Never curbside. Store take-back, DSNY Special Waste Drop-Off site, or a SAFE Disposal event.',
    source: 'batteries',
  },
};

export const BIN_IDS = Object.keys(BINS);

// Every rule in items.js cites one of these official DSNY pages (checked Nov 27, 2026).
export const SOURCES = {
  mgp: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/metal-glass-plastic-cartons.page',
  paper: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/mixed-paper-cardboard.page',
  compost: 'https://www.nyc.gov/site/dsny/collection/residents/curbside-composting.page',
  recycling: 'https://www.nyc.gov/site/dsny/collection/residents/recycling.page',
  batteries: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/batteries.page',
  electronics: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/electronics.page',
  textiles: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/clothing-household-fabrics-accessories.page',
  bulbs: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/light-bulbs.page',
  harmful: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/harmful-household-products.page',
  medical: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/medical-waste.page',
  oil: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/oil-grease.page',
  furniture: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/furniture-mattresses.page',
  ink: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/ink-and-toner-cartridges.page',
  appliances: 'https://www.nyc.gov/site/dsny/collection/get-rid-of/appliances.page',
  tonnage: 'https://data.cityofnewyork.us/City-Government/DSNY-Monthly-Tonnage-Data/ebb7-mvp5',
};
