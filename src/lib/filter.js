import { freshness } from './rules/freshness.js';

const norm = (s) => (s ?? '').toLocaleLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

export function filterProducts(list, f, now = new Date()) {
  const q = norm(f.q.trim());
  const out = list.filter((p) => {
    if (!p.active) return false;
    if (f.categoryId && p.categoryId !== f.categoryId) return false;
    if (f.inStockOnly && p.stock <= 0) return false;
    if (f.freshTodayOnly && freshness(new Date(p.restockedAt), now).kind !== 'fresh_today') return false;
    if (q && !Object.values(p.name).some((n) => norm(n).includes(q))) return false;
    return true;
  });
  if (f.sort === 'price_asc') out.sort((a, b) => a.price - b.price);
  if (f.sort === 'price_desc') out.sort((a, b) => b.price - a.price);
  return out;
}
