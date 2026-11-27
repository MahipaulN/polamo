// The buyer's delivery address is kept on their own phone, never in Polamo's records.
export const ADDRESS_KEY = 'polamo.address.v1';

export const addressStore = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(ADDRESS_KEY));
    } catch {
      return null;
    }
  },
  set(a) {
    localStorage.setItem(ADDRESS_KEY, JSON.stringify(a));
  },
  forget() {
    localStorage.removeItem(ADDRESS_KEY);
  },
};
