import type { Metadata } from 'next';
import { emptyFilters, filteredFinishes, type Filters } from './filters';
import { finishHref, type Watch } from './catalogue';

export const siteOrigin = new URL(process.env.STOREFRONT_PUBLIC_ORIGIN || 'https://diamond-milano.diamondmilano53.workers.dev');
export const absoluteUrl = (path: string) => new URL(path, siteOrigin).href;
export const privatePageRobots = { index: false, follow: true };

export function finishLanguages(watch: Watch, index: number) {
  const english = absoluteUrl(finishHref(watch, index));
  return { 'en-KW': english, 'ar-KW': absoluteUrl(finishHref(watch, index, true)), 'x-default': english };
}

type Landing = { filters: Partial<Filters>; title: string; description: string };
export const collectionLandings: Landing[] = [
  { filters: {}, title: 'Shop watches in Kuwait', description: 'Browse watches by brand, style and finish. See prices in Kuwaiti dinars and enjoy free delivery across Kuwait.' },
  { filters: { gender: 'men' }, title: 'Men’s watches in Kuwait', description: 'Explore men’s watches by dial colour and bracelet style. Choose your finish, check its price in KWD and order with free Kuwait delivery.' },
  { filters: { gender: 'women' }, title: 'Women’s watches in Kuwait', description: 'Shop women’s watches in Kuwait. Compare dial shapes, colours and finishes, see prices in KWD and choose your favourite.' },
  { filters: { gender: 'unisex' }, title: 'Unisex watches in Kuwait', description: 'Discover unisex watches available in Kuwait. Compare finishes, see prices in KWD and order the watch you choose.' },
  { filters: { brand: 'time-me' }, title: 'Time Me watches in Kuwait', description: 'Explore Time Me watches at Diamond Milano. Compare bezel colours, view each finish and order with free delivery across Kuwait.' },
  { filters: { brand: 'diamond-milano' }, title: 'Diamond Milano watches in Kuwait', description: 'Discover Diamond Milano watches by dial colour, design and finish. Browse the collection online or visit our shop in Souk Al-Mubarakiya.' },
  { filters: { edit: 'gifts' }, title: 'Watch gifts in Kuwait', description: 'Explore watches for gifting, compare finishes and choose a watch with free delivery across Kuwait.' },
];

export function landingPath(landing: Landing) {
  const query = new URLSearchParams(landing.filters).toString();
  return '/collection' + (query ? '?' + query : '');
}

export function availableLandings(products: Watch[]) {
  return collectionLandings.filter(({ filters }) => filteredFinishes(products, { ...emptyFilters, ...filters }).length > 0);
}

export function collectionMetadata(query: Record<string, string | string[] | undefined>, products: Watch[]): Metadata {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (key.startsWith('utm_') || key === 'gclid' || key === 'fbclid') continue;
    if (Array.isArray(value)) return { title: 'Watch search results', robots: privatePageRobots };
    if (value) params.set(key, value);
  }
  const path = '/collection' + (params.size ? '?' + params : '');
  const landing = availableLandings(products).find(item => landingPath(item) === path);
  if (!landing) return { title: 'Watch search results', robots: privatePageRobots };
  const { title, description } = landing;
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path } };
}
