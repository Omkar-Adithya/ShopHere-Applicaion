export interface SeedCategoryInput {
  name: string;
  slug: string;
  description: string;
  image: string;
}

export interface SeedProductInput {
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  categorySlug: string;
  brand: string;
  images: string[];
  stock: number;
  ratings: number;
  numReviews: number;
  reviews: Array<{
    user: string;
    name: string;
    rating: number;
    comment: string;
    createdAt: string;
  }>;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  soldCount: number;
}

export const SEED_CATEGORIES: SeedCategoryInput[] = [
  {
    name: 'Audio & Acoustics',
    slug: 'audio-acoustics',
    description: 'Studio headphones, wireless monitors, and precision acoustic hardware.',
    image: '/src/assets/images/product_wireless_headphones_1797249614259.jpg',
  },
  {
    name: 'Timepieces',
    slug: 'timepieces',
    description: 'Sapphire crystal chronographs and minimalist mechanical wristwatches.',
    image: '/src/assets/images/product_chronograph_watch_1797249615021.jpg',
  },
  {
    name: 'Home & Kitchen',
    slug: 'home-kitchen',
    description: 'Precision coffee kettles, ceramics, and warm architectural lighting.',
    image: '/src/assets/images/product_espresso_kettle_1797249613897.jpg',
  },
  {
    name: 'Travel & Carry',
    slug: 'travel-carry',
    description: 'Full-grain leather weekenders, modular packs, and insulated vessels.',
    image: '/src/assets/images/product_leather_weekender_1797249616501.jpg',
  },
  {
    name: 'Workspace & Tech',
    slug: 'workspace-tech',
    description: 'Machined aluminum keyboards, Thunderbolt hubs, and desk essentials.',
    image: '/src/assets/images/product_mechanical_keyboard_1797249616328.jpg',
  },
];

