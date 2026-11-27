const EARTH_KM = 6371.0088;
const rad = (d) => (d * Math.PI) / 180;

export function haversineKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

// Straight-line distance stretched by a road factor, rounded to 0.1 km.
export function deliveryDistanceKm(base, point, roadFactor) {
  return Math.round(haversineKm(base, point) * roadFactor * 10) / 10;
}
