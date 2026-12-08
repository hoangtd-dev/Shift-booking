/* Xử lý dữ liệu thuần (không đụng DOM): parse, gộp, tìm nhân viên rảnh. */
(function (root) {
  'use strict';

  const str = (v) => (v == null ? '' : String(v).trim());

  // ---------- Tên ----------
  const normName = (s) =>
    str(s).normalize('NFC').replace(/[()"']/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const withoutNickname = (s) => normName(str(s).replace(/\([^)]*\)/g, ' '));

  /* Trả về hàm: tên bất kỳ -> danh sách nhân viên khớp.
     Ưu tiên khớp đúng userName; nếu không có mới thử các biến thể. */
  function buildMatcher(employees) {
    const exact = new Map();
    const alias = new Map();
    const add = (map, key, emp) => {
      if (!key) return;
      if (!map.has(key)) map.set(key, new Set());
      map.get(key).add(emp);
    };
    for (const e of employees) {
      add(exact, normName(e.userName), e);
      const full = `${e.firstName} ${e.lastName}`;
      add(alias, normName(full), e);
      add(alias, withoutNickname(e.userName), e);
      add(alias, withoutNickname(full), e);
    }
    return (name) => {
      const key = normName(name);
      const found = exact.get(key) || alias.get(key) || alias.get(withoutNickname(name));
      return found ? [...found] : [];
    };
  }

  // ---------- Ngày giờ (giữ nguyên giờ địa phương, không đổi múi giờ) ----------
  const pad = (n) => String(n).padStart(2, '0');

  function makeDate(y, m, d) {
    const t = new Date(Date.UTC(y, m - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
    return `${y}-${pad(m)}-${pad(d)}`;
  }

  // Nhận d/M/yyyy hoặc yyyy-MM-dd
  function parseDate(s) {
    let m = str(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return makeDate(+m[3], +m[2], +m[1]);
    m = str(s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    return m ? makeDate(+m[1], +m[2], +m[3]) : null;
  }

  // "2026-12-07T06:00:00" -> "2026-12-07T06:00" (so sánh được bằng chuỗi)
  function normDateTime(s) {
    const m = str(s).match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
    return m ? `${m[1]}T${m[2]}` : null;
  }

  function addDays(date, n) {
    const t = new Date(date + 'T00:00:00Z');
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  }

  const minutes = (dt) => Date.parse(dt + ':00Z') / 60000;

  // ---------- CSV / JSON ----------
  function parseCSV(text) {
    const delim = text.split('\n')[0].includes('\t') ? '\t' : ',';
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"' && cell === '') quoted = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    row.push(cell);
    rows.push(row);
    return rows.filter((r) => r.some((v) => v.trim() !== ''));
  }

  function csvObjects(text) {
    const [head, ...rows] = parseCSV(text);
    return rows.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), str(r[i])])));
  }

  // Chấp nhận: mảng JSON, object bọc mảng, hoặc nhiều object cách nhau bằng dấu phẩy. Còn lại coi là CSV.
  function parseRecords(text, wrapperKey) {
    const t = str(text).replace(/^﻿/, '');
    if (!t) throw new Error('Chưa có dữ liệu để nhập.');
    if (!/^[[{"]/.test(t)) return csvObjects(t);
    let data;
    try {
      data = JSON.parse(t);
    } catch (err) {
      try {
        // đoạn copy dở: `"eventListDetails": [...]` hoặc `{...}, {...},`
        const body = t.replace(/,\s*$/, '');
        data = JSON.parse(body.startsWith('"') ? `{${body}}` : `[${body}]`);
      } catch (_) {
        throw new Error('JSON không hợp lệ: ' + err.message);
      }
    }
    const find = (v, depth) => {
      if (Array.isArray(v)) {
        // mảng chứa các object bọc (vd nhiều response dán liền nhau)
        if (v.some((x) => x && Array.isArray(x[wrapperKey]))) return v.flatMap((x) => x[wrapperKey] || []);
        return v;
      }
      if (!v || typeof v !== 'object' || depth > 3) return null;
      if (Array.isArray(v[wrapperKey])) return v[wrapperKey];
      for (const k of Object.keys(v)) {
        if (k === 'eventResources' || k === 'employeeItems' || k === 'subsidiaries') continue;
        const r = find(v[k], depth + 1);
        if (r) return r;
      }
      return null;
    };
    if (data && !Array.isArray(data) && (data.userId != null || data.originalShiftStart)) return [data];
    const list = find(data, 0);
    if (!list) throw new Error('Không tìm thấy mảng dữ liệu trong JSON.');
    return list;
  }

  // ---------- Rút gọn từng loại record ----------
  function parseEmployees(text) {
    const records = [], errors = [];
    parseRecords(text, 'employees').forEach((r, i) => {
      const firstName = str(r && r.firstName), lastName = str(r && r.lastName);
      const userName = str(r && r.userName) || `${firstName} ${lastName}`.trim();
      if (!userName) return errors.push(`Nhân viên thứ ${i + 1}: thiếu tên.`);
      const userId = str(r.userId) === '' ? null : Number(r.userId);
      const record = { userId: Number.isFinite(userId) ? userId : null, userName, firstName, lastName };
      if (str(r.employmentType)) record.employmentType = str(r.employmentType);
      if (Array.isArray(r.unavailable)) record.unavailable = r.unavailable;
      if (str(r.gender)) record.gender = str(r.gender);
      if (r.pending === true) record.pending = true;
      if (Array.isArray(r.languages)) record.languages = r.languages.map(str).filter(Boolean);
      records.push(record);
    });
    return { records, errors };
  }

  const FREQUENCIES = ['weekly', 'fortnightly', 'monthly'];

  // Chỉ lưu ca lặp lại có trạng thái nằm trong danh sách này
  const STATUSES = ['published', 'cancelled', 'approved', 'invoiced'];
  const isWanted = (s) => STATUSES.includes(str(s.statusLabel).toLowerCase()) && s.isRecurred === true;

  function parseShifts(text) {
    const byId = new Map(), errors = [], skippedIds = new Set();
    parseRecords(text, 'eventListDetails').forEach((r, i) => {
      const id = str(r && r.id);
      const start = normDateTime(r && r.originalShiftStart);
      const end = normDateTime(r && r.originalShiftEnd);
      if (!id || !start || !end) return errors.push(`Ca thứ ${i + 1}: thiếu id hoặc giờ bắt đầu/kết thúc.`);
      const resources = Array.isArray(r.eventResources)
        ? r.eventResources.map((x) => str(x && x.userFullName))
        : str(r.userFullName || r.eventResources).split(';').map(str); // CSV
      const shift = {
        id: Number.isFinite(Number(id)) ? Number(id) : id,
        originalShiftStart: start,
        originalShiftEnd: end,
        statusLabel: str(r.statusLabel),
        clientType: str(r.clientType),
        isRecurred: r.isRecurred === true || str(r.isRecurred).toLowerCase() === 'true',
        eventResources: resources.filter(Boolean).map((userFullName) => ({ userFullName })),
        eventScheduleAddress: str(r.eventScheduleAddress),
      };
      if (FREQUENCIES.includes(str(r.frequency))) shift.frequency = str(r.frequency);
      // CSV có thể ghi mỗi nhân viên của cùng 1 ca trên 1 dòng
      const prev = byId.get(String(shift.id));
      if (prev && !Array.isArray(r.eventResources)) {
        const names = new Set(prev.eventResources.map((x) => x.userFullName));
        shift.eventResources = prev.eventResources.concat(shift.eventResources.filter((x) => !names.has(x.userFullName)));
      }
      if (!isWanted(shift)) {
        byId.delete(String(shift.id));
        skippedIds.add(String(shift.id));
        return;
      }
      skippedIds.delete(String(shift.id));
      byId.set(String(shift.id), shift);
    });
    return { records: [...byId.values()], errors, skippedIds: [...skippedIds] };
  }

  function parseHolidays(text) {
    const t = str(text).replace(/^﻿/, '');
    if (!t) throw new Error('Chưa có dữ liệu để nhập.');
    let rows; // [tên, ngày đầu, ngày cuối, dòng gốc]
    if (t.startsWith('[')) {
      let data;
      try { data = JSON.parse(t); } catch (e) { throw new Error('JSON không hợp lệ: ' + e.message); }
      rows = data.map((r) => [r.name, r.startDate, r.endDate, JSON.stringify(r)]);
    } else {
      const date = '"?(\\d{1,2}/\\d{1,2}/\\d{4}|\\d{4}-\\d{1,2}-\\d{1,2})"?';
      const re = new RegExp(`^(.*?)[\\s,;]+${date}[\\s,;]+${date}[\\s,;]*$`);
      rows = t.split(/\r?\n/).filter((l) => l.trim()).map((line) => {
        const m = line.trim().match(re);
        return m ? [m[1].replace(/^"|"$/g, ''), m[2], m[3], line] : [null, null, null, line];
      });
    }
    const records = [], errors = [];
    rows.forEach(([name, a, b, line], i) => {
      const startDate = parseDate(a), endDate = parseDate(b);
      if (i === 0 && !/\d/.test(line)) return; // dòng tiêu đề
      if (!str(name) || !startDate || !endDate || endDate < startDate) {
        return errors.push(`Dòng ${i + 1} không đọc được: "${line.trim()}"`);
      }
      records.push({ name: str(name).replace(/\s+/g, ' '), startDate, endDate });
    });
    return { records, errors };
  }

  // ---------- Gộp (không trùng) ----------
  function mergeEmployees(old, incoming) {
    const list = old.slice();
    let added = 0, updated = 0;
    for (const e of incoming) {
      let i = e.userId == null ? -1 : list.findIndex((x) => x.userId === e.userId);
      if (i < 0) {
        i = list.findIndex((x) => normName(x.userName) === normName(e.userName) &&
          (x.userId == null || e.userId == null));
      }
      if (i < 0) { list.push(e); added++; }
      else { list[i] = { ...list[i], ...e, userId: e.userId == null ? list[i].userId : e.userId }; updated++; }
    }
    return { list, added, updated };
  }

  function mergeByKey(old, incoming, keyOf) {
    const map = new Map(old.map((x) => [keyOf(x), x]));
    let added = 0, updated = 0;
    for (const x of incoming) {
      if (map.has(keyOf(x))) updated++; else added++;
      map.set(keyOf(x), x);
    }
    return { list: [...map.values()], added, updated };
  }
  const mergeShifts = (old, inc) => mergeByKey(old, inc, (s) => String(s.id));
  const mergeHolidays = (old, inc) =>
    mergeByKey(old, inc, (h) => `${normName(h.name)}|${h.startDate}|${h.endDate}`);

  // ---------- Lịch & tìm người rảnh ----------
  const sortShifts = (shifts) => shifts.slice().sort((a, b) =>
    a.originalShiftStart.localeCompare(b.originalShiftStart) ||
    a.originalShiftEnd.localeCompare(b.originalShiftEnd));

  const isCancelled = (s) => /cancel/i.test(s.statusLabel || '');

  /* Giờ bận riêng lặp lại theo thứ (employee.unavailable: [{day: 0 = thứ 2, start, end, note}])
     trải ra các ngày từ `from` đến `to` (không gồm `to`). Kết thúc <= bắt đầu = sang hôm sau. */
  function busyBlocks(employee, from, to) {
    const blocks = [];
    for (let d = from; d < to; d = addDays(d, 1)) {
      const weekday = (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
      for (const u of employee.unavailable || []) {
        if (u.day !== weekday) continue;
        blocks.push({
          originalShiftStart: `${d}T${u.start}`,
          originalShiftEnd: `${u.end <= u.start ? addDays(d, 1) : d}T${u.end}`,
          note: u.note || '',
        });
      }
    }
    return blocks;
  }

  /* Giờ kết thúc <= giờ bắt đầu nghĩa là ca qua đêm sang ngày hôm sau. */
  function findAvailable(data, { date, start, end, ignoreCancelled = true }) {
    const overnight = end <= start;
    const from = `${date}T${start}`;
    const to = `${overnight ? addDays(date, 1) : date}T${end}`;
    const lastDate = overnight && end !== '00:00' ? addDays(date, 1) : date;
    const match = buildMatcher(data.employees);

    const shiftsOf = new Map(data.employees.map((e) => [e, []]));
    for (const s of sortShifts(data.shifts)) {
      if (ignoreCancelled && isCancelled(s)) continue;
      const people = new Set(s.eventResources.flatMap((r) => match(r.userFullName)));
      people.forEach((e) => shiftsOf.get(e).push(s));
    }
    const onLeave = new Set(data.holidays
      .filter((h) => h.startDate <= lastDate && h.endDate >= date)
      .flatMap((h) => match(h.name)));

    const free = [], busy = [], holiday = [];
    for (const e of data.employees) {
      if (onLeave.has(e)) { holiday.push(e); continue; }
      const mine = shiftsOf.get(e);
      const clash = mine.concat(busyBlocks(e, addDays(date, -1), addDays(date, 2)))
        .filter((s) => s.originalShiftStart < to && s.originalShiftEnd > from);
      if (clash.length) { busy.push({ employee: e, shifts: clash }); continue; }
      // Các ca có phần nằm trong ngày tìm, gần khung giờ nhất đứng đầu
      const gap = (s) => s.originalShiftEnd <= from
        ? minutes(from) - minutes(s.originalShiftEnd)
        : minutes(s.originalShiftStart) - minutes(to);
      const sameDay = mine
        .filter((s) => s.originalShiftStart < `${addDays(date, 1)}T00:00` && s.originalShiftEnd > `${date}T00:00`)
        .sort((a, b) => gap(a) - gap(b));
      free.push({ employee: e, nearest: sameDay[0] || null, others: sameDay.slice(1) });
    }
    free.sort((a, b) => a.employee.userName.localeCompare(b.employee.userName, 'vi'));
    return { free, busy, holiday, overnight };
  }

  // Tên có trong ca làm / nghỉ phép nhưng không khớp nhân viên nào
  function unmatchedNames(data) {
    const match = buildMatcher(data.employees);
    const missing = (names) => [...new Set(names)].filter((n) => !match(n).length).sort();
    return {
      shifts: missing(data.shifts.flatMap((s) => s.eventResources.map((r) => r.userFullName))),
      holidays: missing(data.holidays.map((h) => h.name)),
    };
  }

  // ---------- Khu vực (theo bang + mã bưu điện trong địa chỉ) ----------
  const REGIONS = [
    [2000, 2059, 'Sydney - Nội thành & Inner West'],
    [2060, 2126, 'Sydney - Phía Bắc'],
    [2127, 2162, 'Sydney - Parramatta & lân cận'],
    [2163, 2189, 'Sydney - Tây Nam (Fairfield, Liverpool)'],
    [2190, 2234, 'Sydney - Phía Nam & Bankstown'],
    [2250, 2263, 'NSW - Central Coast'],
    [2280, 2330, 'NSW - Newcastle & Hunter'],
    [2500, 2534, 'NSW - Wollongong & Illawarra'],
    [2555, 2574, 'Sydney - Campbelltown & Camden'],
    [2745, 2786, 'Sydney - Phía Tây (Blacktown, Penrith, Blue Mountains)'],
    [3000, 3210, 'VIC - Melbourne'],
    [4000, 4207, 'QLD - Brisbane'],
    [5000, 5199, 'SA - Adelaide'],
    [6000, 6199, 'WA - Perth'],
  ];
  const UNKNOWN_REGION = 'Chưa xác định';

  function regionOf(address) {
    const m = str(address).match(/\b(NSW|VIC|QLD|SA|WA|TAS|ACT|NT)\s+(\d{4})\b/i);
    if (!m) return UNKNOWN_REGION;
    const found = REGIONS.find(([a, b]) => +m[2] >= a && +m[2] <= b);
    return found ? found[2] : `${m[1].toUpperCase()} - Vùng khác`;
  }

  /* Nhân viên xuất hiện ở mọi khu vực họ có ca làm (địa chỉ là nơi làm ca). */
  function groupByRegion(data) {
    const match = buildMatcher(data.employees);
    const counts = new Map(data.employees.map((e) => [e, new Map()]));
    for (const s of data.shifts) {
      if (isCancelled(s)) continue;
      const region = regionOf(s.eventScheduleAddress);
      if (region === UNKNOWN_REGION) continue;
      new Set(s.eventResources.flatMap((r) => match(r.userFullName)))
        .forEach((e) => counts.get(e).set(region, (counts.get(e).get(region) || 0) + 1));
    }
    const groups = new Map();
    for (const [employee, c] of counts) {
      const regions = [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      for (const [name, count] of regions.length ? regions : [[UNKNOWN_REGION, 0]]) {
        if (!groups.has(name)) groups.set(name, []);
        groups.get(name).push({ employee, count });
      }
    }
    const last = (n) => (n === UNKNOWN_REGION ? 1 : 0);
    return [...groups]
      .sort(([a], [b]) => last(a) - last(b) || a.localeCompare(b, 'vi'))
      .map(([region, people]) => ({
        region,
        people: people.sort((a, b) => a.employee.userName.localeCompare(b.employee.userName, 'vi')),
      }));
  }

  /* Khoảng rảnh của 1 nhân viên trong từng ngày [from, to), trong khung giờ dayStart-dayEnd.
     Ngày nghỉ phép không có giờ rảnh. */
  function freeSlots(data, employee, from, to, dayStart = '06:00', dayEnd = '22:00') {
    const match = buildMatcher(data.employees);
    const isMe = (name) => match(name).includes(employee);
    const mine = sortShifts(data.shifts.filter((s) => !isCancelled(s) && s.eventResources.some((r) => isMe(r.userFullName)))
      .concat(busyBlocks(employee, addDays(from, -1), to)));
    const leave = data.holidays.filter((x) => isMe(x.name));
    const slots = [];
    for (let d = from; d < to; d = addDays(d, 1)) {
      if (leave.some((x) => x.startDate <= d && x.endDate >= d)) continue;
      const close = `${d}T${dayEnd}`;
      let cursor = `${d}T${dayStart}`;
      for (const s of mine) {
        if (s.originalShiftEnd <= cursor || s.originalShiftStart >= close) continue;
        if (s.originalShiftStart > cursor) slots.push({ start: cursor, end: s.originalShiftStart });
        cursor = s.originalShiftEnd;
      }
      if (cursor < close) slots.push({ start: cursor, end: close });
    }
    return slots;
  }

  // ---------- Khoảng cách giữa các suburb ----------
  const STATES = 'NSW|VIC|QLD|SA|WA|TAS|ACT|NT';

  /* rows: AU_SUBURBS. Trả về hàm tìm vị trí từ địa chỉ đầy đủ, tên suburb hoặc postcode. */
  function buildGeo(rows) {
    const byName = new Map(), byPostcode = new Map();
    const order = (r) => r[5] * 10 + (r[1] === 'NSW' ? 0 : 1); // ưu tiên khu dân cư, rồi NSW
    for (const r of rows.slice().sort((a, b) => order(a) - order(b))) {
      if (!byName.has(r[0])) byName.set(r[0], []);
      byName.get(r[0]).push(r);
      if (!byPostcode.has(r[2])) byPostcode.set(r[2], r);
    }
    const point = (r) => r && { name: r[0], state: r[1], postcode: r[2], lat: r[3], lng: r[4] };

    return (text) => {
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
  }

  // Khoảng cách đường chim bay (km)
  function distanceKm(a, b) {
    const rad = Math.PI / 180;
    const x = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(x));
  }

  /* Sắp danh sách người rảnh từ gần tới xa. Có ca trong ngày thì đo từ ca gần giờ nhất;
     không có thì đo từ nơi gần nhất họ từng làm. Không rõ vị trí thì xếp cuối, không loại ai. */
  function sortByDistance(free, data, target, geo) {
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

  // ---------- Lịch tuần (thứ 2 - chủ nhật) ----------
  const weekdayOf = (date) => (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7; // 0 = thứ 2
  const mondayOf = (date) => addDays(date, -weekdayOf(date));

  /* Chu kỳ lặp: weekly (mặc định), fortnightly (tính từ tuần của ca), monthly (cùng thứ tự trong tháng,
     vd thứ 2 lần hai; ca rơi vào lần thứ 5 được hiểu là lần cuối tháng). */
  const frequencyOf = (s) => s.frequency || 'weekly';
  const weekNumber = (date) => Math.round((Date.parse(mondayOf(date)) - Date.parse('1970-01-05')) / 604800000);
  const nthInMonth = (date) => Math.ceil(Number(date.slice(8, 10)) / 7);

  function occursOn(shift, date) {
    const anchor = shift.originalShiftStart.slice(0, 10);
    const frequency = frequencyOf(shift);
    if (frequency === 'fortnightly') return Math.abs(weekNumber(date) - weekNumber(anchor)) % 2 === 0;
    if (frequency === 'monthly') {
      const n = nthInMonth(anchor);
      return n === 5 ? addDays(date, 7).slice(0, 7) !== date.slice(0, 7) : nthInMonth(date) === n;
    }
    return true;
  }

  // Hai ca cùng khóa này được coi là một ca lặp lại
  const patternKey = (s) => {
    const date = s.originalShiftStart.slice(0, 10);
    const frequency = frequencyOf(s);
    const phase = frequency === 'fortnightly' ? Math.abs(weekNumber(date)) % 2
      : frequency === 'monthly' ? nthInMonth(date) : '';
    return [weekdayOf(date), s.originalShiftStart.slice(11), s.originalShiftEnd.slice(11),
      s.eventResources.map((r) => normName(r.userFullName)).sort().join(','), s.eventScheduleAddress,
      frequency, phase].join('|');
  };

  // Mỗi ca lặp lại lấy 1 bản đại diện; có tuần không hủy thì ưu tiên bản không hủy
  function uniqueShifts(shifts) {
    const unique = new Map();
    for (const s of sortShifts(shifts).sort((a, b) => isCancelled(b) - isCancelled(a))) {
      unique.set(patternKey(s), s);
    }
    return [...unique.values()];
  }

  /* Ca lặp lại -> trải lên tuần bắt đầu từ `monday` (kèm tuần liền trước và sau cho ca qua đêm).
     Cùng thứ, giờ, người và địa chỉ ở nhiều tuần chỉ tính 1 lần. */
  function projectWeek(shifts, monday) {
    return sortShifts(uniqueShifts(shifts).flatMap((s) => {
      const date = s.originalShiftStart.slice(0, 10);
      const length = (Date.parse(s.originalShiftEnd.slice(0, 10)) - Date.parse(date)) / 86400000;
      return [-7, 0, 7].map((offset) => addDays(monday, weekdayOf(date) + offset))
        .filter((day) => occursOn(s, day))
        .map((day) => ({
          ...s,
          key: patternKey(s),
          originalShiftStart: `${day}T${s.originalShiftStart.slice(11)}`,
          originalShiftEnd: `${addDays(day, length)}T${s.originalShiftEnd.slice(11)}`,
        }));
    }));
  }

  /* Ngày nghỉ phép thì không có ca: gỡ người đang nghỉ khỏi ca ngày đó (ca không còn ai thì bỏ).
     Chỉ áp dụng khi hiển thị / tính toán, dữ liệu đã lưu giữ nguyên. */
  function withoutLeave(data, shifts) {
    if (!data.holidays.length) return shifts;
    const match = buildMatcher(data.employees);
    return shifts.flatMap((s) => {
      const date = s.originalShiftStart.slice(0, 10);
      const away = data.holidays.filter((x) => x.startDate <= date && x.endDate >= date);
      if (!away.length) return [s];
      const people = new Set(away.flatMap((x) => match(x.name)));
      const names = new Set(away.map((x) => normName(x.name)));
      const present = s.eventResources.filter((r) =>
        !names.has(normName(r.userFullName)) && !match(r.userFullName).some((e) => people.has(e)));
      if (present.length === s.eventResources.length) return [s];
      return present.length ? [{ ...s, eventResources: present }] : [];
    });
  }

  // ---------- Cảnh báo theo SCHADS Award (MA000100) ----------
  const MEAL_GAP = 60; // phút; nghỉ ngắn hơn hoặc bằng mức này coi là nghỉ giữa ca, không phải broken shift

  /* Kiểm tra 1 tuần. `shifts` là kết quả projectWeek(…, monday).
     level: 'high' = có vẻ vi phạm, 'medium' = cần kiểm tra / cần thỏa thuận hoặc trả overtime. */
  function checkAward(data, shifts, monday) {
    shifts = withoutLeave(data, shifts);
    const match = buildMatcher(data.employees);
    const nextMonday = addDays(monday, 7);
    const DAY = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
    const dayName = (t) => DAY[weekdayOf(new Date(t * 60000).toISOString().slice(0, 10))];
    const hours = (m) => `${Math.round(m / 6) / 10} giờ`;
    const start = minutes(`${monday}T00:00`), end = minutes(`${nextMonday}T00:00`);

    return data.employees.map((employee) => {
      const type = employee.employmentType || 'casual';
      const issues = [];
      const add = (rule, level, text) => issues.push({ rule, level, text });
      const mine = shifts.filter((s) => !isCancelled(s) && s.eventResources.some((r) => match(r.userFullName).includes(employee)))
        .map((s) => [minutes(s.originalShiftStart), minutes(s.originalShiftEnd)])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);

      // gộp ca chồng / nối tiếp thành khoảng làm việc liên tục
      const periods = [];
      for (const [a, b] of mine) {
        const last = periods[periods.length - 1];
        if (last && a < last[1]) {
          if (a >= start && a < end) add('overlap', 'high', `${dayName(a)}: hai ca bị trùng giờ.`);
          last[1] = Math.max(last[1], b);
        } else if (last && a - last[1] <= MEAL_GAP) last[1] = Math.max(last[1], b);
        else periods.push([a, b]);
      }
      // các khoảng bắt đầu cùng ngày là một ca (nhiều khoảng = broken shift)
      const days = [];
      for (const p of periods) {
        const key = Math.floor(p[0] / 1440);
        const last = days[days.length - 1];
        if (last && last.key === key) last.parts.push(p);
        else days.push({ key, parts: [p] });
      }

      let total = 0, broken = 0, worked = new Set();
      days.forEach((d, i) => {
        const first = d.parts[0][0], last = d.parts[d.parts.length - 1][1];
        if (first < start || first >= end) return;
        const name = dayName(first);
        const work = d.parts.reduce((n, [a, b]) => n + b - a, 0);
        total += work;
        for (const [a, b] of d.parts) {
          for (let t = Math.floor(a / 1440); t <= Math.floor((b - 1) / 1440); t++) worked.add(t);
          if (b - a < 120) add('minimum', 'medium', `${name}: một đợt làm chỉ ${hours(b - a)}, vẫn phải trả tối thiểu 2 giờ (part-time/casual).`);
        }
        const limit = type === 'full-time' ? 8 : 10;
        if (work > limit * 60) {
          add('daily', work > 600 ? 'high' : 'medium', `${name}: làm ${hours(work)}, quá ${limit} giờ/ngày (overtime).`);
        }
        if (d.parts.length > 1) {
          broken++;
          if (last - first > 720) add('span', 'high', `${name}: broken shift trải dài ${hours(last - first)}, quá 12 giờ (phần vượt trả gấp đôi).`);
          if (d.parts.length > 3) add('breaks', 'high', `${name}: broken shift có ${d.parts.length - 1} lần nghỉ, tối đa là 2.`);
          else if (d.parts.length === 3) add('breaks', 'medium', `${name}: broken shift có 2 lần nghỉ, cần nhân viên đồng ý.`);
        }
        const next = days[i + 1];
        if (next) {
          const rest = next.parts[0][0] - last;
          if (rest < 600) {
            add('rest', rest < 480 ? 'high' : 'medium', `${name} → ${dayName(next.parts[0][0])}: chỉ nghỉ ${hours(rest)} giữa hai ca ` +
              (rest < 480 ? '(tối thiểu 10 giờ).' : '(tối thiểu 10 giờ; 8 giờ chỉ khi có thỏa thuận).'));
          }
        }
      });

      if (total > 38 * 60) add('weekly', 'high', `Tổng ${hours(total)} trong tuần, quá 38 giờ (overtime).`);
      if (broken >= 3) add('brokenMany', 'medium', `${broken} ngày broken shift trong tuần.`);
      const daysOff = 7 - [...worked].filter((t) => t * 1440 >= start && t * 1440 < end).length;
      if (type !== 'casual' && daysOff < 2) {
        add('daysOff', 'medium', `Chỉ có ${daysOff} ngày nghỉ trọn trong tuần (cần 2, hoặc 4 trong 2 tuần).`);
      }
      issues.sort((a, b) => (a.level === b.level ? 0 : a.level === 'high' ? -1 : 1));
      return { employee, total: total / 60, broken, issues };
    });
  }

  /* Nhập ca cho riêng `employee`: THAY TOÀN BỘ ca hiện có của người này bằng ca trong file.
     Ca của người khác giữ nguyên; ca làm chung chỉ gỡ / thêm đúng người này. */
  function importShiftsFor(data, employee, parsed) {
    const match = buildMatcher(data.employees);
    const isMine = (r) => match(r.userFullName).includes(employee);
    const incoming = new Map(parsed.records.filter((s) => s.eventResources.some(isMine))
      .map((s) => [String(s.id), s]));
    const saved = incoming.size;

    const list = [];
    let replaced = 0;
    for (const old of data.shifts) {
      const others = old.eventResources.filter((r) => !isMine(r));
      const hadMe = others.length < old.eventResources.length;
      if (hadMe) replaced++;
      const next = incoming.get(String(old.id));
      if (next) {
        if (old.frequency && !next.frequency) next.frequency = old.frequency;
        list.push({ ...next, eventResources: others.concat(next.eventResources.filter(isMine)) });
        incoming.delete(String(old.id));
      } else if (!hadMe) list.push(old);
      else if (others.length) list.push({ ...old, eventResources: others });
    }
    for (const s of incoming.values()) list.push({ ...s, eventResources: s.eventResources.filter(isMine) });
    return { list, saved, replaced };
  }

  /* Cảnh báo + tổng giờ 1 tuần và 2 tuần (tuần chọn + tuần kế tiếp) cho từng nhân viên. */
  function awardReport(data, monday) {
    const next = addDays(monday, 7);
    const second = new Map(checkAward(data, projectWeek(data.shifts, next), next).map((r) => [r.employee, r.total]));
    return checkAward(data, projectWeek(data.shifts, monday), monday).map((r) => {
      const fortnight = r.total + second.get(r.employee);
      const issues = r.issues.slice();
      if (fortnight > 76) {
        issues.unshift({ level: 'high', text: `Tổng ${Math.round(fortnight * 10) / 10} giờ trong 2 tuần, quá 76 giờ (overtime).` });
      }
      return { ...r, fortnight, issues };
    });
  }

  /* Checklist SCHADS cho 1 nhân viên trong 2 tuần. listFor(thứ 2) trả về các ca có ngày thật của tuần đó. */
  function checklist(data, employee, monday, listFor) {
    const one = { ...data, employees: data.employees };
    const results = [monday, addDays(monday, 7)].map((m) =>
      checkAward(one, listFor(m), m).find((r) => r.employee === employee));
    const type = employee.employmentType || 'casual';
    const fortnight = results[0].total + results[1].total;
    const rules = [
      ['weekly', 'Không quá 38 giờ mỗi tuần'],
      ['fortnight', 'Không quá 76 giờ trong 2 tuần'],
      ['daily', `Không quá ${type === 'full-time' ? 8 : 10} giờ mỗi ngày`],
      ['rest', 'Nghỉ ít nhất 10 giờ giữa hai ca'],
      ['daysOff', 'Có ít nhất 2 ngày nghỉ mỗi tuần'],
      ['span', 'Broken shift trải không quá 12 giờ'],
      ['breaks', 'Broken shift tối đa 1 lần nghỉ (2 lần nếu đồng ý)'],
      ['brokenMany', 'Dưới 3 ngày broken shift mỗi tuần'],
      ['minimum', 'Mỗi đợt làm ít nhất 2 giờ'],
      ['overlap', 'Không có ca trùng giờ'],
    ];
    const items = rules.map(([rule, label]) => {
      const issues = results.flatMap((r, i) => r.issues.filter((x) => x.rule === rule)
        .map((x) => ({ level: x.level, text: `Tuần ${i + 1} · ${x.text}` })));
      if (rule === 'fortnight' && fortnight > 76) {
        issues.push({ level: 'high', text: `Tổng ${Math.round(fortnight * 10) / 10} giờ trong 2 tuần.` });
      }
      let status = issues.some((x) => x.level === 'high') ? 'fail' : issues.length ? 'warn' : 'pass';
      if (rule === 'daysOff' && type === 'casual') status = 'skip';
      return { rule, label, status, issues };
    });
    return { weeks: results.map((r) => r.total), broken: results.map((r) => r.broken), fortnight, items };
  }

  // ---------- Gợi ý người thay ca ----------
  const clock = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

  // Cảnh báo SCHADS phát sinh thêm nếu `employee` nhận ca `added`
  function newIssues(data, employee, added, monday) {
    const report = (shifts) => {
      const view = { ...data, shifts };
      const of = (m) => checkAward(view, projectWeek(shifts, m), m).find((r) => r.employee === employee);
      const previous = of(addDays(monday, -7)), current = of(monday), next = of(addDays(monday, 7));
      // tuần trước chỉ cần xét nghỉ giữa ca (Chủ nhật -> Thứ 2)
      const issues = current.issues.concat(previous.issues.filter((i) => i.rule === 'rest' && i.text.startsWith('Chủ nhật')));
      const fortnight = current.total + next.total;
      if (fortnight > 76) {
        issues.push({ rule: 'fortnight', level: 'high', text: `Tổng ${Math.round(fortnight * 10) / 10} giờ trong 2 tuần, quá 76 giờ.` });
      }
      return { issues, total: current.total, fortnight };
    };
    const before = report(data.shifts);
    const after = report(data.shifts.concat(added));
    const known = new Set(before.issues.map((i) => i.text));
    return { issues: after.issues.filter((i) => !known.has(i.text)), total: after.total, fortnight: after.fortnight };
  }

  /* shift: ca có ngày thật trong tuần cần thay. window: {from, to} nếu khách cho đổi giờ.
     Người phải làm thêm việc vi phạm (mức high) bị loại; mức medium vẫn hiện kèm ghi chú. */
  function suggestReplacements(data, shift, { window: range, gender, geo }) {
    const date = shift.originalShiftStart.slice(0, 10);
    const monday = mondayOf(date);
    const original = shift.originalShiftStart.slice(11);
    const length = minutes(shift.originalShiftEnd) - minutes(shift.originalShiftStart);
    const starts = [];
    if (range) {
      for (let t = toMinutes(range.from); t + length <= toMinutes(range.to); t += 30) starts.push(t);
    } else starts.push(toMinutes(original));

    const match = buildMatcher(data.employees);
    const current = new Set(shift.eventResources.flatMap((r) => match(r.userFullName)));
    const view = { ...data, shifts: withoutLeave(data, projectWeek(data.shifts, monday)) };
    const target = geo ? geo(shift.eventScheduleAddress) : null;
    const distanceFrom = (list) => (target ? sortByDistance(list, view, target, geo) : list);

    const options = new Map(); // nhân viên -> các khung giờ nhận được
    for (const t of starts) {
      const start = clock(t), end = clock((t + length) % 1440);
      for (const f of distanceFrom(findAvailable(view, { date, start, end }).free)) {
        if (current.has(f.employee) || (gender && (f.employee.gender || 'female') !== gender)) continue;
        if (!options.has(f.employee)) options.set(f.employee, []);
        options.get(f.employee).push({ ...f, start, end, shift: Math.abs(t - toMinutes(original)) });
      }
    }

    const rejected = [];
    const candidates = [];
    for (const [employee, slots] of options) {
      let best = null;
      // thử khung giờ gần giờ gốc trước, dừng khi gặp khung không phát sinh cảnh báo
      for (const slot of slots.sort((a, b) => a.shift - b.shift)) {
        const added = {
          ...shift,
          id: 'suggestion',
          originalShiftStart: `${date}T${slot.start}`,
          originalShiftEnd: `${slot.end <= slot.start ? addDays(date, 1) : date}T${slot.end}`,
          eventResources: [{ userFullName: employee.userName }],
        };
        const check = newIssues(data, employee, added, monday);
        const score = check.issues.reduce((n, i) => n + (i.level === 'high' ? 100 : 1), 0);
        if (!best || score < best.score) best = { ...slot, ...check, score };
        if (!score) break;
      }
      const result = { employee, ...best, otherTimes: slots.length - 1 };
      (best.score >= 100 ? rejected : candidates).push(result);
    }
    const km = (c) => (c.distance ? c.distance.km : Infinity);
    candidates.sort((a, b) => (a.score ? 1 : 0) - (b.score ? 1 : 0) ||
      (km(a) < km(b) ? -1 : km(a) > km(b) ? 1 : 0) || a.total - b.total);

    // khoảng cách của người đang làm, để so sánh
    const others = { ...view, shifts: view.shifts.filter((s) => s.originalShiftStart !== shift.originalShiftStart) };
    const now = target ? sortByDistance([...current].map((employee) => ({
      employee,
      nearest: others.shifts.find((s) => s.originalShiftStart.slice(0, 10) === date &&
        s.eventResources.some((r) => match(r.userFullName).includes(employee))) || null,
    })), others, target, geo) : [];
    return { candidates, rejected, current: now };
  }

  const api = {
    suggestReplacements,
    withoutLeave,
    checklist,
    awardReport, uniqueShifts, frequencyOf,
    busyBlocks,
    importShiftsFor,
    patternKey, checkAward,
    weekdayOf, mondayOf, projectWeek,
    buildGeo, distanceKm, sortByDistance,
    freeSlots,
    regionOf, groupByRegion, isWanted,
    normName, buildMatcher, parseDate, addDays, parseEmployees, parseShifts, parseHolidays,
    mergeEmployees, mergeShifts, mergeHolidays, sortShifts, isCancelled, findAvailable, unmatchedNames,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Roster = api;
})(this);
