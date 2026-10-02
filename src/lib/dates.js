/* Работа с датами вида "2026-06-10".
   Всё считаем в ЛОКАЛЬНОМ времени. Раньше использовался toISOString() и
   new Date("2026-06-10") — это UTC, из-за чего после полуночи «сегодня»
   оказывалось вчера, а в календаре ролики съезжали на соседний день. */

const pad = (n) => String(n).padStart(2, "0");

export const toDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = () => toDay(new Date());

export function parseDay(s) {
  if (!s || typeof s !== "string") return null;
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function startOfWeek(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/* Сколько дней от сегодня до даты: 0 — сегодня, отрицательное — в прошлом */
export function daysFromToday(s) {
  const d = parseDay(s);
  if (!d) return null;
  return Math.round((d - parseDay(today())) / 86400000);
}

/* Входит ли день в отрезок [from, to] (обе границы — Date на полночь) */
export function dayIn(s, from, to) {
  const d = parseDay(s);
  return Boolean(d) && d >= from && d <= to;
}

export const MONTHS = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const MONTHS_GEN = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
export const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
export const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const WEEKDAYS_FULL = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];

/* "12 июн" */
export function fmtDay(s) {
  const d = parseDay(s);
  return d ? `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}` : "";
}

/* "среда, 2 окт" */
export function fmtToday() {
  const d = new Date();
  return `${WEEKDAYS_FULL[d.getDay()]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
}

/* Подпись к сроку: «сегодня», «завтра», «через 3 дн», «просрочено 2 дн» */
export function dueLabel(n) {
  if (n === null || n === undefined) return "";
  if (n === 0) return "сегодня";
  if (n === 1) return "завтра";
  if (n === -1) return "вчера";
  return n < 0 ? `просрочено ${-n} дн` : `через ${n} дн`;
}