export const SEED_PRODUCTS: SeedProductInput[] = [
  {
    name: 'Aether Studio ANC Wireless Headphones',
    description:
      'Engineered with custom 40mm beryllium-coated drivers, adaptive hybrid noise cancellation, and memory-foam lambskin ear cushions for 45 hours of balanced studio reference listening.',
    price: 349,
    discountPrice: 289,
    categorySlug: 'audio-acoustics',
    brand: 'Aether Acoustics',
    images: [
      '/src/assets/images/product_wireless_headphones_1797249614259.jpg',
      '/images/products/desktop-speaker.svg',
    ],
    stock: 24,
    ratings: 4.9,
    numReviews: 2,
    reviews: [
      {
        user: '000000000000000000000001',
        name: 'Elena Vance',
        rating: 5,
        comment: 'Remarkable clarity across mids and highs, and zero clamping fatigue on long flights.',
        createdAt: '2026-10-14T09:15:00.000Z',
      },
      {
        user: '000000000000000000000002',
        name: 'Marcus Sterling',
        rating: 5,
        comment: 'Midnight matte finish looks extraordinary and battery easily lasts a full work week.',
        createdAt: '2026-11-02T14:30:00.000Z',
      },
    ],
    isFeatured: true,
    isTrending: true,
    isBestSeller: true,
    soldCount: 184,
  },
  {
    name: 'Aeterna Cobalt Dial Chronograph',
    description:
      'Brushed 316L stainless steel 40mm case housing a Swiss-calibrated quartz chronograph movement beneath a domed anti-reflective sapphire crystal. Water-resistant to 100 meters.',
    price: 495,
    discountPrice: 425,
    categorySlug: 'timepieces',
    brand: 'Aeterna Horology',
    images: [
      '/src/assets/images/product_chronograph_watch_1797249615021.jpg',
      '/src/assets/images/hero_shophere_lifestyle_1797249613743.jpg',
    ],
    stock: 15,
    ratings: 4.8,
    numReviews: 2,
    reviews: [
      {
        user: '000000000000000000000003',
        name: 'Julian Mercer',
        rating: 5,
        comment: 'Sunburst cobalt dial catches natural light subtly without feeling flashy.',
        createdAt: '2026-09-21T16:40:00.000Z',
      },
      {
        user: '000000000000000000000004',
        name: 'Nadia Patel',
        rating: 5,
        comment: 'Crisp pusher action and solidly milled bracelet links.',
        createdAt: '2026-10-28T11:20:00.000Z',
      },
    ],
    isFeatured: true,
    isTrending: false,
    isBestSeller: true,
    soldCount: 132,
  },
  {
    name: 'Nordic Pour-Over Gooseneck Kettle',
    description:
      'Variable-temperature electric kettle with 1-degree PID stability, counterbalanced American walnut handle, and precision-tapered spout for controlled bloom and extraction.',
    price: 189,
    discountPrice: 159,
    categorySlug: 'home-kitchen',
    brand: 'Kanso Home',
    images: [
      '/src/assets/images/product_espresso_kettle_1797249613897.jpg',
      '/images/products/ceramic-set.svg',
    ],
    stock: 31,
    ratings: 4.7,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000005',
        name: 'Hannah Lindqvist',
        rating: 5,
        comment: 'Heats fast, pours silently, and anchors our morning coffee bar.',
        createdAt: '2026-11-11T08:05:00.000Z',
      },
    ],
    isFeatured: true,
    isTrending: true,
    isBestSeller: false,
    soldCount: 118,
  },
  {
    name: 'Verona Full-Grain Leather Weekender',
    description:
      'Vegetable-tanned Italian cowhide duffel sized for overhead cabins, featuring solid matte-black brass hardware, padded 16-inch laptop sleeve, and detachable shoulder strap.',
    price: 380,
    discountPrice: 329,
    categorySlug: 'travel-carry',
    brand: 'Atelier Verona',
    images: [
      '/src/assets/images/product_leather_weekender_1797249616501.jpg',
      '/images/products/commuter-pack.svg',
    ],
    stock: 12,
    ratings: 4.9,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000006',
        name: 'David Chen',
        rating: 5,
        comment: 'Rich leather aroma right out of the dust bag. Fits 4 days of clothing effortlessly.',
        createdAt: '2026-10-05T19:12:00.000Z',
      },
    ],
    isFeatured: true,
    isTrending: false,
    isBestSeller: true,
    soldCount: 95,
  },
  {
    name: 'Keystone 75% CNC Mechanical Keyboard',
    description:
      'Gasket-mounted 6063 aluminum chassis with hot-swappable tactile switches, double-shot PBT slate and cobalt keycaps, QMK/VIA programmability, and coiled aviator cable.',
    price: 245,
    discountPrice: 215,
    categorySlug: 'workspace-tech',
    brand: 'Keystone Lab',
    images: [
      '/src/assets/images/product_mechanical_keyboard_1797249616328.jpg',
      '/images/products/usb-hub-dock.svg',
    ],
    stock: 28,
    ratings: 4.8,
    numReviews: 2,
    reviews: [
      {
        user: '000000000000000000000007',
        name: 'Arjun Mehta',
        rating: 5,
        comment: 'Deep, muted thock with zero spring ping. Easily the best 75% board in this bracket.',
        createdAt: '2026-11-18T12:45:00.000Z',
      },
      {
        user: '000000000000000000000008',
        name: 'Claire Dubois',
        rating: 4.5,
        comment: 'Heavy CNC frame stays planted on the desk mat.',
        createdAt: '2026-11-29T10:00:00.000Z',
      },
    ],
    isFeatured: true,
    isTrending: true,
    isBestSeller: true,
    soldCount: 210,
  },
  {
    name: 'Kino Anodized Reference Desk Speaker',
    description:
      '360-degree omnidirectional acoustic waveguide inside a bead-blasted aluminum cylinder. Supports lossless Wi-Fi AirPlay, Bluetooth 5.3, and USB-C DAC input.',
    price: 279,
    discountPrice: 239,
    categorySlug: 'audio-acoustics',
    brand: 'Kino Sound',
    images: [
      '/images/products/desktop-speaker.svg',
      '/src/assets/images/hero_shophere_lifestyle_1797249613743.jpg',
    ],
    stock: 19,
    ratings: 4.6,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000009',
        name: 'Lucas Meyer',
        rating: 4.6,
        comment: 'Clean low-end punch in a footprint smaller than a coffee mug.',
        createdAt: '2026-11-22T15:30:00.000Z',
      },
    ],
    isFeatured: false,
    isTrending: true,
    isBestSeller: false,
    soldCount: 78,
  },
  {
    name: 'Lumen Cantilever Task Lamp',
    description:
      'High-CRI (97+) architectural LED desk luminaire with stepless warm-to-daylight dimming, weighted steel base, and glare-free asymmetric optical diffuser.',
    price: 165,
    discountPrice: 139,
    categorySlug: 'home-kitchen',
    brand: 'Lumen Studio',
    images: ['/images/products/desk-lamp.svg'],
    stock: 22,
    ratings: 4.7,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000010',
        name: 'Sofia Rossi',
        rating: 4.7,
        comment: 'Eliminates monitor glare completely during late-night design sessions.',
        createdAt: '2026-10-30T21:10:00.000Z',
      },
    ],
    isFeatured: false,
    isTrending: true,
    isBestSeller: false,
    soldCount: 64,
  },
  {
    name: 'Vanguard Double-Wall Titanium Flask',
    description:
      'Ultralight grade-1 titanium vacuum bottle that preserves cold drinks for 24 hours and hot espresso for 12 hours without metallic aftertaste.',
    price: 68,
    discountPrice: 54,
    categorySlug: 'travel-carry',
    brand: 'Vanguard Gear',
    images: ['/images/products/titanium-flask.svg'],
    stock: 46,
    ratings: 4.5,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000011',
        name: 'Noah Kim',
        rating: 4.5,
        comment: 'Featherlight in a daily sling and indestructible.',
        createdAt: '2026-11-05T07:50:00.000Z',
      },
    ],
    isFeatured: false,
    isTrending: false,
    isBestSeller: true,
    soldCount: 156,
  },
  {
    name: 'Nomad Weatherproof 24L Commuter Pack',
    description:
      '1680D ballistic Cordura shell with Aquaguard YKK zippers, suspended 16-inch laptop compartment, and magnetic quick-access tech organizer.',
    price: 210,
    discountPrice: 179,
    categorySlug: 'travel-carry',
    brand: 'Nomad Works',
    images: ['/images/products/commuter-pack.svg'],
    stock: 17,
    ratings: 4.8,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000012',
        name: 'Priya Nair',
        rating: 4.8,
        comment: 'Stands upright on its own and stayed completely dry in heavy rain.',
        createdAt: '2026-11-14T18:20:00.000Z',
      },
    ],
    isFeatured: true,
    isTrending: false,
    isBestSeller: false,
    soldCount: 89,
  },
  {
    name: 'Kanso Matte Stoneware Espresso Set',
    description:
      'Wheel-thrown high-fire stoneware vessels (set of 4 cups & saucers) with satin alabaster exterior glaze and heat-retaining thick bases.',
    price: 74,
    categorySlug: 'home-kitchen',
    brand: 'Kanso Home',
    images: [
      '/images/products/ceramic-set.svg',
      '/src/assets/images/product_espresso_kettle_1797249613897.jpg',
    ],
    stock: 34,
    ratings: 4.6,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000013',
        name: 'Owen Brooks',
        rating: 4.6,
        comment: 'Balanced weight in the hand and dishwasher safe without crazing.',
        createdAt: '2026-10-19T13:05:00.000Z',
      },
    ],
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    soldCount: 52,
  },
  {
    name: 'Arc Thunderbolt 4 Pro Desktop Dock',
    description:
      '14-port precision machined aluminum hub delivering 96W host charging, dual 4K 60Hz display output, 2.5GbE Ethernet, and UHS-II SD card reader.',
    price: 299,
    discountPrice: 259,
    categorySlug: 'workspace-tech',
    brand: 'Arc Systems',
    images: ['/images/products/usb-hub-dock.svg'],
    stock: 21,
    ratings: 4.9,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000014',
        name: 'Daniel Park',
        rating: 4.9,
        comment: 'Single cable desk setup finally works reliably with dual studio monitors.',
        createdAt: '2026-11-25T10:15:00.000Z',
      },
    ],
    isFeatured: false,
    isTrending: true,
    isBestSeller: false,
    soldCount: 109,
  },
  {
    name: 'Meridian Minimalist Field Watch',
    description:
      'Slim 38mm brushed titanium field timepiece with luminous indices, sapphire glass, and quick-release Italian calfskin strap.',
    price: 260,
    discountPrice: 225,
    categorySlug: 'timepieces',
    brand: 'Aeterna Horology',
    images: [
      '/src/assets/images/hero_shophere_lifestyle_1797249613743.jpg',
      '/src/assets/images/product_chronograph_watch_1797249615021.jpg',
    ],
    stock: 9,
    ratings: 4.7,
    numReviews: 1,
    reviews: [
      {
        user: '000000000000000000000015',
        name: 'Grace Turner',
        rating: 4.7,
        comment: 'Understated profile that slides effortlessly under a dress cuff.',
        createdAt: '2026-12-01T09:40:00.000Z',
      },
    ],
    isFeatured: false,
    isTrending: false,
    isBestSeller: false,
    soldCount: 41,
  },
];
