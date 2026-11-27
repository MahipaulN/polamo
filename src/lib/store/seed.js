import { DEFAULT_RULES } from '../rules/delivery.js';
import { DEFAULT_HOURS } from '../rules/hours.js';

const daysAgo = (now, d, hour = 6) => {
  const t = new Date(now.getTime() - d * 86400000);
  t.setUTCHours(hour - 5, 30, 0, 0); // ~hour:00 IST
  return (t > now ? new Date(now.getTime() - 60000) : t).toISOString();
};

export const CATEGORIES = [
  { id: 'eggs', art: 'egg', name: { en: 'Eggs', kn: 'ಮೊಟ್ಟೆ', hi: 'अंडे' }, sort: 1 },
  { id: 'milk', art: 'milk', name: { en: 'Milk', kn: 'ಹಾಲು', hi: 'दूध' }, sort: 2 },
  { id: 'coconut', art: 'coconut', name: { en: 'Coconut water', kn: 'ಎಳನೀರು', hi: 'नारियल पानी' }, sort: 3 },
  { id: 'ghee', art: 'ghee', name: { en: 'Ghee', kn: 'ತುಪ್ಪ', hi: 'घी' }, sort: 4 },
  { id: 'fruits', art: 'mango', name: { en: 'Fruits', kn: 'ಹಣ್ಣುಗಳು', hi: 'फल' }, sort: 5 },
  { id: 'vegetables', art: 'tomato', name: { en: 'Vegetables', kn: 'ತರಕಾರಿ', hi: 'सब्ज़ियाँ' }, sort: 6 },
];

export function seedProducts(now) {
  const p = (id, categoryId, art, name, unit, price, compareAtPrice, stock, restockDays, source, description) => ({
    id, categoryId, art, name, unit, price, compareAtPrice, stock,
    restockedAt: daysAgo(now, restockDays), source, description, active: true, imageId: null,
  });
  return [
    p('eggs-desi-dozen', 'eggs', 'egg', { en: 'Country eggs', kn: 'ನಾಟಿ ಮೊಟ್ಟೆ', hi: 'देसी अंडे' }, 'dozen', 9600, 12000, 40, 1, 'Hoskote', 'Free-range hens, collected every morning. Brown shells, deep yellow yolks.'),
    p('milk-cow-1l', 'milk', 'milk', { en: 'Cow milk', kn: 'ಹಸುವಿನ ಹಾಲು', hi: 'गाय का दूध' }, 'litre', 5800, 6800, 40, 0, 'Devanahalli', 'Milked at dawn, chilled and bottled. Not homogenised — the cream rises.'),
    p('eggs-white-6', 'eggs', 'egg', { en: 'Farm eggs', kn: 'ಫಾರ್ಮ್ ಮೊಟ್ಟೆ', hi: 'फार्म अंडे' }, 'half_dozen', 4200, 5400, 30, 2, 'Anekal', 'Everyday white eggs from a small family farm.'),
    p('milk-buffalo-500', 'milk', 'milk', { en: 'Buffalo milk', kn: 'ಎಮ್ಮೆ ಹಾಲು', hi: 'भैंस का दूध' }, 'half_litre', 4000, 4800, 20, 0, 'Devanahalli', 'Rich and thick. Best for curd and chai.'),
    p('coconut-tender', 'coconut', 'coconut', { en: 'Tender coconut', kn: 'ಎಳನೀರು', hi: 'कच्चा नारियल' }, 'piece', 4500, 6000, 50, 1, 'Maddur', 'Sweet water, soft malai. Cut open on request.'),
    p('ghee-cow-500', 'ghee', 'ghee', { en: 'Cow ghee', kn: 'ಹಸುವಿನ ತುಪ್ಪ', hi: 'गाय का घी' }, 'jar_500ml', 42000, 52000, 12, 3, 'Devanahalli', 'Slow-cooked from cultured butter. Grainy, golden, nutty.'),
    p('ghee-buffalo-1l', 'ghee', 'ghee', { en: 'Buffalo ghee', kn: 'ಎಮ್ಮೆ ತುಪ್ಪ', hi: 'भैंस का घी' }, 'jar_1l', 72000, 88000, 6, 3, 'Kolar', 'White ghee with a mild, creamy taste.'),
    p('mango-banganapalli', 'fruits', 'mango', { en: 'Banganapalli mangoes', kn: 'ಬಂಗನಪಲ್ಲಿ ಮಾವು', hi: 'बंगनपल्ली आम' }, 'kg', 12000, 15000, 18, 2, 'Srinivaspur', 'Naturally ripened in hay. No carbide.'),
    p('banana-yelakki', 'fruits', 'banana', { en: 'Yelakki bananas', kn: 'ಏಲಕ್ಕಿ ಬಾಳೆ', hi: 'इलायची केला' }, 'kg', 7000, 9000, 25, 1, 'Ramanagara', 'Small, sweet and fragrant.'),
    p('papaya', 'fruits', 'papaya', { en: 'Papaya', kn: 'ಪರಂಗಿ ಹಣ್ಣು', hi: 'पपीता' }, 'piece', 6000, 8000, 3, 2, 'Chikkaballapur', 'Ready to eat in a day or two.'),
    p('tomato-nati', 'vegetables', 'tomato', { en: 'Nati tomatoes', kn: 'ನಾಟಿ ಟೊಮೆಟೊ', hi: 'देसी टमाटर' }, 'kg', 3600, 4800, 30, 1, 'Kolar', 'Tangy country tomatoes for rasam and chutney.'),
    p('beans-french', 'vegetables', 'beans', { en: 'French beans', kn: 'ಹುರುಳಿಕಾಯಿ', hi: 'फ्रेंच बीन्स' }, 'half_kg', 3000, 4000, 20, 1, 'Hoskote', 'Snaps clean. Picked yesterday evening.'),
    p('spinach-palak', 'vegetables', 'leaf', { en: 'Palak (spinach)', kn: 'ಪಾಲಕ್ ಸೊಪ್ಪು', hi: 'पालक' }, 'piece', 2500, 3500, 0, 0, 'Hoskote', 'One big bunch. Washed of soil, not of flavour.'),
    p('carrot-ooty', 'vegetables', 'carrot', { en: 'Carrots', kn: 'ಕ್ಯಾರೆಟ್', hi: 'गाजर' }, 'half_kg', 3200, 4200, 22, 2, 'Chikkaballapur', 'Crunchy and sweet, tops removed.'),
  ];
}

export const DEFAULT_SETTINGS = {
  shopName: 'Polamo',
  upiId: 'polamo@ybl',
  upiPayeeName: 'Polamo Farm Fresh',
  shopPhone: '919000000000',
  fssaiNumber: '',
  base: { lat: 12.9716, lng: 77.5946 },
  ...DEFAULT_HOURS,
  rules: { ...DEFAULT_RULES },
  adminPin: '1234',
};

export function seedState(now = new Date()) {
  return {
    version: 1,
    settings: structuredClone(DEFAULT_SETTINGS),
    categories: structuredClone(CATEGORIES),
    products: seedProducts(now),
    orders: [],
    contacts: {},
    notifications: [],
    counter: 0,
    rate: {},
  };
}
