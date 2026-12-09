// The Dropzone catalog, generated from a fixed seed so every rebuild has the same products,
// variants, prices and stock (spec section 2). About 300 products and 1,500 variants.

export interface SeedVariant {
  sku: string;
  size: string;
  colour: string;
  priceCents: number;
  stock: number;
}

export interface SeedProduct {
  slug: string;
  name: string;
  description: string;
  category: string;
  variants: SeedVariant[];
}

export const CATEGORIES = [
  { slug: 'ropes', name: 'Ropes' },
  { slug: 'harnesses', name: 'Harnesses' },
  { slug: 'shoes', name: 'Climbing shoes' },
  { slug: 'tents', name: 'Tents' },
  { slug: 'packs', name: 'Packs' },
  { slug: 'jackets', name: 'Jackets' },
] as const;

// mulberry32: small, fast, and identical on every machine.
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  'Ridge',
  'Talus',
  'Cirque',
  'Arete',
  'Scree',
  'Col',
  'Couloir',
  'Moraine',
  'Serac',
  'Bergschrund',
];
const LINES = ['Pro', 'Light', 'Alpine', 'Trail', 'Summit'];

const SHAPE: Record<
  (typeof CATEGORIES)[number]['slug'],
  { noun: string; sizes: string[]; colours: string[]; price: [number, number] }
> = {
  ropes: {
    noun: 'Dynamic Rope',
    sizes: ['40 m', '60 m', '70 m', '80 m'],
    colours: ['Blue', 'Lime'],
    price: [12000, 26000],
  },
  harnesses: {
    noun: 'Harness',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colours: ['Slate'],
    price: [5500, 13000],
  },
  shoes: {
    noun: 'Climbing Shoe',
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    colours: ['Black'],
    price: [8000, 18000],
  },
  tents: {
    noun: 'Tent',
    sizes: ['1P', '2P', '3P'],
    colours: ['Green', 'Sand'],
    price: [18000, 52000],
  },
  packs: {
    noun: 'Pack',
    sizes: ['28 L', '38 L', '48 L'],
    colours: ['Black', 'Rust'],
    price: [7000, 24000],
  },
  jackets: {
    noun: 'Shell Jacket',
    sizes: ['S', 'M', 'L', 'XL'],
    colours: ['Red', 'Navy'],
    price: [14000, 42000],
  },
};

export function generateCatalog(seed = 20261208): SeedProduct[] {
  const rand = prng(seed);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]!;
  const products: SeedProduct[] = [];

  for (const category of CATEGORIES) {
    const shape = SHAPE[category.slug];
    for (let i = 1; i <= 50; i++) {
      const name = `${pick(NAMES)} ${pick(LINES)} ${shape.noun}`;
      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${category.slug.slice(0, 2)}${i}`;
      const base =
        Math.round((shape.price[0] + rand() * (shape.price[1] - shape.price[0])) / 100) * 100 - 1;
      const colours = shape.colours.slice(0, 1 + Math.floor(rand() * shape.colours.length));
      const variants: SeedVariant[] = [];
      for (const colour of colours) {
        for (const size of shape.sizes) {
          if (variants.length > 0 && rand() < 0.15) continue; // not every size is made in every colour
          const roll = rand();
          variants.push({
            sku: `DZ-${category.slug.slice(0, 3).toUpperCase()}-${String(i).padStart(3, '0')}-${variants.length + 1}`,
            size,
            colour,
            priceCents: base,
            stock: roll < 0.1 ? 0 : Math.floor(roll * 40),
          });
        }
      }
      products.push({
        slug,
        name,
        description: `The ${name} from Dropzone's ${category.name.toLowerCase()} range.`,
        category: category.slug,
        variants,
      });
    }
  }
  return products;
}
