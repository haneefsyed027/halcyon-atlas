'use strict';
/**
 * Site content: brand details, destinations and packages.
 * Kept in one place so pages, the enquiry form and server-side validation
 * all share the same source of truth.
 */

const brand = {
  name: 'Halcyon Atlas',
  tagline: 'Unhurried journeys to extraordinary places.',
  email: 'hello@halcyonatlas.travel',
  // 020 7946 0xxx is an Ofcom range reserved for fictional use.
  phone: '+44 20 7946 0321',
  phoneHref: '+442079460321',
  address: 'Marylebone, London',
  hours: 'Mon – Sat, 9am – 7pm GMT',
};

/** Builds an Unsplash CDN URL for a given photo id and width. */
function unsplash(id, width, quality = 72) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=${quality}`;
}

const images = {
  hero: {
    id: '1506905925346-21bda4d32df4',
    alt: 'Snow-capped alpine peaks rising above a sea of clouds at sunset',
  },
  planning: {
    id: '1488646953014-85cb44e25828',
    alt: 'A traveller’s map spread on a table with a camera, field notebook and backpack',
  },
  lakeBoat: {
    id: '1476514525535-07fb3b4ae5f1',
    alt: 'The bow of a wooden boat on a still turquoise mountain lake framed by rocky peaks',
  },
  traveller: {
    id: '1503220317375-aaad61436b1b',
    alt: 'A traveller with an orange backpack looking out over a misty mountain lake',
  },
  resort: {
    id: '1520250497591-112f2f40a3f4',
    alt: 'A tranquil resort pool surrounded by palms and thatched villas beneath green mountains',
  },
  road: {
    id: '1500530855697-b586d89ba3ee',
    alt: 'An empty desert road winding through red sandstone formations toward a distant peak',
  },
  balloons: {
    id: '1530789253388-582c481c54b0',
    alt: 'Two travellers watching hot-air balloons drift over the valleys of Cappadocia at dawn',
  },
  tanahLot: {
    id: '1518548419970-58e3b4079ab2',
    alt: 'Tanah Lot sea temple in Bali silhouetted against a golden sunset',
  },
};

const destinations = [
  {
    slug: 'santorini',
    name: 'Santorini',
    country: 'Greece',
    region: 'europe',
    image: '1570077188670-e3a8d69ac5ff',
    alt: 'Whitewashed cliffside houses of Oia, Santorini, glowing at sunset above the Aegean Sea',
    tagline: 'Caldera light & Cycladic calm',
    description:
      'Sunsets over the caldera, private catamaran days to hidden coves, and cliff-edge suites carved into volcanic rock.',
    bestTime: 'May – Jun · Sep – Oct',
    idealFor: 'Couples, slow summers',
  },
  {
    slug: 'kyoto',
    name: 'Kyoto',
    country: 'Japan',
    region: 'asia',
    image: '1493976040374-85c8e12f0c0e',
    alt: 'Traditional wooden street in Kyoto’s Higashiyama district at dusk with the Yasaka Pagoda beyond',
    tagline: 'Temples, tea & quiet ritual',
    description:
      'Dawn walks through vermilion torii, a private tea ceremony with a fifth-generation master, and ryokan evenings of kaiseki and cedar baths.',
    bestTime: 'Mar – May · Oct – Nov',
    idealFor: 'Culture seekers, food lovers',
  },
  {
    slug: 'maldives',
    name: 'The Maldives',
    country: 'Indian Ocean',
    region: 'islands',
    image: '1514282401047-d79a71a590e8',
    alt: 'Aerial view of overwater villas linked by a winding boardwalk over a turquoise Maldivian lagoon',
    tagline: 'Barefoot luxury on the equator',
    description:
      'Overwater villas above glassy lagoons, house reefs alive with manta rays, and sandbank dinners lit only by the stars.',
    bestTime: 'Nov – Apr',
    idealFor: 'Honeymoons, total rest',
  },
  {
    slug: 'serengeti',
    name: 'Serengeti',
    country: 'Tanzania',
    region: 'africa',
    image: '1516426122078-c23e76319801',
    alt: 'Safari vehicle crossing golden savanna grass beneath a setting sun in the Serengeti',
    tagline: 'Following the Great Migration',
    description:
      'Track the migration with expert guides, sleep under canvas in intimate tented camps, and toast the plains as the sun goes down.',
    bestTime: 'Jun – Oct · Jan – Feb',
    idealFor: 'Wildlife, families',
  },
  {
    slug: 'iceland',
    name: 'South Coast',
    country: 'Iceland',
    region: 'europe',
    image: '1504829857797-ddff29c27927',
    alt: 'Jagged Vestrahorn mountain rising behind black sand dunes and tidal pools in southeast Iceland',
    tagline: 'Fire, ice & endless light',
    description:
      'Black-sand coastlines, glacier lagoons and geothermal springs, explored by super-jeep with a private naturalist guide.',
    bestTime: 'Jun – Aug · Sep – Mar for aurora',
    idealFor: 'Adventurers, photographers',
  },
  {
    slug: 'machu-picchu',
    name: 'Machu Picchu',
    country: 'Peru',
    region: 'americas',
    image: '1526392060635-9d6019884377',
    alt: 'Ancient Inca citadel of Machu Picchu beneath Huayna Picchu, wrapped in drifting cloud',
    tagline: 'The lost city in the clouds',
    description:
      'Ride the train through the Sacred Valley, then explore the citadel at first light before the crowds arrive.',
    bestTime: 'Apr – Oct',
    idealFor: 'History, gentle trekking',
  },
  {
    slug: 'bali',
    name: 'Bali',
    country: 'Indonesia',
    region: 'islands',
    image: '1537996194471-e657df975ab4',
    alt: 'Pura Ulun Danu Bratan water temple reflected in the still waters of Lake Bratan, Bali',
    tagline: 'Island of a thousand temples',
    description:
      'Jungle villas above the Ayung River, rice-terrace walks at sunrise, and Balinese healing rituals rooted in centuries of tradition.',
    bestTime: 'Apr – Oct',
    idealFor: 'Wellness, culture',
  },
  {
    slug: 'venice',
    name: 'Venice',
    country: 'Italy',
    region: 'europe',
    image: '1523906834658-6e24ef2386f9',
    alt: 'Gondola gliding along the Grand Canal toward the Rialto Bridge in Venice',
    tagline: 'Palazzos, canals & candlelight',
    description:
      'Private palazzo tours after closing, glassblowing on Murano with a master artisan, and a water taxi to dinner on a quiet lagoon island.',
    bestTime: 'Apr – Jun · Sep – Oct',
    idealFor: 'Art lovers, city breaks',
  },
  {
    slug: 'dolomites',
    name: 'The Dolomites',
    country: 'Italy',
    region: 'europe',
    image: '1501785888041-af3ef285b470',
    alt: 'Wooden rowing boat on the emerald water of Lago di Braies beneath the limestone peaks of the Dolomites',
    tagline: 'Alpine lakes & limestone spires',
    description:
      'Hut-to-hut hiking with mountain guides, emerald alpine lakes, and design-led chalets serving South Tyrolean cuisine.',
    bestTime: 'Jun – Sep · Dec – Mar',
    idealFor: 'Hikers, skiers',
  },
];

const regions = [
  { key: 'all', label: 'All' },
  { key: 'europe', label: 'Europe' },
  { key: 'asia', label: 'Asia' },
  { key: 'islands', label: 'Islands' },
  { key: 'africa', label: 'Africa' },
  { key: 'americas', label: 'Americas' },
];

const packages = [
  {
    slug: 'aegean-light',
    name: 'Aegean Light',
    route: 'Santorini · Milos · Folegandros',
    destination: 'santorini',
    style: 'Island hopping',
    nights: 9,
    priceFrom: 4950,
    image: '1533105079780-92b9be482077',
    alt: 'Whitewashed stone steps leading down between Cycladic houses to the deep blue Aegean',
    summary:
      'Three Cycladic islands by private yacht and fast ferry, from Santorini’s caldera to the lunar coves of Milos and the cliff-top quiet of Folegandros.',
    highlights: [
      'Private catamaran day with swim stops and lunch on board',
      'Caldera-view suite with plunge pool in Oia',
      'Guided sea-kayak to the Kleftiko sea caves',
      'Winery tasting among Assyrtiko vines',
    ],
  },
  {
    slug: 'the-quiet-path',
    name: 'The Quiet Path',
    route: 'Tokyo · Hakone · Kyoto',
    destination: 'kyoto',
    style: 'Culture',
    nights: 11,
    priceFrom: 7400,
    image: '1493976040374-85c8e12f0c0e',
    alt: 'Lantern-lit wooden houses lining a quiet Kyoto lane at twilight',
    summary:
      'From neon Tokyo to the hot springs of Hakone and the temples of Kyoto, travelling first class by bullet train with a private guide at every stop.',
    highlights: [
      'Private tea ceremony in a Kyoto machiya',
      'Two nights in a ryokan with in-room onsen',
      'Early-access visit to Fushimi Inari',
      'Sushi counter dinner with a Ginza master',
    ],
  },
  {
    slug: 'lagoon-retreat',
    name: 'Lagoon Retreat',
    route: 'North Malé & Baa Atolls',
    destination: 'maldives',
    style: 'Beach & wellness',
    nights: 7,
    priceFrom: 8200,
    image: '1573843981267-be1999ff37cd',
    alt: 'Thatched overwater villa on stilts above a clear turquoise lagoon in the Maldives',
    summary:
      'A week split between two private-island resorts, reached by seaplane, with snorkelling among manta rays in a UNESCO biosphere reserve.',
    highlights: [
      'Overwater villa with private pool and lagoon steps',
      'Manta ray snorkel with a marine biologist',
      'Sandbank dinner for two under the stars',
      'Daily spa ritual inspired by Dhivehi tradition',
    ],
  },
  {
    slug: 'great-migration',
    name: 'The Great Migration',
    route: 'Serengeti · Ngorongoro · Zanzibar',
    destination: 'serengeti',
    style: 'Safari',
    nights: 10,
    priceFrom: 9600,
    image: '1547471080-7cc2caa01a7e',
    alt: 'A lone acacia tree silhouetted against a fiery sunset over the African savanna',
    summary:
      'Follow the herds across the Serengeti from intimate tented camps, descend into the Ngorongoro Crater, then unwind on the white sands of Zanzibar.',
    highlights: [
      'Private safari vehicle and expert guide throughout',
      'Hot-air balloon flight over the plains at dawn',
      'Full day exploring the Ngorongoro Crater',
      'Three nights on a quiet Zanzibar beach',
    ],
  },
  {
    slug: 'under-the-aurora',
    name: 'Under the Aurora',
    route: 'Reykjavík · South Coast · Jökulsárlón',
    destination: 'iceland',
    style: 'Adventure',
    nights: 6,
    priceFrom: 4200,
    image: '1531366936337-7c912a4589a7',
    alt: 'Green and violet northern lights rippling across a starry sky above snowy hills',
    summary:
      'A winter road trip along Iceland’s south coast with a private naturalist guide, chasing the northern lights from glass-roofed lodges.',
    highlights: [
      'Super-jeep aurora hunts on clear nights',
      'Ice-cave exploration beneath Vatnajökull glacier',
      'Private geothermal lagoon session',
      'Glass-roofed lodge for in-bed aurora viewing',
    ],
  },
  {
    slug: 'indochine-odyssey',
    name: 'Indochine Odyssey',
    route: 'Hanoi · Ha Long Bay · Hội An',
    destination: 'elsewhere',
    style: 'Culture & coast',
    nights: 12,
    priceFrom: 5800,
    image: '1528127269322-539801943592',
    alt: 'Limestone karst islands rising from the calm emerald waters of Ha Long Bay at dusk',
    summary:
      'Street food in Hanoi’s Old Quarter, two nights cruising Ha Long Bay on a private junk, and lantern-lit evenings in historic Hội An.',
    highlights: [
      'Private junk cruise through Lan Ha Bay',
      'Hanoi street-food walk with a local chef',
      'Bespoke tailoring session in Hội An',
      'Cycling tour through the rice fields at dawn',
    ],
  },
];

/** Extra destination choices that are not part of the curated list. */
const otherDestinationChoices = [
  { slug: 'elsewhere', name: 'Somewhere else — let’s talk' },
  { slug: 'undecided', name: 'Not sure yet — inspire me' },
];

const destinationChoices = [
  ...destinations.map((d) => ({ slug: d.slug, name: `${d.name}, ${d.country}` })),
  ...otherDestinationChoices,
];

module.exports = {
  brand,
  images,
  destinations,
  regions,
  packages,
  destinationChoices,
  unsplash,
};
