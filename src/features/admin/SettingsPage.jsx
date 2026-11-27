import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { Confirm, useToast } from '../../components/ui.jsx';
import { db, resetDemo, useDbState } from '../../lib/store/index.js';
import { saveSettings } from '../../lib/store/api.js';
import { rupeesToPaise } from '../../lib/rules/money.js';

const LocationPicker = lazy(() => import('../checkout/LocationPicker.jsx'));

function Group({ title, children }) {
  return (
    <section className="surface grid gap-4 p-5 sm:grid-cols-2">
      <h2 className="text-xl sm:col-span-2">{title}</h2>
      {children}
    </section>
  );
}

function Input({ id, label, hint, error, wide, ...props }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} className="field" aria-invalid={Boolean(error)} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {error ? <p className="mt-1 text-sm text-clay">{error}</p> : hint ? <p id={`${id}-hint`} className="mt-1 text-sm text-soil-soft">{hint}</p> : null}
    </div>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const state = useDbState();
  const s = state.settings;
  const [f, setF] = useState(() => ({
    shopName: s.shopName,
    upiId: s.upiId,
    upiPayeeName: s.upiPayeeName,
    shopPhone: s.shopPhone,
    fssaiNumber: s.fssaiNumber,
    base: s.base,
    openFrom: s.openFrom,
    cutoff: s.cutoff,
    nearKm: String(s.rules.nearKm),
    nearMin: String(s.rules.nearMinPaise / 100),
    maxKm: String(s.rules.maxKm),
    farMin: String(s.rules.farMinPaise / 100),
    roadFactor: String(s.rules.roadFactor),
    adminPin: s.adminPin,
  }));
  const [errors, setErrors] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);
  const bind = (k) => ({ value: f[k], onChange: (e) => setF((x) => ({ ...x, [k]: e.target.value })) });

  const submit = async (e) => {
    e.preventDefault();
    const r = await saveSettings(db, {
      shopName: f.shopName,
      upiId: f.upiId,
      upiPayeeName: f.upiPayeeName,
      shopPhone: f.shopPhone,
      fssaiNumber: f.fssaiNumber,
      base: f.base,
      orderingOpen: s.orderingOpen,
      openFrom: f.openFrom,
      cutoff: f.cutoff,
      rules: {
        nearKm: Number(f.nearKm),
        nearMinPaise: rupeesToPaise(f.nearMin) ?? -1,
        maxKm: Number(f.maxKm),
        farMinPaise: rupeesToPaise(f.farMin) ?? -1,
        roadFactor: Number(f.roadFactor),
      },
      adminPin: f.adminPin,
    });
    if (!r.ok) {
      const fe = r.detail?.fieldErrors ?? {};
      setErrors(Object.fromEntries(Object.keys(fe).map((k) => [k, fe[k]?.[0]])));
      toast(t('admin.settings.invalid'), { tone: 'bad' });
      return;
    }
    setErrors({});
    toast(t('admin.settings.saved'), { tone: 'good' });
  };

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-3xl gap-6" noValidate>
      <h1 className="text-3xl sm:text-4xl">{t('admin.settings.title')}</h1>

      <Group title={t('admin.settings.shop')}>
        <Input id="st-name" label={t('admin.settings.shopName')} {...bind('shopName')} error={errors.shopName} />
        <Input id="st-phone" label={t('admin.settings.phone')} inputMode="tel" {...bind('shopPhone')} error={errors.shopPhone} />
        <Input id="st-upi" label={t('admin.settings.upiId')} hint={t('admin.settings.upiHint')} {...bind('upiId')} error={errors.upiId} />
        <Input id="st-payee" label={t('admin.settings.payee')} {...bind('upiPayeeName')} error={errors.upiPayeeName} />
        <Input id="st-fssai" label={t('admin.settings.fssai')} inputMode="numeric" maxLength={14} {...bind('fssaiNumber')} error={errors.fssaiNumber} wide />
      </Group>

      <section className="surface grid gap-3 p-5">
        <h2 className="text-xl">{t('admin.settings.base')}</h2>
        <p className="text-sm text-soil-soft">{t('admin.settings.baseHint')}</p>
        <Suspense fallback={<div className="aspect-[16/9] animate-pulse rounded-3xl bg-leaf-wash" />}>
          <LocationPicker base={s.base} maxKm={Number(f.maxKm) || 10} roadFactor={Number(f.roadFactor) || 1.3} value={f.base} onChange={(p) => setF((x) => ({ ...x, base: p }))} />
        </Suspense>
      </section>

      <Group title={t('admin.settings.hours')}>
        <Input id="st-open" type="time" label={t('admin.settings.openFrom')} {...bind('openFrom')} error={errors.openFrom} />
        <Input id="st-cut" type="time" label={t('admin.settings.cutoff')} {...bind('cutoff')} error={errors.cutoff} />
      </Group>

      <Group title={t('admin.settings.delivery')}>
        <Input id="st-nearkm" label={t('admin.settings.nearKm')} inputMode="decimal" {...bind('nearKm')} error={errors.rules} />
        <Input id="st-nearmin" label={t('admin.settings.nearMin')} inputMode="decimal" {...bind('nearMin')} />
        <Input id="st-maxkm" label={t('admin.settings.maxKm')} inputMode="decimal" {...bind('maxKm')} />
        <Input id="st-farmin" label={t('admin.settings.farMin')} inputMode="decimal" {...bind('farMin')} />
        <Input id="st-road" label={t('admin.settings.roadFactor')} hint={t('admin.settings.roadHint')} inputMode="decimal" {...bind('roadFactor')} wide />
      </Group>

      <Group title={t('admin.settings.security')}>
        <Input id="st-pin" label={t('admin.settings.pin')} inputMode="numeric" maxLength={6} {...bind('adminPin')} error={errors.adminPin} />
      </Group>

      <button type="submit" className="btn-primary sticky bottom-20 min-h-[3.5rem] text-lg shadow-lift md:bottom-4">
        <Icon name="check" />
        {t('admin.settings.save')}
      </button>

      <button type="button" className="btn-danger justify-self-start" onClick={() => setConfirmReset(true)}>
        <Icon name="trash" className="h-5 w-5" />
        {t('admin.settings.reset')}
      </button>
      <Confirm
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={t('admin.settings.reset')}
        body={t('admin.settings.resetConfirm')}
        confirmLabel={t('admin.settings.resetYes')}
        danger
        onConfirm={async () => {
          await resetDemo();
          window.location.reload();
        }}
      />
    </form>
  );
}
