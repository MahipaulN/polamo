import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import Art, { ART_KEYS } from '../../components/Art.jsx';
import { ProductImage, useLocalName, useToast } from '../../components/ui.jsx';
import { db, useDbState } from '../../lib/store/index.js';
import { saveProduct } from '../../lib/store/api.js';
import { UNITS } from '../../lib/rules/schemas.js';
import { rupeesToPaise } from '../../lib/rules/money.js';
import { compressToWebp, saveImage } from '../../lib/images.js';

const toRupees = (paise) => (paise === undefined || paise === null ? '' : String(paise / 100));
const DAIRY = ['milk', 'ghee'];

export function toProductInput(form) {
  return {
    categoryId: form.categoryId,
    name: { en: form.nameEn.trim(), ...(form.nameKn.trim() && { kn: form.nameKn.trim() }), ...(form.nameHi.trim() && { hi: form.nameHi.trim() }) },
    description: form.description.trim() || undefined,
    unit: form.unit,
    price: rupeesToPaise(form.price) ?? -1,
    compareAtPrice: form.compareAt.trim() ? rupeesToPaise(form.compareAt) ?? -1 : undefined,
    stock: /^\d+$/.test(form.stock) ? Number(form.stock) : -1,
    source: form.source.trim() || undefined,
    imageId: form.imageId || undefined,
    art: form.art,
    active: form.active,
  };
}

