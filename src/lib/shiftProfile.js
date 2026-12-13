import { CLIENT_TYPES, SERVICE_TYPES } from './format.js';
import { buildMatcher } from './names.js';
import { str } from './text.js';

/* Suy ra Client type / Service type của nhân viên từ dữ liệu ca dán vào (clientType, priceDescription, giờ làm). */

// priceDescription (chuỗi hoặc mảng) chứa cụm này thì là loại dịch vụ tương ứng
const PRICE_RULES = [
  [/assistance with self[- ]?care/i, 'Personal Care'],
  [/access community,? social|individual social support/i, 'Social Support'],
  [/general house ?cleaning/i, 'Domestic Assistance'],
];
const CLIENT_RULES = [[/ndis/i, 'NDIS'], [/aged[ _-]?care/i, 'Aged Care']];

const NIGHT_FROM = 22 * 60; // 10pm
const NIGHT = 8 * 60; // tới 6am

// Sleepover: ca nằm gọn trong 10pm-6am, hoặc bao trọn cả khoảng đó
export function isSleepover(start, end) {
  const length = (Date.parse(`${end}:00Z`) - Date.parse(`${start}:00Z`)) / 60000;
  if (!(length > 0)) return false;
  const at = Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16));
  const sinceNight = (at - NIGHT_FROM + 1440) % 1440; // số phút kể từ 10pm gần nhất trước đó
  const untilNight = (1440 - sinceNight) % 1440;
  return sinceNight + length <= NIGHT || untilNight + NIGHT <= length;
}

export function typesOfRecord(record, start, end) {
  const price = [].concat(record.priceDescription ?? []).map((x) => (typeof x === 'object' ? JSON.stringify(x) : str(x))).join(' | ');
  const client = str(record.clientType);
  const serviceTypes = PRICE_RULES.filter(([re]) => re.test(price)).map(([, t]) => t);
  if (!/travel paid/i.test(client) && isSleepover(start, end)) serviceTypes.push('Sleepover');
  return { clientTypes: CLIENT_RULES.filter(([re]) => re.test(client)).map(([, t]) => t), serviceTypes };
}

const union = (all, old = [], more = []) => all.filter((t) => old.includes(t) || more.includes(t));

/* Cộng thêm loại mới vào nhân viên khớp tên (không xoá giá trị đã có).
   `only`: chỉ cập nhật đúng nhân viên này. Trả về danh sách mới và số người thay đổi. */
export function applyProfiles(employees, profiles = [], only) {
  const match = buildMatcher(employees);
  const extra = new Map();
  for (const p of profiles) {
    for (const e of match(p.name)) {
      if (only && e !== only) continue;
      const sum = extra.get(e) || { clientTypes: [], serviceTypes: [] };
      sum.clientTypes.push(...p.clientTypes);
      sum.serviceTypes.push(...p.serviceTypes);
      extra.set(e, sum);
    }
  }
  let changed = 0;
  const list = employees.map((e) => {
    const sum = extra.get(e);
    if (!sum) return e;
    const clientTypes = union(CLIENT_TYPES, e.clientTypes, sum.clientTypes);
    const serviceTypes = union(SERVICE_TYPES, e.serviceTypes, sum.serviceTypes);
    if (clientTypes.length === (e.clientTypes || []).length && serviceTypes.length === (e.serviceTypes || []).length) return e;
    changed += 1;
    return { ...e, ...(clientTypes.length && { clientTypes }), ...(serviceTypes.length && { serviceTypes }) };
  });
  return { list, changed };
}
