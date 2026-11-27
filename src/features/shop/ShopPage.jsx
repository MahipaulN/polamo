import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import Icon from '../../components/Icon.jsx';
import Art from '../../components/Art.jsx';
import { EmptyState, Price, useLocalName } from '../../components/ui.jsx';
import ProductCard from './ProductCard.jsx';
import ProductSheet from './ProductSheet.jsx';
import { useDbState } from '../../lib/store/index.js';
import { filterProducts } from '../../lib/filter.js';
import { useCart, useNow, useReducedMotion } from '../../lib/hooks.js';

export default function ShopPage() {
  const { t } = useTranslation();
  const local = useLocalName();
  const { categoryId = null } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const state = useDbState();
  const now = useNow(60000);
  const less = useReducedMotion();
  const { count, subtotalPaise } = useCart();

  const [q, setQ] = useState('');
  const [inStockOnly, setInStock] = useState(false);
  const [freshTodayOnly, setFresh] = useState(false);
  const [sort, setSort] = useState('default');

  const categories = useMemo(() => [...state.categories].sort((a, b) => a.sort - b.sort), [state.categories]);
  const products = useMemo(
    () => filterProducts(state.products, { q, categoryId, inStockOnly, freshTodayOnly, sort }, now),
    [state.products, q, categoryId, inStockOnly, freshTodayOnly, sort, now],
  );
  const openId = params.get('p');
  const openProduct = state.products.find((p) => p.id === openId && p.active);
  const filtered = q || inStockOnly || freshTodayOnly || sort !== 'default';

  const open = (p) => setParams((prev) => {
    const n = new URLSearchParams(prev);
    n.set('p', p.id);
    return n;
  });
  const close = () => setParams((prev) => {
    const n = new URLSearchParams(prev);
    n.delete('p');
    return n;
  }, { replace: true });

  const clear = () => {
    setQ('');
    setInStock(false);
    setFresh(false);
    setSort('default');
  };

  return (
    <div className="mx-auto max-w-page px-4 pb-10 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl">{t('shop.title')}</h1>
        <label className="relative w-full sm:w-80">
          <span className="sr-only">{t('shop.searchLabel')}</span>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-soil-soft" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('shop.search')} className="field rounded-full pl-11" />
        </label>
      </div>

      <nav aria-label={t('home.categoriesTitle')} className="-mx-4 mt-5 overflow-x-auto px-4 scrollbar-none">
        <ul className="flex gap-2">
          <li>
            <Link to="/shop" className="chip" aria-current={!categoryId ? 'page' : undefined}>
              {t('shop.all')}
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/shop/${c.id}`} className="chip pl-2" aria-current={categoryId === c.id ? 'page' : undefined}>
                <Art name={c.art} className="h-7 w-7" />
                {local(c.name)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="chip" aria-pressed={inStockOnly} onClick={() => setInStock((v) => !v)}>
          {inStockOnly && <Icon name="check" className="h-4 w-4" strokeWidth={2.6} />}
          {t('shop.inStock')}
        </button>
        <button type="button" className="chip" aria-pressed={freshTodayOnly} onClick={() => setFresh((v) => !v)}>
          {freshTodayOnly ? <Icon name="check" className="h-4 w-4" strokeWidth={2.6} /> : <Icon name="sun" className="h-4 w-4" />}
          {t('shop.freshToday')}
        </button>
        <label className="chip relative pr-2">
          <span className="sr-only">{t('shop.sort')}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="appearance-none bg-transparent pr-6 font-medium focus:outline-none">
            <option value="default">{t('shop.sortDefault')}</option>
            <option value="price_asc">{t('shop.sortPriceAsc')}</option>
            <option value="price_desc">{t('shop.sortPriceDesc')}</option>
          </select>
          <Icon name="back" className="pointer-events-none absolute right-3 h-4 w-4 -rotate-90" />
        </label>
        <span className="ml-auto text-sm text-soil-soft" aria-live="polite">
          {t('shop.results', { count: products.length })}
        </span>
      </div>

      {products.length === 0 ? (
        <EmptyState art="leaf" title={t('shop.empty')}>
          {filtered && (
            <button type="button" className="btn-quiet" onClick={clear}>
              {t('shop.clear')}
            </button>
          )}
        </EmptyState>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id} className="flex">
              <div className="w-full">
                <ProductCard product={p} now={now} onOpen={open} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <ProductSheet product={openProduct} onClose={close} now={now} />

      <AnimatePresence>
        {count > 0 && (
          <motion.div
            initial={less ? { opacity: 0 } : { y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={less ? { opacity: 0 } : { y: 80, opacity: 0 }}
            className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-4 md:bottom-6"
          >
            <button
              type="button"
              onClick={() => navigate('/cart')}
              className="btn-primary mx-auto flex w-full max-w-md justify-between rounded-2xl px-5 shadow-lift"
            >
              <span className="flex items-center gap-3">
                <span className="tabular grid h-7 min-w-[1.75rem] place-items-center rounded-full bg-onleaf/20 px-1.5 text-sm">{count}</span>
                {t('product.viewCart')}
              </span>
              <Price paise={subtotalPaise} className="font-display text-lg" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