export default function ProductForm() {
  const { id } = useParams();
  const { t } = useTranslation();
  const local = useLocalName();
  const toast = useToast();
  const navigate = useNavigate();
  const state = useDbState();
  const existing = id ? state.products.find((p) => p.id === id) : null;
  const fileInput = useRef(null);
  const loadedStock = useRef(existing ? String(existing.stock) : '');
  const [busy, setBusy] = useState(false);
  const [photoKb, setPhotoKb] = useState(null);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState(() => ({
    categoryId: existing?.categoryId ?? state.categories[0]?.id ?? 'eggs',
    nameEn: existing?.name.en ?? '',
    nameKn: existing?.name.kn ?? '',
    nameHi: existing?.name.hi ?? '',
    description: existing?.description ?? '',
    unit: existing?.unit ?? 'kg',
    price: toRupees(existing?.price),
    compareAt: toRupees(existing?.compareAtPrice),
    stock: existing ? String(existing.stock) : '',
    source: existing?.source ?? '',
    imageId: existing?.imageId ?? '',
    art: existing?.art ?? 'egg',
    active: existing?.active ?? true,
  }));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const preview = useMemo(() => ({ categoryId: form.categoryId, imageId: form.imageId || null, art: form.art }), [form.categoryId, form.imageId, form.art]);

  if (id && !existing) return <p>{t('order.notFound')}</p>;

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const blob = await compressToWebp(file);
      const imageId = await saveImage(blob);
      setPhotoKb(Math.round(blob.size / 1024));
      setForm((f) => ({ ...f, imageId }));
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const input = toProductInput(form);
    // Stock is written only if the owner edited it, so sales made meanwhile stand.
    const r = await saveProduct(db, input, existing?.id, { stockChanged: !existing || form.stock !== loadedStock.current });
    if (!r.ok) {
      const fe = r.detail?.fieldErrors ?? {};
      setErrors({
        nameEn: fe.name,
        price: fe.price,
        compareAt: fe.compareAtPrice,
        stock: fe.stock,
      });
      toast(t('admin.form.invalid'), { tone: 'bad' });
      return;
    }
    toast(t('admin.form.saved'), { tone: 'good' });
    navigate('/admin/products');
  };

  const err = (k) => (errors[k] ? t('admin.form.invalid') : null);

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-3xl gap-6" noValidate>
      <div>
        <Link to="/admin/products" className="btn-ghost -ml-3 min-h-[2.5rem] px-3 text-sm">
          <Icon name="back" className="h-5 w-5" />
          {t('admin.products.title')}
        </Link>
        <h1 className="mt-1 text-3xl sm:text-4xl">{existing ? t('admin.form.titleEdit') : t('admin.form.titleNew')}</h1>
      </div>

      <section className="surface grid gap-4 p-5 sm:grid-cols-[12rem_1fr] sm:items-center">
        <ProductImage product={preview} className="aspect-square w-full rounded-3xl" size="sheet" />
        <div className="grid gap-3">
          <input ref={fileInput} type="file" accept="image/*" capture="environment" className="sr-only" onChange={onPhoto} id="photo" />
          <button type="button" className="btn-sun" onClick={() => fileInput.current?.click()} disabled={busy}>
            <Icon name="camera" />
            {busy ? t('admin.form.compressing') : form.imageId ? t('admin.form.changePhoto') : t('admin.form.takePhoto')}
          </button>
          {photoKb !== null && <p className="text-sm text-leaf">{t('admin.form.photoSize', { kb: photoKb })}</p>}
          {!form.imageId && (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('admin.form.photo')}>
              {ART_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={form.art === k}
                  aria-label={k}
                  onClick={() => setForm((f) => ({ ...f, art: k }))}
                  className={`grid h-12 w-12 place-items-center rounded-xl border-2 ${form.art === k ? 'border-leaf bg-leaf-wash' : 'border-furrow bg-straw'}`}
                >
                  <Art name={k} className="h-9 w-9" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="surface grid gap-4 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <span className="label">{t('admin.form.category')}</span>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="radiogroup" aria-label={t('admin.form.category')}>
            {state.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={form.categoryId === c.id}
                onClick={() => setForm((f) => ({ ...f, categoryId: c.id, art: f.imageId ? f.art : c.art }))}
                className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-xs font-semibold ${form.categoryId === c.id ? 'border-leaf bg-leaf-wash' : 'border-furrow bg-straw'}`}
              >
                <Art name={c.art} className="h-10 w-10" />
                {local(c.name)}
              </button>
            ))}
          </div>
          {DAIRY.includes(form.categoryId) && !state.settings.fssaiNumber && (
            <p className="mt-3 rounded-2xl bg-sky-wash p-3 text-sm text-sky">{t('admin.form.fssaiNote')}</p>
          )}
        </div>
        {[
          ['nameEn', t('admin.form.nameEn'), { required: true }],
          ['nameKn', t('admin.form.nameKn'), { lang: 'kn' }],
          ['nameHi', t('admin.form.nameHi'), { lang: 'hi' }],
          ['source', t('admin.form.source'), {}],
        ].map(([k, label, extra]) => (
          <div key={k}>
            <label htmlFor={`pf-${k}`} className="label">
              {label}
            </label>
            <input id={`pf-${k}`} className="field" value={form[k]} onChange={set(k)} maxLength={60} aria-invalid={Boolean(err(k))} {...extra} />
            {err(k) && <p className="mt-1 text-sm text-clay">{err(k)}</p>}
          </div>
        ))}
        <div>
          <label htmlFor="pf-unit" className="label">
            {t('admin.form.unit')}
          </label>
          <select id="pf-unit" className="field" value={form.unit} onChange={set('unit')}>
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {t(`units.${u}`)}
              </option>
            ))}
          </select>
        </div>
        {[
          ['price', t('admin.form.price')],
          ['compareAt', t('admin.form.compareAt')],
          ['stock', t('admin.form.stock')],
        ].map(([k, label]) => (
          <div key={k}>
            <label htmlFor={`pf-${k}`} className="label">
              {label}
            </label>
            <input
              id={`pf-${k}`}
              className="field tabular text-lg"
              inputMode={k === 'stock' ? 'numeric' : 'decimal'}
              value={form[k]}
              onChange={set(k)}
              aria-invalid={Boolean(err(k))}
            />
            {err(k) && <p className="mt-1 text-sm text-clay">{err(k)}</p>}
          </div>
        ))}
        <div className="sm:col-span-2">
          <label htmlFor="pf-desc" className="label">
            {t('admin.form.description')}
          </label>
          <textarea id="pf-desc" rows={3} className="field" value={form.description} onChange={set('description')} maxLength={240} />
        </div>
        <label className="flex items-center gap-3 font-semibold sm:col-span-2">
          <input type="checkbox" checked={form.active} onChange={set('active')} className="h-6 w-6 accent-[rgb(var(--leaf))]" />
          {t('admin.form.active')}
        </label>
      </section>

      <button type="submit" className="btn-primary sticky bottom-20 min-h-[3.5rem] text-lg shadow-lift md:bottom-4" disabled={busy}>
        <Icon name="check" />
        {t('admin.form.save')}
      </button>
    </form>
  );
}
