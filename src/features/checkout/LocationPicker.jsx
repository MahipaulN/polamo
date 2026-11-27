import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Icon from '../../components/Icon.jsx';

const pinIcon = L.divIcon({
  className: 'polamo-pin',
  iconSize: [44, 56],
  iconAnchor: [22, 54],
  html: `<svg viewBox="0 0 44 56" width="44" height="56" aria-hidden="true"><path d="M22 54s18-17 18-31A18 18 0 0 0 4 23c0 14 18 31 18 31z" fill="#2F6B3A" stroke="#3B2A1E" stroke-width="3"/><circle cx="22" cy="23" r="7" fill="#F2B23A" stroke="#3B2A1E" stroke-width="2.5"/></svg>`,
});

const baseIcon = L.divIcon({
  className: 'polamo-pin',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  html: `<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><rect x="2" y="2" width="30" height="30" rx="9" fill="#FAF4E6" stroke="#3B2A1E" stroke-width="2.5"/><path d="M8 22a9 9 0 0 1 18 0" fill="#F2B23A"/><path d="M6 23h22" stroke="#3B2A1E" stroke-width="2.5" stroke-linecap="round"/></svg>`,
});

export default function LocationPicker({ base, maxKm = 10, roadFactor = 1.3, value, onChange, height = 'aspect-[4/3] sm:aspect-[16/9]' }) {
  const { t } = useTranslation();
  const el = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const change = useRef(onChange);
  change.current = onChange;
  const [locating, setLocating] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView(
      value ? [value.lat, value.lng] : [base.lat, base.lng],
      value ? 16 : 13,
    );
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      crossOrigin: 'anonymous', // CORS responses keep the offline tile cache small
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    L.circle([base.lat, base.lng], {
      radius: (maxKm / roadFactor) * 1000,
      color: '#2F6B3A',
      weight: 2,
      dashArray: '6 8',
      fillColor: '#2F6B3A',
      fillOpacity: 0.06,
      interactive: false,
    }).addTo(m);
    L.marker([base.lat, base.lng], { icon: baseIcon, interactive: false, keyboard: false }).addTo(m);
    m.on('click', (e) => change.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      marker.current = null;
    };
    // base/maxKm are fixed for the life of the picker
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !value) return;
    if (!marker.current) {
      marker.current = L.marker([value.lat, value.lng], { icon: pinIcon, draggable: true, autoPan: true, title: t('checkout.dragPin') }).addTo(m);
      marker.current.on('dragend', () => {
        const p = marker.current.getLatLng();
        change.current({ lat: p.lat, lng: p.lng });
      });
    } else {
      marker.current.setLatLng([value.lat, value.lng]);
    }
  }, [value, t]);

  const locate = () => {
    if (!('geolocation' in navigator)) return setFailed(true);
    setLocating(true);
    setFailed(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        change.current(p);
        map.current?.setView([p.lat, p.lng], 17);
      },
      () => {
        setLocating(false);
        setFailed(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div>
      <div className="relative isolate overflow-hidden rounded-3xl border border-furrow">
        <div ref={el} className={`${height} w-full`} role="application" aria-label={t('checkout.mapLabel')} />
        <button
          type="button"
          onClick={locate}
          className="btn-primary absolute bottom-3 left-1/2 z-[500] -translate-x-1/2 whitespace-nowrap shadow-lift"
          disabled={locating}
        >
          <Icon name="locate" className="h-5 w-5" />
          {locating ? t('checkout.locating') : t('checkout.useLocation')}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-sm ${failed ? 'font-medium text-clay' : 'text-soil-soft'}`}>{failed ? t('checkout.locateFailed') : t('checkout.dragPin')}</p>
        {/* Keyboard and screen-reader path: pan with arrow keys, then drop the pin here. */}
        <button
          type="button"
          className="btn-quiet min-h-[2.5rem] px-3 text-sm"
          onClick={() => {
            const c = map.current?.getCenter();
            if (c) change.current({ lat: c.lat, lng: c.lng });
          }}
        >
          <Icon name="pin" className="h-4 w-4" />
          {t('checkout.pinCentre')}
        </button>
      </div>
    </div>
  );
}
