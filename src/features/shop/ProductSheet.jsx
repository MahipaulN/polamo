import { useTranslation } from 'react-i18next';
import { FreshStamp, Price, ProductImage, Sheet, useLocalName } from '../../components/ui.jsx';
import { AddControl, StockNote } from './ProductCard.jsx';
import { formatINR } from '../../lib/rules/money.js';

export default function ProductSheet({ product, onClose, now }) {
  const { t } = useTranslation();
  const local = useLocalName();
  return (
    <Sheet open={Boolean(product)} onClose={onClose} title={product ? local(product.name) : ''}>
      {product && (
        <div className="grid gap-5">
          <div className="relative">
            <ProductImage product={product} size="sheet" className="aspect-[16/11] rounded-3xl" />
            <div className="absolute left-4 top-4">
              <FreshStamp restockedAt={product.restockedAt} now={now} />
            </div>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="flex items-baseline gap-2">
                <Price paise={product.price} className="font-display text-3xl" />
                <span className="text-soil-soft">{t('common.per', { unit: t(`units.${product.unit}`) })}</span>
              </p>
              {product.compareAtPrice > product.price && (
                <p className="text-sm">
                  <span className="text-soil-soft line-through decoration-clay/70">{t('common.shopPrice', { amount: formatINR(product.compareAtPrice) })}</span>{' '}
                  <span className="font-semibold text-leaf">{t('common.save_amount', { amount: formatINR(product.compareAtPrice - product.price) })}</span>
                </p>
              )}
            </div>
            <StockNote stock={product.stock} />
          </div>
          {(product.description || product.source) && (
            <div className="rounded-2xl bg-straw p-4">
              <h3 className="font-sans text-sm font-bold">{t('product.about')}</h3>
              {product.description && <p className="mt-1 text-soil">{product.description}</p>}
              {product.source && <p className="mt-2 text-sm text-soil-soft">{t('product.source', { place: product.source })}</p>}
            </div>
          )}
          <AddControl product={product} size="lg" />
        </div>
      )}
    </Sheet>
  );
}
