import { addDays, weekdayOf } from './dates.js';
import { frequencyOf } from './recurrence.js';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const FREQUENCY_OPTIONS = [['weekly', 'Weekly'], ['fortnightly', 'Fortnightly'], ['monthly', 'Monthly']];
export const TYPE_OPTIONS = [['casual', 'Casual'], ['part-time', 'Part-time'], ['full-time', 'Full-time']];
export const GENDER_OPTIONS = [['female', 'Female'], ['male', 'Male']];
export const PERFORMANCE_OPTIONS = [['outstanding', 'Outstanding'], ['consistent', 'Consistent'], ['developing', 'Developing']];
export const PERFORMANCE_TONE = { outstanding: 'ok', consistent: 'brand', developing: 'warn' };
export const CLIENT_TYPES = ['NDIS', 'Aged Care']; // một staff có thể phục vụ một hoặc nhiều loại
export const SERVICE_TYPES = ['Personal Care', 'Domestic Assistance', 'Social Support', 'Sleepover']; // một staff có thể làm một hoặc nhiều loại
export const LANGUAGES = ['Vietnamese', 'English', 'Cambodia', 'Chinese'];

export const labelOf = (options, value) => (options.find(([v]) => v === value) || [])[1] || value;
export const frequencyLabel = (s) => labelOf(FREQUENCY_OPTIONS, frequencyOf(s));
// Chưa chọn thì coi là female / casual
export const genderOf = (e) => e.gender || 'female';
/* Các mục duyệt (Approval). Mục có `auto` tự xong khi nhân viên đã có dữ liệu đó (ngôn ngữ, giờ bận);
   mục khác admin tự đánh dấu và lưu ngày (true = đã duyệt từ bản cũ, không rõ ngày).
   Pending cho tới khi tất cả xong. */
export const REVIEWS = [
  { id: 'scheduleReviewed', label: 'Current schedule review' },
  { id: 'languageReviewed', label: 'Speaking language review', auto: (e) => (e.languages || []).length > 0, autoNote: 'Speaking language is filled in' },
  { id: 'busyReviewed', label: 'Personal busy time check', auto: (e) => (e.unavailable || []).length > 0, autoNote: 'Busy time is filled in' },
  // onlyAuto: chỉ xong khi đang có dữ liệu (xoá dữ liệu thì thành chưa xong), không đánh dấu tay được
  { id: 'performanceReviewed', label: 'Performance confirmed', auto: (e) => Boolean(e.performance), autoNote: 'Performance is filled in', onlyAuto: true },
  { id: 'clientTypeReviewed', label: 'Client type', auto: (e) => (e.clientTypes || []).length > 0, autoNote: 'Client type is filled in', onlyAuto: true },
  { id: 'serviceTypeReviewed', label: 'Service type', auto: (e) => (e.serviceTypes || []).length > 0, autoNote: 'Service type is filled in', onlyAuto: true },
];
// Nguồn nhân viên: của công ty (mặc định, không lưu) hoặc thuê ngoài (source = tên nơi thuê)
export const SOURCE_OPTIONS = [['own', 'Own'], ['TCG', 'External (TCG)']];
export const sourceOf = (e) => (e.source === 'TCG' ? 'TCG' : 'own');
export const isExternal = (e) => sourceOf(e) !== 'own';
export const isAuto = (e, r) => Boolean(r.auto?.(e));
// Giá trị của một mục: ngày / true nếu xong, '' nếu chưa
export const reviewValue = (e, r) => (!r.onlyAuto && e[r.id]) || (isAuto(e, r) ? true : '');
// Số mục đã xong / tổng, và phần trăm
export const reviewProgress = (e) => {
  const done = REVIEWS.filter((r) => reviewValue(e, r)).length;
  return { done, total: REVIEWS.length, percent: Math.round((done / REVIEWS.length) * 100) };
};
export const isPending = (e) => REVIEWS.some((r) => !reviewValue(e, r));
// Ngày xong gần nhất ('' nếu chưa có ngày)
export const lastReviewDate = (e) => REVIEWS.map((r) => e[r.id]).filter((v) => typeof v === 'string').sort().pop() || '';
export const typeOf = (e) => e.employmentType || 'casual';

export const todayDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const fmtDate = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
export const dayOf = (s) => DAYS[weekdayOf(s.originalShiftStart.slice(0, 10))];
export const timeRange = (s) => `${s.originalShiftStart.slice(11)} - ${s.originalShiftEnd.slice(11)}`;
export const staffNames = (s) => s.eventResources.map((r) => r.userFullName).join(', ') || 'Unassigned';
export const hoursText = (n) => `${Math.round(n * 10) / 10} hours`;
export const inWeek = (s, monday) => {
  const d = s.originalShiftStart.slice(0, 10);
  return d >= monday && d <= addDays(monday, 6);
};

export const suburb = (address) => {
  const m = address.match(/([^,]+?)\s+(?:NSW|VIC|QLD|SA|WA|TAS|ACT|NT)\s+\d{4}/i);
  return m ? m[1].trim() : address;
};
export const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
export const distanceText = (d) => `${d.km < 0.5 ? 'Same area' : `${d.km.toFixed(1)} km`} · ${
  d.sameDay ? 'from a same-day shift in' : 'has worked in'} ${titleCase(d.place)}`;

// "Ai sửa gần nhất" do server gắn vào từng bản ghi (updatedBy / updatedAt)
export const updatedByOf = (r) => r.updatedBy || '—';
export const updatedWhenOf = (r) => {
  const at = r.updatedAt && !Number.isNaN(Date.parse(r.updatedAt)) ? new Date(r.updatedAt) : null;
  return at ? at.toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' }) : '';
};
export const updatedLabel = (r) => (r.updatedBy ? `${r.updatedBy} · ${updatedWhenOf(r)}` : '—');
