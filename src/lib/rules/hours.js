// India has no DST: IST is always UTC+05:30. Never use local-time getters here.
const IST_OFFSET_MIN = 330;

export const DEFAULT_HOURS = Object.freeze({ orderingOpen: true, openFrom: '07:00', cutoff: '18:00' });

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

function istShifted(date) {
  return new Date(date.getTime() + IST_OFFSET_MIN * 60000);
}

export function istMinutesOfDay(date) {
  const d = istShifted(date);
  return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
}

export function istDayKey(date) {
  return istShifted(date).toISOString().slice(0, 10);
}

// UTC instant of IST midnight that starts the given IST day key (YYYY-MM-DD).
export function istDayStart(dayKey) {
  return new Date(Date.parse(dayKey + 'T00:00:00Z') - IST_OFFSET_MIN * 60000);
}

export function orderingState(now, hours) {
  const reopens = hours.openFrom;
  if (!hours.orderingOpen) return { open: false, reason: 'paused', reopens };
  const mins = istMinutesOfDay(now);
  if (mins < toMinutes(hours.openFrom)) return { open: false, reason: 'before_open', reopens };
  if (mins >= toMinutes(hours.cutoff)) return { open: false, reason: 'after_cutoff', reopens };
  return { open: true };
}
