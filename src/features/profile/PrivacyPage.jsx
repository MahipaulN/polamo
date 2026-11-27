import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';

const SECTIONS = [
  ['h1', 'p1', 'phone'],
  ['h2', 'p2', 'pin'],
  ['h3', 'p3', 'eye'],
  ['h4', 'p4', 'clock'],
  ['h5', 'p5', 'box'],
  ['h6', 'p6', 'rupee'],
  ['h7', 'p7', 'settings'],
];

export default function PrivacyPage() {
  const { t } = useTranslation();
  return (
    <article className="mx-auto max-w-read px-4 pb-16 pt-8">
      <Icon name="shield" className="h-10 w-10 text-leaf" />
      <h1 className="mt-3 text-3xl sm:text-4xl">{t('privacyPage.title')}</h1>
      <p className="mt-4 text-lg text-soil-soft">{t('privacyPage.intro')}</p>
      <div className="mt-8 grid gap-6">
        {SECTIONS.map(([h, p, icon]) => (
          <section key={h} className="grid grid-cols-[2.5rem_1fr] gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-leaf-wash text-leaf-deep">
              <Icon name={icon} className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl">{t(`privacyPage.${h}`)}</h2>
              <p className="mt-1 leading-relaxed">{t(`privacyPage.${p}`)}</p>
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
