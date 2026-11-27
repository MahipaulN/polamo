import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { FreshStamp, Price, ProductImage, Stepper, useLocalName } from '../../components/ui.jsx';
import { formatINR } from '../../lib/rules/money.js';
import { useCart } from '../../lib/hooks.js';

export function StockNote({ stock, className = '' }) {
  const { t } = useTranslation();
  if (stock <= 0) return <span className={`text-sm font-bold text-clay ${className}`}>{t('common.soldOut')}</span>;
  if (stock <= 3) return <span className={`text-sm font-semibold text-clay ${className}`}>{t('common.onlyLeft', { count: stock })}</span>;
  return <span className={`text-sm text-soil-soft ${className}`}>{t('common.left', { count: stock })}</span>;
}

export function AddControl({ product, size = 'md' }) {
  const { t } = useTranslation();
  const name = useLocalName()(product.name);
  const { cart, lines } = useCart();
  const qty = lines.find((l) => l.productId === product.id)?.qty ?? 0;
  if (qty > 0) {
    return <Stepper value={qty} max={Math.min(50, product.stock)} onChange={(n) => cart.setQty(product, n)} label={name} size={size} />;
  }
  return (
    <button
      type="button"
      className={`btn-primary ${size === 'lg' ? 'w-full' : 'min-h-[2.5rem] rounded-2xl px-4'}`}
      disabled={product.stock <= 0}
      onClick={() => cart.add(product)}
      aria-label={`${t('common.add')} ${name}`}
    >
      <Icon name="plus" className="h-5 w-5" strokeWidth={2.6} />
      {size === 'lg' ? t('product.addToCart') : t('common.add')}
    </button>
  );
}

export default function ProductCard({ product, now, onOpen }) {
  const { t } = useTranslation();
  const name = useLocalName()(product.name);
  const soldOut = product.stock <= 0;
  const saving = product.compareAtPrice > product.price ? product.compareAtPrice - product.price : 0;

  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-tag border border-furrow bg-husk ${soldOut ? 'opacity-75' : ''}`}>
      <button type="button" onClick={() => onOpen(product)} className="block text-left" aria-label={name}>
        <ProductImage product={product} className={`aspect-[4/3] transition-transform duration-500 group-hover:scale-[1.02] ${soldOut ? 'grayscale-[60%]' : ''}`} />
      </button>
      <div className="absolute left-3 top-3">
        <FreshStamp restockedAt={product.restockedAt} now={now} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
        <div>
          <h3 className="font-sans text-base font-semibold leading-snug">
            <button type="button" onClick={() => onOpen(product)} className="text-left hover:underline hover:decoration-furrow hover:underline-offset-4">
              {name}
            </button>
          </h3>
          {product.source && <p className="mt-0.5 text-xs text-soil-soft">{t('common.from', { place: product.source })}</p>}
        </div>
        <div className="mt-auto">
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <Price paise={product.price} className="font-display text-xl" />
            <span className="text-sm text-soil-soft">{t('common.per', { unit: t(`units.${product.unit}`) })}</span>
          </p>
          {saving > 0 && <p className="text-xs font-semibold text-leaf">{t('common.save_amount', { amount: formatINR(saving) })}</p>}
        </div>
        <div className="flex items-center justify-between gap-2">
          <StockNote stock={product.stock} />
          <AddControl product={product} />
        </div>
      </div>
    </article>
  );
}
