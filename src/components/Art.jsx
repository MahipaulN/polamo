// Hand-drawn produce illustrations used when a product has no photo.
// Natural colours stay fixed in both themes; outlines are always soil brown.
const INK = '#3B2A1E';
const s = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' };

const drawings = {
  egg: (
    <>
      <path d="M44 34c-14 4-22 22-20 38 2 15 13 25 27 24 15-1 24-14 23-31-1-18-14-35-30-31z" fill="#E9C9A0" {...s} />
      <path d="M75 46c-11 1-18 15-17 28 1 12 9 20 20 20 12-1 18-11 17-24-1-14-9-25-20-24z" fill="#F7EAD2" {...s} />
      <path d="M36 52c2-6 6-10 10-11" fill="none" {...s} strokeWidth={2.5} stroke="#FFF6E6" />
      <circle cx="43" cy="70" r="1.6" fill={INK} opacity=".35" />
      <circle cx="52" cy="80" r="1.3" fill={INK} opacity=".35" />
      <circle cx="38" cy="83" r="1.2" fill={INK} opacity=".35" />
    </>
  ),
  milk: (
    <>
      <path d="M47 33h26v9c0 6 11 10 11 22v31c0 7-5 11-11 11H47c-6 0-11-4-11-11V64c0-12 11-16 11-22z" fill="#FBF7EE" {...s} />
      <path d="M37.5 62c8-3 16 3 24 0s15-3 22 0v33c0 7-5 11-11 11H47c-6 0-9.5-4-9.5-11z" fill="#F4ECDB" />
      <path d="M47 33h26v9c0 6 11 10 11 22v31c0 7-5 11-11 11H47c-6 0-11-4-11-11V64c0-12 11-16 11-22z" fill="none" {...s} />
      <rect x="44" y="22" width="32" height="11" rx="3" fill="#3D7EA6" {...s} />
      <path d="M46 76h28v14H46z" fill="#2F6B3A" {...s} strokeWidth={2.5} />
      <path d="M53 83h14" stroke="#FAF4E6" strokeWidth={2.5} strokeLinecap="round" />
    </>
  ),
  coconut: (
    <>
      <path d="M28 66c0-20 14-34 32-34s33 14 33 34-14 34-33 34-32-14-32-34z" fill="#6E9B3F" {...s} />
      <path d="M38 50c6-8 14-12 22-12 9 0 17 4 22 12-6 4-14 6-22 6s-16-2-22-6z" fill="#F3EBD3" {...s} />
      <ellipse cx="60" cy="47" rx="9" ry="4" fill="#D9C9A4" />
      <path d="M66 46l14-30" stroke="#F2B23A" strokeWidth={6} strokeLinecap="round" />
      <path d="M66 46l14-30" fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" opacity=".5" />
      <path d="M40 74c4 8 10 13 18 15" fill="none" stroke="#8FBF5A" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  ghee: (
    <>
      <rect x="33" y="44" width="54" height="54" rx="12" fill="#E8B54A" {...s} />
      <path d="M36 56c8 3 16-3 24 0s16 3 24 0" fill="none" stroke="#F6D27E" strokeWidth={3} strokeLinecap="round" />
      <rect x="30" y="32" width="60" height="15" rx="5" fill="#5E4636" {...s} />
      <rect x="42" y="64" width="36" height="20" rx="4" fill="#FAF4E6" {...s} strokeWidth={2.5} />
      <path d="M52 74c3-5 8-6 12-4-2 5-7 7-12 4z" fill="#2F6B3A" />
    </>
  ),
  mango: (
    <>
      <path d="M36 52c8-16 30-20 44-8 14 12 12 36-4 48-15 11-36 8-43-8-4-10-2-22 3-32z" fill="#F4A62A" {...s} />
      <path d="M44 58c5-9 14-12 22-10" fill="none" stroke="#FBD27B" strokeWidth={4} strokeLinecap="round" />
      <path d="M70 78c6-2 10-8 10-14" fill="none" stroke="#E07A3A" strokeWidth={6} strokeLinecap="round" opacity=".55" />
      <path d="M66 38c2-8 0-14-4-18" fill="none" {...s} />
      <path d="M64 30c8-8 20-8 26-2-8 8-18 8-26 2z" fill="#3F7F3C" {...s} />
    </>
  ),
  banana: (
    <>
      <path d="M30 42c8 30 30 46 60 42-4 8-12 13-22 14-24 2-44-18-46-48 2-4 5-6 8-8z" fill="#F3D15B" {...s} />
      <path d="M38 36c10 26 28 38 54 36-2 8-10 12-20 12-20 0-36-18-40-44 2-2 4-4 6-4z" fill="#F7DE7C" {...s} />
      <path d="M30 42l-2-10 10 2" fill="#7A9A3A" {...s} />
      <path d="M88 84l6 2" {...s} />
    </>
  ),
  papaya: (
    <>
      <path d="M60 22c18 0 30 22 30 46S78 102 60 102 30 92 30 68s12-46 30-46z" fill="#9CBF4E" {...s} />
      <path d="M60 30c13 0 22 18 22 38s-9 26-22 26-22-6-22-26 9-38 22-38z" fill="#F08A3C" />
      <path d="M60 30c13 0 22 18 22 38s-9 26-22 26-22-6-22-26 9-38 22-38z" fill="none" stroke={INK} strokeWidth={2} />
      <ellipse cx="60" cy="66" rx="8" ry="16" fill="#F6C6A0" />
      {[54, 60, 66, 57, 63].map((x, i) => (
        <circle key={i} cx={x} cy={56 + i * 5} r="2.4" fill={INK} />
      ))}
    </>
  ),
  tomato: (
    <>
      <path d="M26 66c0-19 15-32 34-32s34 13 34 32-15 34-34 34-34-15-34-34z" fill="#D2452F" {...s} />
      <path d="M40 54c4-6 10-9 16-9" fill="none" stroke="#EE7B62" strokeWidth={4} strokeLinecap="round" />
      <path d="M60 38l-10-6 6 10-12 2 12 4-4 8 8-6 8 6-4-8 12-4-12-2 6-10z" fill="#3F7F3C" {...s} strokeWidth={2.5} />
      <path d="M60 36v-12" {...s} />
    </>
  ),
  beans: (
    <>
      {[
        'M24 40c20 6 46 26 64 54 2 4-2 6-5 4-18-26-40-44-61-52-3-2-1-7 2-6z',
        'M34 28c22 10 42 34 52 62 1 4-3 6-6 3-10-26-28-48-48-58-3-2-1-8 2-7z',
        'M18 58c22 2 48 18 66 40 2 3-1 6-4 4-18-20-40-34-62-38-3-1-3-6 0-6z',
      ].map((d, i) => (
        <path key={i} d={d} fill={['#5E9A3A', '#76B04B', '#4E8A30'][i]} {...s} strokeWidth={2.5} />
      ))}
    </>
  ),
  leaf: (
    <>
      <path d="M60 104V58" {...s} />
      <path d="M60 70c-22-2-34-20-30-44 22 0 34 18 30 44z" fill="#4E8A30" {...s} />
      <path d="M60 66c20-4 30-22 26-44-20 2-30 20-26 44z" fill="#3F7F3C" {...s} />
      <path d="M60 84c-16-4-26-16-26-30 16 2 26 14 26 30z" fill="#5E9A3A" {...s} />
      <path d="M60 80c14-4 24-14 26-28-16 2-26 12-26 28z" fill="#6EAA48" {...s} />
      <path d="M48 104h24" {...s} />
    </>
  ),
  carrot: (
    <>
      <path d="M44 44c8-6 18-6 24 0 4 4 4 10 0 16L40 104c-2 3-6 2-6-2l2-48c0-4 3-8 8-10z" fill="#EE7A2B" {...s} />
      <path d="M44 62h10M42 76h8M40 90h6" stroke={INK} strokeWidth={2.5} strokeLinecap="round" opacity=".5" />
      <path d="M58 42c2-12 10-20 22-22-2 12-10 20-22 22zM60 44c10-6 22-6 30 2-10 6-22 6-30-2zM54 40c-2-12 2-22 10-28 4 10 0 20-10 28z" fill="#5E9A3A" {...s} strokeWidth={2.5} />
    </>
  ),
};

export const ART_KEYS = Object.keys(drawings);

export default function Art({ name, className = '', title }) {
  const art = drawings[name] ?? drawings.egg;
  return (
    <svg viewBox="0 0 120 120" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {art}
    </svg>
  );
}

// Backdrop tint per category, so the shelf reads at a glance.
export const TILE = {
  eggs: 'bg-sunrise-wash',
  milk: 'bg-sky-wash',
  coconut: 'bg-leaf-wash',
  ghee: 'bg-sunrise-wash',
  fruits: 'bg-clay-wash',
  vegetables: 'bg-leaf-wash',
};
