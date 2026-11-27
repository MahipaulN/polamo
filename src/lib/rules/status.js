export const FLOW = ['placed', 'accepted', 'packed', 'out_for_delivery', 'delivered'];
export const TERMINAL_STATUSES = ['delivered', 'rejected', 'cancelled'];

export const isTerminal = (s) => TERMINAL_STATUSES.includes(s);

export function nextStatus(s) {
  const i = FLOW.indexOf(s);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
}

export function canTransition(from, to, actor) {
  if (actor === 'buyer') return from === 'placed' && to === 'cancelled';
  if (isTerminal(from)) return false;
  if (to === 'rejected') return from === 'placed';
  if (to === 'cancelled') return true;
  return nextStatus(from) === to;
}
