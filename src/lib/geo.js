import { str } from './text.js';
import { buildMatcher } from './names.js';

// ---------- Khoảng cách giữa các suburb ----------
const STATES = 'NSW|VIC|QLD|SA|WA|TAS|ACT|NT';

/* rows: AU_SUBURBS. Trả về hàm tìm vị trí từ địa chỉ đầy đủ, tên suburb hoặc postcode. */
export function buildGeo(rows) {
  const byName = new Map(), byPostcode = new Map();
  const order = (r) => r[5] * 10 + (r[1] === 'NSW' ? 0 : 1); // ưu tiên khu dân cư, rồi NSW
  for (const r of rows.slice().sort((a, b) => order(a) - order(b))) {
    if (!byName.has(r[0])) byName.set(r[0], []);
    byName.get(r[0]).push(r);
    if (!byPostcode.has(r[2])) byPostcode.set(r[2], r);
  }
  const point = (r) => r && { name: r[0], state: r[1], postcode: r[2], lat: r[3], lng: r[4] };

  const find = (text) => {
    let t = str(text).toUpperCase().replace(/,?\s*AUSTRALIA\s*$/, '').replace(/\s+/g, ' ');
    const postcode = (t.match(/\b\d{4}$/) || [])[0];
    if (postcode) t = t.slice(0, -4).trim();
    const state = (t.match(new RegExp(`\\b(${STATES})$`)) || [])[1];
    if (state) t = t.slice(0, -state.length);
    const words = t.split(',').map((x) => x.trim()).filter(Boolean).pop();
    const parts = words ? words.split(' ') : [];
    // địa chỉ có thể thiếu dấu phẩy: thử cụm từ dài nhất ở cuối trước
    for (let i = 0; i < parts.length; i++) {
      const found = (byName.get(parts.slice(i).join(' ')) || []).filter((r) => !state || r[1] === state);
      if (found.length) return point(found.find((r) => r[2] === postcode) || found[0]);
    }
    return point(byPostcode.get(postcode)) || null;
  };
  const cache = new Map(); // cùng một địa chỉ được tra rất nhiều lần
  return (text) => {
    if (!cache.has(text)) cache.set(text, find(text));
    return cache.get(text);
  };
}

// Khoảng cách đường chim bay (km)
export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const x = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

/* Sắp danh sách người rảnh từ gần tới xa. Có ca trong ngày thì đo từ ca gần giờ nhất;
   không có thì đo từ nơi gần nhất họ từng làm. Không rõ vị trí thì xếp cuối, không loại ai. */
export function sortByDistance(free, data, target, geo) {
  const match = buildMatcher(data.employees);
  const worked = new Map(data.employees.map((e) => [e, []]));
  for (const s of data.shifts) {
    s.eventResources.flatMap((r) => match(r.userFullName)).forEach((e) => worked.get(e).push(s.eventScheduleAddress));
  }
  const measure = (address) => {
    const p = geo(address);
    return p ? { km: distanceKm(target, p), place: p.name } : null;
  };
  return free.map((f) => {
    let near = f.nearest && measure(f.nearest.eventScheduleAddress);
    let sameDay = !!near;
    if (!near) {
      near = worked.get(f.employee).map(measure).filter(Boolean).sort((a, b) => a.km - b.km)[0] || null;
      sameDay = false;
    }
    return { ...f, distance: near && { ...near, sameDay } };
  }).sort((a, b) => (a.distance ? a.distance.km : Infinity) - (b.distance ? b.distance.km : Infinity));
}

/* Thứ tự người rảnh khi tìm staff. Khoảng cách là chính; trong phạm vi nearKm thì người chưa có ca trong ngày
   đứng trước (đỡ tạo broken shift). Xa hơn nearKm chỉ xét gần → xa. Không rõ vị trí xếp cuối.
   Không tìm theo suburb thì chỉ xét có ca hay chưa. item: { distance: {km} | null, free: Map(ngày -> { nearest }) } */
export function rankAvailable(hasTarget, nearKm = 7) {
  const km = (r) => (r.distance ? r.distance.km : Infinity);
  const tier = (r) => ((!hasTarget || km(r) <= nearKm) && ![...r.free.values()].some((f) => f.nearest) ? 0 : 1);
  return (a, b) => tier(a) - tier(b) || (hasTarget && km(a) !== km(b) ? (km(a) < km(b) ? -1 : 1) : 0);
}
