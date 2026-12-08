import { addDays, weekdayOf } from './dates.js';
import { frequencyOf } from './recurrence.js';

export const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
export const FREQUENCY_OPTIONS = [['weekly', 'Hằng tuần'], ['fortnightly', '2 tuần/lần'], ['monthly', 'Hằng tháng']];
export const TYPE_OPTIONS = [['casual', 'Casual'], ['part-time', 'Part-time'], ['full-time', 'Full-time']];
export const GENDER_OPTIONS = [['female', 'Female'], ['male', 'Male']];
export const LANGUAGES = ['Vietnamese', 'English', 'Cambodia', 'Chinese'];

export const labelOf = (options, value) => (options.find(([v]) => v === value) || [])[1] || value;
export const frequencyLabel = (s) => labelOf(FREQUENCY_OPTIONS, frequencyOf(s));
// Chưa chọn thì coi là female / casual
export const genderOf = (e) => e.gender || 'female';
export const typeOf = (e) => e.employmentType || 'casual';

export const todayDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const fmtDate = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
export const dayOf = (s) => DAYS[weekdayOf(s.originalShiftStart.slice(0, 10))];
export const timeRange = (s) => `${s.originalShiftStart.slice(11)} - ${s.originalShiftEnd.slice(11)}`;
export const staffNames = (s) => s.eventResources.map((r) => r.userFullName).join(', ') || 'Chưa phân công';
export const hoursText = (n) => `${Math.round(n * 10) / 10} giờ`;
export const inWeek = (s, monday) => {
  const d = s.originalShiftStart.slice(0, 10);
  return d >= monday && d <= addDays(monday, 6);
};

export const suburb = (address) => {
  const m = address.match(/([^,]+?)\s+(?:NSW|VIC|QLD|SA|WA|TAS|ACT|NT)\s+\d{4}/i);
  return m ? m[1].trim() : address;
};
export const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
export const distanceText = (d) => `${d.km < 0.5 ? 'Cùng khu' : `${d.km.toFixed(1)} km`} · ${
  d.sameDay ? 'từ ca trong ngày ở' : 'từng làm ở'} ${titleCase(d.place)}`;

export const initials = (name) => {
  const words = name.replace(/\([^)]*\)/g, ' ').trim().split(/\s+/);
  return ((words[0][0] || '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
};
export const colorOf = (text) => `hsl(${[...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7)}, 55%, 42%)`;
