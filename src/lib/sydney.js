import AU_SUBURBS from '../data/au-suburbs.js';
import SYDNEY_SUBURBS from '../data/sydney-suburbs.js';
import { buildGeo } from './geo.js';
import { titleCase } from './format.js';

export const geo = buildGeo(AU_SUBURBS);
export const SUBURB_OPTIONS = SYDNEY_SUBURBS.map(([name, postcode]) => `${titleCase(name)} ${postcode}`);

// Tên (hoặc phần đầu tên) hay postcode -> suburb Sydney khớp nhất
export function sydneySuburb(text) {
  const t = text.trim().toUpperCase().replace(/\s+/g, ' ');
  return SYDNEY_SUBURBS.find(([n, pc]) => t === n || t === pc || t === `${n} ${pc}`) ||
    SYDNEY_SUBURBS.find(([n, pc]) => `${n} ${pc}`.startsWith(t));
}
