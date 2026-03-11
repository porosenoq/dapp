// Avatar color from id string
const COLORS = [
  ['#dbeafe','#1e40af'],['#dcfce7','#166534'],['#fef9c3','#854d0e'],
  ['#fce7f3','#9d174d'],['#ede9fe','#5b21b6'],['#ffedd5','#9a3412'],
  ['#f0fdf4','#14532d'],['#fef2f2','#991b1b'],
];
export function avCol(id) {
  const idx = (id?.charCodeAt(id.length - 1) || 0) % COLORS.length;
  return COLORS[idx];
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function fmtDate(d) {
  return new Date(d).toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function fmtTime(d) {
  return new Date(d).toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' });
}

export function fmtDateTime(d) {
  return new Date(d).toLocaleString('bg-BG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function isMobile() {
  return window.innerWidth <= 640;
}

export const SHIFT_CODES = {
  'Д': { label: 'Дневна 08–20',  bg: '#dbeafe', color: '#1d4ed8', present: true },
  'Н': { label: 'Нощна 20–08',   bg: '#ede9fe', color: '#6d28d9', present: true },
  'Р': { label: 'Редовна 08–17', bg: '#dcfce7', color: '#15803d', present: true },
  'О': { label: 'Отпуска',       bg: '#fef9c3', color: '#a16207', present: false },
  'К': { label: 'Командировка',  bg: '#ffedd5', color: '#c2410c', present: false },
  'Б': { label: 'Болничен',      bg: '#fee2e2', color: '#991b1b', present: false },
};

export function isPresent(shiftCode) {
  return shiftCode ? (SHIFT_CODES[shiftCode]?.present ?? false) : false;
}

export const BARRIER_LABELS = { white: 'Бели', yellow: 'Жълти', grey: 'Сиви' };
export const BARRIER_CLASS  = { white: 'btype-white', yellow: 'btype-yellow', grey: 'btype-grey' };
