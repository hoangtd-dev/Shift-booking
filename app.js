/* Giao diện + lưu trữ localStorage. */
(function () {
  'use strict';
  const R = window.Roster;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const KINDS = {
    employees: { label: 'nhân viên', parse: R.parseEmployees, merge: R.mergeEmployees },
    shifts: { label: 'ca làm', parse: R.parseShifts, merge: R.mergeShifts },
    holidays: { label: 'kỳ nghỉ', parse: R.parseHolidays, merge: R.mergeHolidays },
  };

  const data = {};
  const loadErrors = [];
  for (const key of Object.keys(KINDS)) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || '[]');
      data[key] = Array.isArray(v) ? v : [];
    } catch (e) {
      data[key] = [];
      loadErrors.push(`Không đọc được dữ liệu "${key}" đã lưu.`);
    }
  }

  function save(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (e) {
      throw new Error('Không lưu được: bộ nhớ trình duyệt đã đầy hoặc bị chặn. Hãy xuất backup rồi xóa bớt ca cũ.');
    }
    data[key] = list;
  }

  // Gỡ khỏi localStorage các ca không thỏa điều kiện (kể cả dữ liệu lưu từ trước)
  function dropUnwanted() {
    const wanted = data.shifts.filter(R.isWanted);
    if (wanted.length === data.shifts.length) return;
    try { save('shifts', wanted); } catch (e) { loadErrors.push(e.message); }
  }

  // Tạo phần tử; chuỗi luôn được chèn dạng text nên không lo chèn HTML từ dữ liệu
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    Object.assign(el, attrs || {});
    el.append(...children.flat().filter((c) => c != null && c !== false));
    return el;
  }

  const fmtDate = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
  const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
  const todayDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  let week = R.mondayOf(todayDate()); // tuần dùng để đối chiếu nghỉ phép
  const weekView = () => ({ ...data, shifts: R.withoutLeave(data, R.projectWeek(data.shifts, week)) });
  const timeRange = (s) => `${s.originalShiftStart.slice(11)} - ${s.originalShiftEnd.slice(11)}`;
  const staffNames = (s) => s.eventResources.map((r) => r.userFullName).join(', ') || 'Chưa phân công';

  const FREQUENCY_LABELS = [['weekly', 'Hằng tuần'], ['fortnightly', '2 tuần/lần'], ['monthly', 'Hằng tháng']];
  const frequencyOptions = (value) => FREQUENCY_LABELS.map(([v, label]) => h('option', { value: v, selected: v === value }, label));
  const frequencyLabel = (s) => FREQUENCY_LABELS.find(([v]) => v === R.frequencyOf(s))[1];
  const hoursText = (n) => `${Math.round(n * 10) / 10} giờ`;

  // ---------- Loading ----------
  /* Hiện vòng quay trong khi chạy `work`; giữ tối thiểu 0,4 giây để không chớp nháy. */
  async function withLoading(text, work) {
    $('#loading-text').textContent = text;
    $('#loading').hidden = false;
    const minimum = new Promise((r) => setTimeout(r, 400));
    try {
      await new Promise((r) => setTimeout(r, 30)); // để trình duyệt kịp vẽ
      return await work();
    } finally {
      await minimum;
      $('#loading').hidden = true;
    }
  }

  // ---------- Xem lịch ----------
  // Nhân viên đang xem: null = chưa chọn (lấy người đầu tiên), '' = tất cả
  let selected = null;

  const initials = (name) => {
    const words = name.replace(/\([^)]*\)/g, ' ').trim().split(/\s+/);
    return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  };
  const colorOf = (text) => `hsl(${[...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7)}, 55%, 42%)`;

  function avatarOf(name) {
    const avatar = h('span', { className: 'avatar' }, initials(name));
    avatar.style.background = colorOf(name);
    return avatar;
  }

  function renderPeople() {
    const names = data.employees.map((e) => e.userName).sort((a, b) => a.localeCompare(b, 'vi'));
    if (selected === null || (selected && !names.includes(selected))) selected = names[0] || null;
    const term = R.normName($('#p-search').value);
    const button = (value, label, badge) => {
      const avatar = h('span', { className: 'avatar' }, badge);
      avatar.style.background = value ? colorOf(value) : '#64748b';
      return h('button', {
        type: 'button',
        className: 'person-item' + (selected === value ? ' active' : ''),
        onclick: () => { selected = value; renderSchedule(); },
      }, avatar, h('span', null, label), pendingBadge(data.employees.find((e) => e.userName === value)));
    };
    $('#people').replaceChildren(button('', 'Tất cả nhân viên', '∗'),
      ...names.filter((n) => R.normName(n).includes(term)).map((n) => button(n, n, initials(n))));
    $('#who').textContent = selected || 'Tất cả nhân viên';
  }

  function renderSchedule() {
    renderPeople();
    const name = R.normName(selected || '');
    const match = R.buildMatcher(data.employees);
    const list = weekView().shifts.filter((s) => {
      const d = s.originalShiftStart.slice(0, 10);
      if (d < week || d > R.addDays(week, 6)) return false;
      return !name || s.eventResources.some((r) =>
        [r.userFullName, ...match(r.userFullName).map((e) => e.userName)].some((n) => R.normName(n).includes(name)));
    });

    $('#schedule-count').textContent = data.shifts.length
      ? `${list.length} ca trong tuần này`
      : 'Chưa có ca nào được lưu. Thêm ca ở "＋ Thêm ca làm" hoặc trang chi tiết nhân viên.';
    $('#f-week').value = week;
    $('#q-week').value = week;
    const box = $('#schedule');
    renderCalendar(list, name);
    box.replaceChildren();
    if (!list.length) {
      box.append(h('p', { className: 'card muted' },
        data.shifts.length ? 'Nhân viên này không có ca nào.'
          : 'Chưa có ca nào được lưu. Chỉ ca lặp lại có trạng thái Published, Cancelled, Approved hoặc Invoiced mới được lấy.'));
      return;
    }
    const cell = (label, text) => {
      const td = h('td', null, text);
      td.dataset.label = label;
      return td;
    };
    const body = h('tbody');
    let day = '';
    for (const s of list) {
      const d = DAYS[R.weekdayOf(s.originalShiftStart.slice(0, 10))];
      if (d !== day) {
        day = d;
        body.append(h('tr', { className: 'day' }, h('td', { colSpan: 7 }, d)));
      }
      body.append(h('tr', null,
        cell('Giờ', timeRange(s)),
        cell('Nhân viên', staffNames(s)),
        cell('Trạng thái', s.statusLabel),
        cell('Địa chỉ', s.eventScheduleAddress),
        cell('Loại', s.clientType),
        cell('Lặp lại', frequencyLabel(s)),
        cell('', h('button', { className: 'danger small', onclick: () => deleteShift(s) }, 'Xóa'))));
    }
    const head = ['Giờ', 'Nhân viên', 'Trạng thái', 'Địa chỉ', 'Loại', 'Lặp lại', ''].map((t) => h('th', null, t));
    box.append(h('table', null, h('thead', null, h('tr', null, head)), body));
  }

  // ---------- Lịch trực quan (FullCalendar) ----------
  let calendar = null;
  let weeks = 1; // số tuần hiển thị trên lịch: 1 hoặc 2

  const suburb = (address) => {
    const m = address.match(/([^,]+?)\s+(?:NSW|VIC|QLD|SA|WA|TAS|ACT|NT)\s+\d{4}/i);
    return m ? m[1].trim() : address;
  };

  function chipContent(info) {
    const p = info.event.extendedProps;
    return {
      domNodes: [h('div', { className: 'chip ' + p.kind, title: p.tip || '' },
        h('strong', null, info.event.title), p.detail ? h('span', null, p.detail) : null)],
    };
  }

  function createCalendar() {
    const narrow = window.innerWidth < 700;
    calendar = new FullCalendar.Calendar($('#calendar'), {
      locale: 'vi',
      timeZone: 'UTC', // giữ nguyên ngày ghi trong dữ liệu
      firstDay: 1,
      initialDate: week,
      initialView: narrow ? 'listWeek' : 'dayGridWeek',
      views: {
        fortnight: {
          type: narrow ? 'list' : 'dayGrid',
          duration: { weeks: 2 },
          dateAlignment: 'week',
          ...(narrow ? { listDayFormat: { weekday: 'long', day: 'numeric', month: 'numeric' } } : {}),
        },
      },
      headerToolbar: false,
      dayHeaderContent: (info) => DAYS[(info.date.getUTCDay() + 6) % 7],
      listDayFormat: { weekday: 'long' },
      listDaySideFormat: false,
      dayCellClassNames: 'plain-day',
      height: 'auto',
      eventOrder: 'order,sortKey',
      eventContent: chipContent,
      eventClick: (info) => { if (info.event.extendedProps.shift) deleteShift(info.event.extendedProps.shift); },
      dateClick: (info) => {
        const day = R.weekdayOf(info.dateStr.slice(0, 10));
        $$('#q-days input').forEach((c, i) => { c.checked = i === day; });
        const clicked = R.mondayOf(info.dateStr.slice(0, 10));
        if (clicked !== week) { week = clicked; renderAll(); }
        searched = false;
        $('#search-result').replaceChildren();
        showTab('search');
        $('#q-start').focus();
      },
    });
    calendar.render();
  }

  function calendarEvents(shifts, name, from, to) {
    const view = weekView();
    const match = R.buildMatcher(data.employees);
    const events = shifts.map((s) => ({
      title: `${s.originalShiftStart.slice(11)} - ${s.originalShiftEnd.slice(11)}`,
      start: s.originalShiftStart.slice(0, 10),
      allDay: true,
      order: 1,
      sortKey: s.originalShiftStart,
      kind: R.isCancelled(s) ? 'shift cancelled' : 'shift',
      shift: s,
      detail: R.isCancelled(s) ? `Đã hủy · ${suburb(s.eventScheduleAddress)}` : selected ? suburb(s.eventScheduleAddress) : `${staffNames(s)} · ${suburb(s.eventScheduleAddress)}`,
      tip: `${staffNames(s)}\n${timeRange(s)}\n${s.eventScheduleAddress}\n${s.clientType}`,
    }));
    const isShown = (n) => !name ||
      [n, ...match(n).map((e) => e.userName)].some((x) => R.normName(x).includes(name));
    for (const x of data.holidays.filter((y) => isShown(y.name))) {
      for (let d = x.startDate > from ? x.startDate : from; d <= x.endDate && d < to; d = R.addDays(d, 1)) {
        events.push({ title: 'Nghỉ phép', start: d, allDay: true, order: 0, kind: 'leave', detail: selected ? '' : x.name });
      }
    }
    const employee = data.employees.find((e) => e.userName === selected);
    if (employee) {
      for (const b of R.busyBlocks(employee, from, to)) {
        const range = `${b.originalShiftStart.slice(11)} - ${b.originalShiftEnd.slice(11)}`;
        events.push({
          title: range === '00:00 - 00:00' ? 'Bận cả ngày' : range,
          start: b.originalShiftStart.slice(0, 10),
          allDay: true,
          order: 1,
          sortKey: b.originalShiftStart,
          kind: 'personal',
          detail: b.note || 'Bận riêng',
        });
      }
      const days = new Map();
      for (const f of R.freeSlots(view, employee, from, to)) {
        const d = f.start.slice(0, 10);
        if (!days.has(d)) days.set(d, []);
        days.get(d).push(`${f.start.slice(11)} - ${f.end.slice(11)}`);
      }
      for (const [d, ranges] of days) {
        const all = ranges[0] === '06:00 - 22:00';
        events.push({
          title: all ? 'Rảnh cả ngày' : 'Rảnh',
          start: d,
          allDay: true,
          order: 2,
          kind: all ? 'free all' : 'free',
          detail: all ? '' : ranges.join(', '),
        });
      }
    }
    return events;
  }

  function renderCalendar(list, name) {
    if (!calendar) createCalendar();
    const view = weeks === 2 ? 'fortnight' : window.innerWidth < 700 ? 'listWeek' : 'dayGridWeek';
    if (calendar.view.type !== view) calendar.changeView(view);
    $('#calendar').classList.toggle('two-weeks', weeks === 2);
    // tuần thứ hai: lấy thêm ca của tuần kế tiếp theo cùng bộ lọc
    if (weeks === 2) {
      const next = R.addDays(week, 7);
      const match = R.buildMatcher(data.employees);
      list = list.concat(R.withoutLeave(data, R.projectWeek(data.shifts, next)).filter((s) => {
        const d = s.originalShiftStart.slice(0, 10);
        if (d < next || d > R.addDays(next, 6)) return false;
        return !name || s.eventResources.some((r) =>
          [r.userFullName, ...match(r.userFullName).map((e) => e.userName)].some((n) => R.normName(n).includes(name)));
      }));
    }
    calendar.gotoDate(week);
    calendar.removeAllEventSources();
    calendar.addEventSource((range, done) =>
      done(calendarEvents(list, name, range.startStr.slice(0, 10), range.endStr.slice(0, 10))));
  }

  // ---------- Tìm nhân viên rảnh ----------
  let searched = false;
  const geo = R.buildGeo(window.AU_SUBURBS);
  const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

  // gõ vào ô khu vực, trình duyệt tự lọc danh sách này
  $('#suburbs').replaceChildren(...window.SYDNEY_SUBURBS.map(([n, pc]) =>
    h('option', { value: `${titleCase(n)} ${pc}` })));

  // Tên (hoặc phần đầu tên) hay postcode -> suburb Sydney khớp nhất
  function sydneySuburb(text) {
    const t = text.trim().toUpperCase().replace(/\s+/g, ' ');
    const list = window.SYDNEY_SUBURBS;
    return list.find(([n, pc]) => t === n || t === pc || t === `${n} ${pc}`) ||
      list.find(([n, pc]) => `${n} ${pc}`.startsWith(t));
  }

  function updateEndTime() {
    const [hh, mm] = $('#q-start').value.split(':').map(Number);
    const hours = Number($('#q-hours').value);
    const total = (hh * 60 + mm + Math.round(hours * 60)) % 1440;
    const pad = (n) => String(n).padStart(2, '0');
    $('#q-end').value = $('#q-start').value && hours > 0 && hours <= 24
      ? `${pad(Math.floor(total / 60))}:${pad(total % 60)}` : '';
  }
  $('#q-days').replaceChildren(...DAYS.map((d, i) => h('label', null,
    h('input', { type: 'checkbox', value: String(i), }), h('span', null, d))));

  const distanceText = (d) => (d.km < 0.5 ? 'Cùng khu' : `${d.km.toFixed(1)} km`) +
    ` · ${d.sameDay ? 'từ ca trong ngày ở' : 'từng làm ở'} ${titleCase(d.place)}`;

  function renderSearch() {
    if (!searched) return;
    const box = $('#search-result');
    box.replaceChildren();
    if (!$('#search-form').checkValidity()) return;
    if (!data.employees.length) {
      box.append(h('p', { className: 'card muted' }, 'Chưa có danh sách nhân viên. Thêm ở tab "Nhân viên" hoặc nút "Dữ liệu".'));
      return;
    }
    const days = $$('#q-days input:checked').map((c) => Number(c.value));
    if (!days.length) {
      box.append(h('p', { className: 'warn' }, 'Hãy chọn ít nhất một thứ.'));
      return;
    }
    const start = $('#q-start').value;
    const end = $('#q-end').value;
    const area = $('#q-area').value.trim();
    const found = area ? sydneySuburb(area) : null;
    const target = found ? geo(`${found[0]} NSW ${found[1]}`) : null;
    if (area && !target) {
      box.append(h('p', { className: 'warn' }, `Không có suburb Sydney nào khớp "${area}", danh sách chưa xếp theo khoảng cách.`));
    }
    const view = weekView();
    const gender = $('#q-gender').value;

    const people = new Map(); // nhân viên -> các thứ rảnh
    const onLeave = new Map();
    for (const day of days) {
      const res = R.findAvailable(view, { date: R.addDays(week, day), start, end });
      const free = target ? R.sortByDistance(res.free, view, target, geo) : res.free;
      for (const f of free) {
        if (gender && genderOf(f.employee) !== gender) continue;
        if (!people.has(f.employee)) people.set(f.employee, new Map());
        people.get(f.employee).set(day, f);
      }
      for (const e of res.holiday.filter((x) => !gender || genderOf(x) === gender)) onLeave.set(e, [...(onLeave.get(e) || []), DAYS[day]]);
    }
    const results = [...people].map(([employee, free]) => ({
      employee,
      free,
      distance: [...free.values()].map((f) => f.distance).filter(Boolean).sort((a, b) => a.km - b.km)[0] || null,
    }));
    const km = (r) => (r.distance ? r.distance.km : Infinity);
    results.sort((a, b) => (target && km(a) !== km(b) ? (km(a) < km(b) ? -1 : 1) : 0) ||
      b.free.size - a.free.size || a.employee.userName.localeCompare(b.employee.userName, 'vi'));

    box.append(h('h2', null, `${results.length} nhân viên rảnh`),
      h('p', { className: 'muted' }, `${start} - ${end}${end <= start ? ' (qua đêm)' : ''}` +
        (target ? ` · xếp từ gần đến xa ${titleCase(target.name)}` : '')));

    box.append(h('div', { className: 'grid' }, results.map((r) => h('div', { className: 'card person' },
      h('div', { className: 'person-head' }, avatarOf(r.employee.userName),
        h('div', null, h('strong', null, r.employee.userName), pendingBadge(r.employee),
          target ? h('div', { className: 'distance' }, r.distance ? distanceText(r.distance) : 'Chưa rõ khu vực') : null)),
      h('div', { className: 'day-pills' }, days.map((d) => h('span', {
        className: r.free.has(d) ? 'on' : 'off',
        title: r.free.has(d) ? 'Rảnh' : 'Không rảnh',
      }, DAYS[d]))),
      days.filter((d) => r.free.has(d) && r.free.get(d).nearest).map((d) => {
        const s = r.free.get(d).nearest;
        return h('div', { className: 'muted' }, `${DAYS[d]} có ca ${timeRange(s)} · ${suburb(s.eventScheduleAddress)}`);
      })))));

    if (onLeave.size) {
      box.append(h('details', null, h('summary', null, `Đang nghỉ phép (${onLeave.size})`),
        h('ul', null, [...onLeave].map(([e, list]) => h('li', null, `${e.userName}: ${list.join(', ')}`)))));
    }
  }

  // Bảng dùng chung; trên điện thoại mỗi dòng thành một thẻ (nhờ data-label)
  function dataTable(headers, rows) {
    return h('table', { className: 'data-table' },
      h('thead', null, h('tr', null, headers.map((t) => h('th', null, t)))),
      h('tbody', null, rows.map((cells) => h('tr', null, cells.map((content, i) => {
        const td = h('td', null, content);
        td.dataset.label = headers[i];
        return td;
      })))));
  }
  let detailName = ''; // nhân viên đang xem ở trang chi tiết

  // pending = mới nhập ca, chưa kiểm tra. Đã duyệt thì không hiện gì.
  const pendingBadge = (e) => (e && e.pending ? h('span', { className: 'pending' }, 'Pending') : null);
  const approve = (employee) => commit({
    employees: data.employees.map((x) => {
      if (x !== employee) return x;
      const { pending, ...rest } = x;
      return rest;
    }),
  });
  const approveButton = (e) => h('button', { type: 'button', className: 'small approve', onclick: () => approve(e) }, 'Approve');
  const nameCell = (name) => h('div', { className: 'name-cell' }, avatarOf(name), h('strong', null, name));

  // ---------- Nghỉ phép ----------
  function renderLeave() {
    const today = todayDate();
    const term = R.normName($('#l-name').value);
    const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
    const list = data.holidays
      .filter((x) => R.normName(x.name).includes(term))
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name, 'vi'));
    const status = (x) => {
      if (x.startDate > today) {
        return h('span', { className: 'status soon' }, `Sắp tới · còn ${daysBetween(today, x.startDate)} ngày nữa`);
      }
      return x.endDate >= today
        ? h('span', { className: 'status now' }, `Đang nghỉ · còn ${daysBetween(today, x.endDate) + 1} ngày`)
        : h('span', { className: 'status' }, 'Đã qua');
    };

    $('#leave').replaceChildren(list.length
      ? dataTable(['Nhân viên', 'Từ ngày', 'Đến ngày', 'Số ngày', 'Trạng thái', 'Thao tác'], list.map((x) => [
        nameCell(x.name),
        fmtDate(x.startDate),
        fmtDate(x.endDate),
        String(daysBetween(x.startDate, x.endDate) + 1),
        status(x),
        h('div', { className: 'actions' },
          h('button', { type: 'button', className: 'small', onclick: () => editHoliday(x) }, 'Sửa'),
          h('button', { type: 'button', className: 'small danger', onclick: () => deleteHoliday(x) }, 'Xóa')),
      ]))
      : h('p', { className: 'card muted' },
        data.holidays.length ? 'Không có kỳ nghỉ nào khớp.' : 'Chưa có dữ liệu nghỉ phép.'));
  }

  // ---------- Khu vực ----------
  function renderRegions() {
    const groups = R.groupByRegion(data);
    $('#regions').replaceChildren(...(groups.length
      ? [h('div', { className: 'grid' }, groups.map((g) => h('div', { className: 'card' },
        h('h2', null, `${g.region} (${g.people.length})`),
        h('ul', null, g.people.map((p) => h('li', null, p.employee.userName,
          h('span', { className: 'muted' }, p.count ? ` · ${p.count} ca` : ' · chưa có ca có địa chỉ')))))))]
      : [h('p', { className: 'card muted' }, 'Chưa có danh sách nhân viên.')]));
  }

  // ---------- Thêm / sửa / xóa thủ công ----------
  const TYPES = [['casual', 'Casual'], ['part-time', 'Part-time'], ['full-time', 'Full-time']];
  // Chưa chọn thì coi là female
  const genderOf = (e) => e.gender || 'female';
  const genderOptions = (value) => [['female', 'Female'], ['male', 'Male']]
    .map(([v, label]) => h('option', { value: v, selected: v === value }, label));
  const LANGUAGES = ['Vietnamese', 'English', 'Cambodia', 'Chinese'];
  // Các nút bật/tắt, chọn được nhiều ngôn ngữ
  const languageToggles = (chosen, onChange) => LANGUAGES.map((name) => h('label', null,
    h('input', {
      type: 'checkbox',
      value: name,
      checked: chosen.includes(name),
      onchange: onChange ? (ev) => onChange(name, ev.target.checked) : null,
    }), h('span', null, name)));
  const typeOptions = (value) => TYPES.map(([v, label]) => h('option', { value: v, selected: v === value }, label));

  // Lưu rồi vẽ lại; báo lỗi nếu bộ nhớ đầy
  function commit(changes, messageId, text) {
    try {
      Object.entries(changes).forEach(([key, list]) => save(key, list));
      if (messageId) showMessage($(messageId), text, true);
      renderAll();
      return true;
    } catch (e) {
      alert(e.message);
      return false;
    }
  }

  function deleteShift(shift) {
    const match = R.buildMatcher(data.employees);
    const me = data.employees.find((e) => e.userName === selected);
    const mine = (r) => me && match(r.userFullName).includes(me);
    const onlyMe = me && shift.eventResources.some(mine) && shift.eventResources.some((r) => !mine(r));
    const day = DAYS[R.weekdayOf(shift.originalShiftStart.slice(0, 10))];
    if (!confirm(`${onlyMe ? `Gỡ ${me.userName} khỏi ca` : 'Xóa ca'} ${day} ${timeRange(shift)} (${staffNames(shift)})?\n` +
      'Áp dụng cho ca này ở mọi lần lặp.')) return;
    const key = shift.key || R.patternKey(shift);
    commit({
      shifts: data.shifts.flatMap((s) => {
        if (R.patternKey(s) !== key) return [s];
        return onlyMe ? [{ ...s, eventResources: s.eventResources.filter((r) => !mine(r)) }] : [];
      }),
    });
  }

  function deleteEmployee(employee) {
    if (!confirm(`Xóa ${employee.userName}?\nKỳ nghỉ của người này cũng bị xóa; ca làm của họ chuyển thành chưa phân công.`)) return;
    const match = R.buildMatcher(data.employees);
    // chỉ gỡ khi tên khớp duy nhất người này
    const isOnly = (name) => { const m = match(name); return m.length === 1 && m[0] === employee; };
    commit({
      employees: data.employees.filter((e) => e !== employee),
      shifts: data.shifts.map((s) => ({ ...s, eventResources: s.eventResources.filter((r) => !isOnly(r.userFullName)) })),
      holidays: data.holidays.filter((x) => !isOnly(x.name)),
    }, '#staff-message', `Đã xóa ${employee.userName}.`);
  }

  let draft = null; // dòng đang sửa: { name, gender, employmentType, languages }

  const ICONS = {
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
    save: '<path d="M5 13l4 4L19 7"/>',
    cancel: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  function iconButton(icon, label, onclick, className = '') {
    const button = h('button', { type: 'button', className: `icon ${className}`, title: label, ariaLabel: label, onclick });
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg>`; // chuỗi cố định
    return button;
  }

  function saveDraft(employee) {
    const { name, ...changes } = draft;
    draft = null;
    commit({ employees: data.employees.map((x) => (x === employee ? { ...x, ...changes } : x)) },
      '#staff-message', `Đã lưu ${name}.`);
  }

  function staffRow(e, totals) {
    const editing = draft && draft.name === e.userName;
    const link = h('button', { type: 'button', className: 'name-link', title: 'Xem chi tiết', onclick: () => openDetail(e) },
      nameCell(e.userName), pendingBadge(e), h('span', { className: 'muted' }, '›'));
    const week1 = hoursText(totals.total);
    const week2 = hoursText(totals.fortnight);
    const remove = h('button', { type: 'button', className: 'small danger', onclick: () => deleteEmployee(e) }, 'Xóa');
    const label = (options, value) => options(value).find((o) => o.value === value).textContent;

    if (!editing) {
      const languages = e.languages || [];
      return [
        link,
        label(genderOptions, genderOf(e)),
        label(typeOptions, e.employmentType || 'casual'),
        languages.length
          ? h('div', { className: 'lang-picker' }, languages.map((l) => h('span', { className: 'lang-tag' }, l)))
          : '—',
        week1,
        week2,
        h('div', { className: 'actions' }, e.pending ? approveButton(e) : null, iconButton('edit', `Sửa ${e.userName}`, () => {
          draft = {
            name: e.userName,
            gender: genderOf(e),
            employmentType: e.employmentType || 'casual',
            languages: languages.slice(),
          };
          renderStaff();
        }), remove),
      ];
    }
    return [
      link,
      h('select', { ariaLabel: 'Giới tính', onchange: (ev) => { draft.gender = ev.target.value; } },
        genderOptions(draft.gender)),
      h('select', { ariaLabel: 'Hợp đồng', onchange: (ev) => { draft.employmentType = ev.target.value; } },
        typeOptions(draft.employmentType)),
      h('div', { className: 'lang-picker' }, languageToggles(draft.languages, (name, on) => {
        draft.languages = LANGUAGES.filter((l) => (l === name ? on : draft.languages.includes(l)));
      })),
      week1,
      week2,
      h('div', { className: 'actions' },
        iconButton('save', 'Lưu', () => saveDraft(e), 'confirm'),
        iconButton('cancel', 'Hủy', () => { draft = null; renderStaff(); }),
        remove),
    ];
  }

  function renderStaff() {
    const report = new Map(R.awardReport(data, week).map((r) => [r.employee, r]));
    $('#staff').replaceChildren(data.employees.length
      ? dataTable(['Nhân viên', 'Giới tính', 'Hợp đồng', 'Ngôn ngữ', '1 tuần', '2 tuần', 'Thao tác'], data.employees.slice()
        .sort((a, b) => a.userName.localeCompare(b.userName, 'vi'))
        .map((e) => staffRow(e, report.get(e))))
      : h('p', { className: 'card muted' }, 'Chưa có nhân viên.'));

    const names = data.employees.map((e) => e.userName).sort((a, b) => a.localeCompare(b, 'vi'));
    for (const id of ['#s-who', '#h-who']) {
      const select = $(id);
      const previous = select.value;
      select.replaceChildren(...names.map((n) => h('option', { value: n }, n)));
      if (names.includes(previous)) select.value = previous;
    }
  }

  $('#e-gender').replaceChildren(...genderOptions('female'));
  $('#e-languages').replaceChildren(...languageToggles([]));
  $('#s-frequency').replaceChildren(...frequencyOptions('weekly'));
  $('#e-type').replaceChildren(...typeOptions('casual'));
  $('#s-day').replaceChildren(...DAYS.map((d, i) => h('option', { value: String(i) }, d)));

  $('#staff-form').onsubmit = (ev) => {
    ev.preventDefault();
    const firstName = $('#e-first').value.trim();
    const lastName = $('#e-last').value.trim();
    const userName = `${firstName} ${lastName}`.trim();
    if (!firstName || !lastName) return;
    if (data.employees.some((e) => R.normName(e.userName) === R.normName(userName))) {
      showMessage($('#staff-message'), `${userName} đã có trong danh sách.`, false);
      return;
    }
    const employee = { userId: null, userName, firstName, lastName, employmentType: $('#e-type').value, gender: $('#e-gender').value,
      languages: $$('#e-languages input:checked').map((c) => c.value) };
    if (commit({ employees: [...data.employees, employee] }, '#staff-message', `Đã thêm ${userName}.`)) ev.target.reset();
  };

  $('#shift-form').onsubmit = (ev) => {
    ev.preventDefault();
    const date = R.addDays(week, Number($('#s-day').value));
    const start = $('#s-start').value;
    const end = $('#s-end').value;
    const shift = {
      id: `manual-${Date.now()}`,
      originalShiftStart: `${date}T${start}`,
      originalShiftEnd: `${end <= start ? R.addDays(date, 1) : date}T${end}`,
      statusLabel: 'Published',
      clientType: $('#s-type').value.trim(),
      isRecurred: true,
      frequency: $('#s-frequency').value,
      eventResources: [{ userFullName: $('#s-who').value }],
      eventScheduleAddress: $('#s-address').value.trim(),
    };
    selected = $('#s-who').value;
    commit({ shifts: [...data.shifts, shift] }, '#shift-message', `Đã thêm ca ${start} - ${end} cho ${selected}.`);
  };

  let editing = null; // kỳ nghỉ đang sửa
  function stopEditing() {
    editing = null;
    $('#leave-form').reset();
    $('#h-save').textContent = 'Thêm kỳ nghỉ';
    $('#h-cancel').hidden = true;
  }
  function editHoliday(x) {
    editing = x;
    const owner = R.buildMatcher(data.employees)(x.name)[0];
    const select = $('#h-who');
    if (!owner) select.append(h('option', { value: x.name }, `${x.name} (không khớp nhân viên)`));
    select.value = owner ? owner.userName : x.name;
    $('#h-start').value = x.startDate;
    $('#h-end').value = x.endDate;
    $('#h-save').textContent = 'Lưu thay đổi';
    $('#h-cancel').hidden = false;
    $('#leave-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function deleteHoliday(x) {
    if (!confirm(`Xóa kỳ nghỉ của ${x.name}?`)) return;
    stopEditing();
    commit({ holidays: data.holidays.filter((y) => y !== x) }, '#leave-message', 'Đã xóa kỳ nghỉ.');
  }
  $('#h-cancel').onclick = () => { stopEditing(); renderStaff(); };
  $('#leave-form').onsubmit = (ev) => {
    ev.preventDefault();
    const record = { name: $('#h-who').value, startDate: $('#h-start').value, endDate: $('#h-end').value };
    if (record.endDate < record.startDate) {
      showMessage($('#leave-message'), 'Ngày kết thúc phải sau ngày bắt đầu.', false);
      return;
    }
    const others = data.holidays.filter((x) => x !== editing);
    const text = editing ? 'Đã lưu thay đổi.' : 'Đã thêm kỳ nghỉ.';
    if (commit({ holidays: R.mergeHolidays(others, [record]).list }, '#leave-message', text)) stopEditing();
  };

  // ---------- Chi tiết nhân viên: giờ bận riêng ----------
  $('#b-days').replaceChildren(...DAYS.map((d, i) => h('label', null,
    h('input', { type: 'checkbox', value: String(i) }), h('span', null, d))));

  const busyText = (u) => (u.start === '00:00' && u.end === '00:00' ? 'Cả ngày'
    : `${u.start} - ${u.end}${u.end <= u.start ? ' (hôm sau)' : ''}`);
  const detailEmployee = () => data.employees.find((e) => e.userName === detailName);

  function openDetail(employee) {
    detailName = employee.userName;
    $('#busy-form').reset();
    $('#b-all').onchange();
    $('#d-text').value = '';
    sim = null;
    $('#sim-text').value = '';
    $('#sim-message').replaceChildren();
    $('#busy-message').replaceChildren();
    $('#d-message').replaceChildren();
    renderDetail();
    showTab('detail');
    detailCalendar.updateSize();
    window.scrollTo(0, 0);
  }
  const setBusy = (employee, unavailable, text) => commit({
    employees: data.employees.map((e) => (e === employee ? { ...e, unavailable } : e)),
  }, '#busy-message', text);

  // Đổi chu kỳ / ngày mốc: gom các bản của ca đó thành 1 bản duy nhất
  function updatePattern(shift, changes) {
    const key = R.patternKey(shift);
    commit({ shifts: data.shifts.filter((s) => R.patternKey(s) !== key).concat({ ...shift, ...changes }) });
  }

  function moveTo(shift, date) {
    const length = (Date.parse(shift.originalShiftEnd.slice(0, 10)) - Date.parse(shift.originalShiftStart.slice(0, 10))) / 86400000;
    updatePattern(shift, {
      originalShiftStart: `${date}T${shift.originalShiftStart.slice(11)}`,
      originalShiftEnd: `${R.addDays(date, length)}T${shift.originalShiftEnd.slice(11)}`,
    });
  }

  function renderDetailShifts(employee) {
    const match = R.buildMatcher(data.employees);
    const list = R.uniqueShifts(data.shifts)
      .filter((s) => s.eventResources.some((r) => match(r.userFullName).includes(employee)))
      .sort((a, b) => R.weekdayOf(a.originalShiftStart.slice(0, 10)) - R.weekdayOf(b.originalShiftStart.slice(0, 10)) ||
        a.originalShiftStart.slice(11).localeCompare(b.originalShiftStart.slice(11)));
    $('#d-shifts').replaceChildren(list.length
      ? dataTable(['Thứ', 'Giờ', 'Khu vực', 'Trạng thái', 'Lặp lại', 'Tính từ ngày'], list.map((s) => [
        h('strong', null, DAYS[R.weekdayOf(s.originalShiftStart.slice(0, 10))]),
        timeRange(s),
        suburb(s.eventScheduleAddress) || '—',
        s.statusLabel,
        h('select', { ariaLabel: 'Lặp lại', onchange: (ev) => updatePattern(s, { frequency: ev.target.value }) },
          frequencyOptions(R.frequencyOf(s))),
        R.frequencyOf(s) === 'weekly' ? '—' : h('input', {
          type: 'date',
          ariaLabel: 'Tính từ ngày',
          value: s.originalShiftStart.slice(0, 10),
          onchange: (ev) => { if (ev.target.value) moveTo(s, ev.target.value); },
        }),
      ]))
      : h('p', { className: 'muted' }, 'Chưa có ca nào.'));
  }

  let sim = null; // lịch đang mô phỏng: { shifts, repeat }, không bao giờ lưu
  let detailCalendar = null;
  let detailWeeks = 2;

  const isOf = (employee) => {
    const match = R.buildMatcher(data.employees);
    return (s) => s.eventResources.some((r) => match(r.userFullName).includes(employee));
  };

  // Các ca (có ngày thật) dùng cho tuần bắt đầu từ `monday`
  function detailShifts(employee, monday) {
    if (sim && !sim.repeat) return sim.shifts;
    return R.projectWeek(sim ? sim.shifts : data.shifts.filter(isOf(employee)), monday);
  }

  function renderDetailSummary(employee) {
    const result = R.checklist(data, employee, week, (m) => detailShifts(employee, m));
    const stat = (label, value) => h('div', { className: 'stat' }, h('span', { className: 'muted' }, label), h('strong', null, value));
    const MARKS = { pass: '✓ Đạt', warn: '! Cần kiểm tra', fail: '✕ Vi phạm', skip: 'Không áp dụng' };
    const bad = result.items.filter((i) => i.status === 'fail' || i.status === 'warn').length;
    $('#d-week').value = week;
    $('#d-summary').replaceChildren(
      h('div', { className: 'stats' },
        stat(`Tuần 1 (từ ${fmtDate(week)})`, hoursText(result.weeks[0])),
        stat(`Tuần 2 (từ ${fmtDate(R.addDays(week, 7))})`, hoursText(result.weeks[1])),
        stat('Tổng 2 tuần', hoursText(result.fortnight)),
        stat('Ngày broken shift (tuần 1 / 2)', result.broken.join(' / '))),
      h('div', { className: 'card' },
        h('h2', null, `Checklist SCHADS${sim ? ' (mô phỏng)' : ''}: ${bad ? `${bad} mục cần xem` : 'không phát hiện vấn đề'}`),
        h('ul', { className: 'checklist' }, result.items.map((item) => h('li', { className: item.status },
          h('span', { className: 'mark' }, MARKS[item.status]),
          h('div', null, item.label,
            item.status === 'skip' ? h('div', { className: 'muted' }, 'Nhân viên casual') :
              item.issues.map((x) => h('div', { className: 'muted' }, x.text))))))));
  }

  function employeeEvents(employee, from, to) {
    // gộp ca của cả hai tuần, bỏ bản lặp
    const all = new Map();
    for (const monday of [week, R.addDays(week, 7)]) {
      for (const s of R.withoutLeave(data, detailShifts(employee, monday))) all.set(`${s.id}|${s.originalShiftStart}`, s);
    }
    const shifts = [...all.values()];
    const events = shifts.filter((s) => s.originalShiftStart.slice(0, 10) >= from && s.originalShiftStart.slice(0, 10) < to)
      .map((s) => ({
        title: timeRange(s),
        start: s.originalShiftStart.slice(0, 10),
        allDay: true,
        order: 1,
        sortKey: s.originalShiftStart,
        kind: R.isCancelled(s) ? 'shift cancelled' : 'shift',
        detail: (R.isCancelled(s) ? 'Đã hủy · ' : '') + suburb(s.eventScheduleAddress),
      }));
    for (const b of R.busyBlocks(employee, from, to)) {
      events.push({ title: `${b.originalShiftStart.slice(11)} - ${b.originalShiftEnd.slice(11)}`, start: b.originalShiftStart.slice(0, 10), allDay: true, order: 1, sortKey: b.originalShiftStart, kind: 'personal', detail: b.note || 'Bận riêng' });
    }
    const match = R.buildMatcher(data.employees);
    for (const x of data.holidays.filter((y) => match(y.name).includes(employee))) {
      for (let d = x.startDate > from ? x.startDate : from; d <= x.endDate && d < to; d = R.addDays(d, 1)) {
        events.push({ title: 'Nghỉ phép', start: d, allDay: true, order: 0, kind: 'leave' });
      }
    }
    const free = new Map();
    for (const f of R.freeSlots({ ...data, shifts }, employee, from, to)) {
      const d = f.start.slice(0, 10);
      free.set(d, (free.get(d) || []).concat(`${f.start.slice(11)} - ${f.end.slice(11)}`));
    }
    for (const [d, ranges] of free) {
      const whole = ranges[0] === '06:00 - 22:00';
      events.push({ title: whole ? 'Rảnh cả ngày' : 'Rảnh', start: d, allDay: true, order: 2, kind: whole ? 'free all' : 'free', detail: whole ? '' : ranges.join(', ') });
    }
    return events;
  }

  function renderDetailCalendar(employee) {
    const narrow = window.innerWidth < 700;
    if (!detailCalendar) {
      detailCalendar = new FullCalendar.Calendar($('#d-calendar'), {
        locale: 'vi',
        timeZone: 'UTC',
        firstDay: 1,
        initialDate: week,
        headerToolbar: false,
        height: 'auto',
        dayHeaderContent: (info) => DAYS[(info.date.getUTCDay() + 6) % 7],
        eventOrder: 'order,sortKey',
        eventContent: chipContent,
        views: Object.fromEntries([1, 2].map((n) => [`span${n}`, {
          type: narrow ? 'list' : 'dayGrid',
          duration: { weeks: n },
          dateAlignment: 'week',
          ...(narrow ? { listDayFormat: { weekday: 'long', day: 'numeric', month: 'numeric' }, listDaySideFormat: false } : {}),
        }])),
        initialView: `span${detailWeeks}`,
      });
      detailCalendar.render();
    }
    if (detailCalendar.view.type !== `span${detailWeeks}`) detailCalendar.changeView(`span${detailWeeks}`);
    detailCalendar.gotoDate(week);
    detailCalendar.removeAllEventSources();
    detailCalendar.addEventSource((range, done) =>
      done(employeeEvents(employee, range.startStr.slice(0, 10), range.endStr.slice(0, 10))));
  }

  function renderSimulation() {
    $('#sim-stop').hidden = !sim;
    $('#d-sim-banner').hidden = !sim;
    $('#d-sim-banner').textContent = sim
      ? `Đang xem lịch MÔ PHỎNG, chưa lưu gì. ${sim.repeat
        ? 'Dữ liệu chỉ có 1 tuần nên được coi là lặp lại hằng tuần.'
        : 'Hiển thị đúng ngày trong dữ liệu, không lặp lại.'}`
      : '';
  }

  function runSimulation() {
    const employee = detailEmployee();
    if (!employee) return;
    try {
      const mine = R.parseShifts($('#sim-text').value).records.filter(isOf(employee));
      if (!mine.length) {
        showMessage($('#sim-message'), `Không có ca hợp lệ nào của ${employee.userName}.`, false);
        return;
      }
      const match = R.buildMatcher(data.employees);
      const shifts = R.sortShifts(mine).map((s) => ({
        ...s, eventResources: s.eventResources.filter((r) => match(r.userFullName).includes(employee)),
      }));
      const mondays = new Set(shifts.map((s) => R.mondayOf(s.originalShiftStart.slice(0, 10))));
      sim = { shifts, repeat: mondays.size === 1 };
      week = [...mondays].sort()[0];
      renderAll();
      showMessage($('#sim-message'), `Đang mô phỏng ${shifts.length} ca (chưa lưu).`, true);
    } catch (e) {
      showMessage($('#sim-message'), e.message, false);
    }
  }
  $('#sim-run').onclick = runSimulation;
  $('#sim-stop').onclick = () => { sim = null; $('#sim-message').replaceChildren(); renderDetail(); };
  $('#sim-file').onchange = async () => {
    const file = $('#sim-file').files[0];
    if (!file) return;
    try {
      $('#sim-text').value = await withLoading('Đang tải file…', () => file.text());
      runSimulation();
    } catch (e) {
      showMessage($('#sim-message'), 'Không đọc được file: ' + e.message, false);
    }
    $('#sim-file').value = '';
  };
  $$('#d-span button').forEach((b) => {
    b.onclick = () => {
      detailWeeks = Number(b.dataset.weeks);
      $$('#d-span button').forEach((x) => x.classList.toggle('active', x === b));
      renderDetail();
    };
  });

  function renderDetail() {
    const employee = detailEmployee();
    $('#detail-title').replaceChildren(...(employee ? [avatarOf(employee.userName), h('h2', null, employee.userName), pendingBadge(employee),
      employee.pending ? approveButton(employee) : null].filter(Boolean) : []));
    if (employee) {
      renderSimulation();
      renderDetailSummary(employee);
      renderDetailCalendar(employee);
      renderDetailShifts(employee);
    }
    const list = ((employee && employee.unavailable) || []).slice()
      .sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
    $('#busy').replaceChildren(list.length
      ? dataTable(['Thứ', 'Giờ bận', 'Ghi chú', 'Thao tác'], list.map((u) => [
        h('strong', null, DAYS[u.day]),
        busyText(u),
        u.note || '—',
        h('div', { className: 'actions' }, h('button', {
          type: 'button',
          className: 'small danger',
          onclick: () => {
            if (!confirm(`Xóa giờ bận ${DAYS[u.day]} ${busyText(u)}?`)) return;
            setBusy(employee, employee.unavailable.filter((x) => x !== u), 'Đã xóa giờ bận.');
          },
        }, 'Xóa')),
      ]))
      : h('p', { className: 'card muted' },
        employee ? `${employee.userName} chưa có giờ bận riêng nào.` : 'Chưa có nhân viên.'));
  }

  $('#d-week').onchange = () => { if ($('#d-week').value) { week = R.mondayOf($('#d-week').value); renderAll(); } };
  $('#detail-back').onclick = () => showTab('staff');
  $('#d-file').onchange = async () => {
    const file = $('#d-file').files[0];
    if (!file) return;
    try {
      $('#d-text').value = await withLoading('Đang tải file…', () => file.text());
      showMessage($('#d-message'), `Đã tải ${file.name}. Bấm "Nhập ca" để lưu.`, true);
    } catch (e) {
      showMessage($('#d-message'), 'Không đọc được file: ' + e.message, false);
    }
    $('#d-file').value = '';
  };
  $('#d-import').onclick = async () => {
    const employee = detailEmployee();
    if (!employee) return;
    try {
      const parsed = await withLoading('Đang xử lý ca làm…', () => R.parseShifts($('#d-text').value));
      const { list, saved, replaced } = R.importShiftsFor(data, employee, parsed);
      // không có ca hợp lệ thì không xóa gì, tránh dán nhầm làm mất lịch
      if (!saved) {
        showMessage($('#d-message'), `Không có ca hợp lệ nào của ${employee.userName}. Lịch hiện tại được giữ nguyên.`, false);
        return;
      }
      if (replaced && !confirm(`Thay ${replaced} ca hiện có của ${employee.userName} bằng ${saved} ca mới?`)) return;
      const employees = data.employees.map((x) => (x === employee ? { ...x, pending: true } : x));
      if (commit({ shifts: list, employees }, '#d-message', `Đã thay lịch của ${employee.userName}: ${saved} ca.`)) $('#d-text').value = '';
    } catch (e) {
      showMessage($('#d-message'), e.message, false);
    }
  };
  $('#b-all').onchange = () => {
    for (const id of ['#b-start', '#b-end']) {
      $(id).value = $('#b-all').checked ? '00:00' : '';
      $(id).readOnly = $('#b-all').checked;
    }
  };
  $('#busy-form').onsubmit = (ev) => {
    ev.preventDefault();
    const employee = detailEmployee();
    const days = $$('#b-days input:checked').map((c) => Number(c.value));
    if (!employee) return;
    if (!days.length) {
      showMessage($('#busy-message'), 'Hãy chọn ít nhất một thứ.', false);
      return;
    }
    const start = $('#b-start').value;
    const end = $('#b-end').value;
    const note = $('#b-note').value.trim();
    // cùng thứ và giờ thì ghi đè, không thêm trùng
    const kept = (employee.unavailable || []).filter((u) => !(days.includes(u.day) && u.start === start && u.end === end));
    const added = days.map((day) => ({ day, start, end, note }));
    if (setBusy(employee, kept.concat(added), `Đã thêm giờ bận cho ${employee.userName}.`)) {
      $$('#b-days input').forEach((c) => { c.checked = false; });
      $('#b-note').value = '';
    }
  };

  // ---------- Thay ca ----------
  let swapShifts = [];

  function renderSwapOptions() {
    const select = $('#w-who');
    const previous = select.value;
    const names = data.employees.map((e) => e.userName).sort((a, b) => a.localeCompare(b, 'vi'));
    select.replaceChildren(...names.map((n) => h('option', { value: n }, n)));
    if (names.includes(previous)) select.value = previous;
    $('#w-week').value = week;

    const employee = data.employees.find((e) => e.userName === select.value);
    const chosen = $('#w-shift').value;
    swapShifts = employee ? weekView().shifts.filter((s) => {
      const d = s.originalShiftStart.slice(0, 10);
      return d >= week && d <= R.addDays(week, 6) && !R.isCancelled(s) && isOf(employee)(s);
    }) : [];
    const values = swapShifts.map((s) => `${s.id}|${s.originalShiftStart}`);
    $('#w-shift').replaceChildren(...(swapShifts.length
      ? swapShifts.map((s, i) => h('option', { value: values[i] },
        `${DAYS[R.weekdayOf(s.originalShiftStart.slice(0, 10))]} ${timeRange(s)} · ${suburb(s.eventScheduleAddress)}`))
      : [h('option', { value: '' }, 'Không có ca trong tuần này')]));
    if (values.includes(chosen)) $('#w-shift').value = chosen;
    $('#swap-result').replaceChildren(); // dữ liệu đổi thì gợi ý cũ không còn đúng
  }

  const selectedSwap = () => swapShifts.find((s) => `${s.id}|${s.originalShiftStart}` === $('#w-shift').value);

  function suggest() {
    const shift = selectedSwap();
    const box = $('#swap-result');
    box.replaceChildren();
    if (!shift) return;
    let range = null;
    if ($('#w-flex').checked) {
      range = { from: $('#w-from').value, to: $('#w-to').value };
      const length = (Date.parse(shift.originalShiftEnd + 'Z') - Date.parse(shift.originalShiftStart + 'Z')) / 60000;
      const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
      if (!range.from || !range.to || mins(range.to) - mins(range.from) < length) {
        box.append(h('p', { className: 'warn' }, `Khung giờ linh hoạt phải đủ chứa ca dài ${hoursText(length / 60)} trong cùng ngày.`));
        return;
      }
    }
    const res = R.suggestReplacements(data, shift, { window: range, gender: $('#w-gender').value, geo });
    for (const c of res.current) {
      box.append(h('p', { className: 'muted' }, `Hiện tại: ${c.employee.userName}` +
        (c.distance ? ` · ${distanceText(c.distance)}` : ' · chưa rõ khoảng cách')));
    }
    box.append(h('h2', null, `${res.candidates.length} người có thể thay`));
    box.append(res.candidates.length
      ? dataTable(['Nhân viên', 'Giờ đề xuất', 'Khoảng cách', 'Giờ sau khi nhận (1 / 2 tuần)', 'SCHADS'], res.candidates.map((c) => [
        h('div', null, nameCell(c.employee.userName), pendingBadge(c.employee)),
        h('div', null, h('strong', null, `${c.start} - ${c.end}`),
          c.start === shift.originalShiftStart.slice(11) ? null : h('div', { className: 'muted' }, 'đổi giờ'),
          c.otherTimes ? h('div', { className: 'muted' }, `còn ${c.otherTimes} khung khác`) : null),
        c.distance ? distanceText(c.distance) : 'Chưa rõ',
        `${hoursText(c.total)} / ${hoursText(c.fortnight)}`,
        c.issues.length
          ? h('div', null, h('span', { className: 'status soon' }, 'Cần kiểm tra'), c.issues.map((i) => h('div', { className: 'muted' }, i.text)))
          : h('span', { className: 'status ok' }, 'Không phát sinh'),
      ]))
      : h('p', { className: 'card muted' }, 'Không tìm được ai phù hợp. Thử bỏ lọc giới tính hoặc nới khung giờ.'));
    if (res.rejected.length) {
      box.append(h('details', null, h('summary', null, `Rảnh nhưng sẽ vi phạm SCHADS (${res.rejected.length})`),
        h('ul', null, res.rejected.map((c) => h('li', null,
          `${c.employee.userName}: ${c.issues.filter((i) => i.level === 'high').map((i) => i.text).join(' ')}`)))));
    }
  }

  $('#swap-form').onsubmit = (ev) => { ev.preventDefault(); suggest(); };
  $('#w-who').onchange = renderSwapOptions;
  $('#w-week').onchange = () => { if ($('#w-week').value) { week = R.mondayOf($('#w-week').value); renderAll(); } };
  for (const id of ['#w-shift', '#w-gender', '#w-from', '#w-to']) $(id).onchange = () => $('#swap-result').replaceChildren();
  $('#w-flex').onchange = () => {
    $$('.flex-time').forEach((el) => { el.hidden = !$('#w-flex').checked; });
    $('#swap-result').replaceChildren();
  };

  // ---------- Cảnh báo SCHADS ----------
  function renderAward() {
    const results = R.awardReport(data, week).filter((r) => r.issues.length);
    const high = (r) => r.issues.filter((i) => i.level === 'high').length;
    results.sort((a, b) => high(b) - high(a) || b.issues.length - a.issues.length);
    $('#a-week').value = week;
    $('#award-count').textContent = results.length;
    $('#award-count').hidden = !results.length;
    $('#award').replaceChildren(results.length
      ? h('div', { className: 'grid' }, results.map((r) => h('div', { className: 'card' },
        h('div', { className: 'person-head' }, avatarOf(r.employee.userName), h('div', null,
          h('strong', null, r.employee.userName),
          h('div', { className: 'muted' }, `${hoursText(r.total)}/tuần · ${hoursText(r.fortnight)}/2 tuần · ${r.broken} ngày broken shift`))),
        h('ul', null, r.issues.map((i) => h('li', { className: 'issue ' + i.level }, i.text))))))
      : h('p', { className: 'card muted' }, 'Không phát hiện vấn đề nào trong tuần này.'));
  }
  $('#a-week').onchange = () => { if ($('#a-week').value) { week = R.mondayOf($('#a-week').value); renderAll(); } };

  // ---------- Chung ----------
  function renderWarnings() {
    const box = $('#warnings');
    box.replaceChildren(...loadErrors.map((m) => h('p', { className: 'warn' }, m)));
    if (!data.employees.length) return;
    const miss = R.unmatchedNames(data);
    const add = (names, text) => {
      if (!names.length) return;
      box.append(h('details', { className: 'warn' }, h('summary', null, `⚠ ${names.length} ${text}`),
        h('ul', null, names.map((n) => h('li', null, n)))));
    };
    add(miss.holidays, 'tên trong danh sách nghỉ phép không khớp nhân viên nào — những người này có thể vẫn hiện là "rảnh"');
  }

  function renderAll() {
    renderWarnings();
    renderStaff();
    renderDetail();
    renderSwapOptions();
    renderAward();
    renderSchedule();
    renderRegions();
    renderLeave();
    renderSearch();
  }

  function showMessage(el, text, ok, details = []) {
    el.className = 'message ' + (ok ? 'ok' : 'error');
    el.replaceChildren(h('p', null, text));
    if (details.length) {
      el.append(h('ul', null, details.slice(0, 10).map((d) => h('li', null, d))));
      if (details.length > 10) el.append(h('p', null, `… và ${details.length - 10} lỗi khác.`));
    }
  }

  // Mở tab Nghỉ phép: xóa hẳn các kỳ nghỉ có ngày kết thúc đã qua (kết thúc hôm nay vẫn giữ)
  function purgePastHolidays() {
    const current = data.holidays.filter((x) => x.endDate >= todayDate());
    const removed = data.holidays.length - current.length;
    $('#leave-message').replaceChildren();
    if (!removed) return;
    stopEditing();
    commit({ holidays: current }, '#leave-message', `Đã tự xóa ${removed} kỳ nghỉ đã qua.`);
  }

  function showTab(name) {
    if (name === 'leave') purgePastHolidays();
    $$('header [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === (name === 'detail' ? 'staff' : name)));
    $$('main > section').forEach((s) => s.classList.toggle('active', s.id === 'tab-' + name));
    if (name === 'schedule' && calendar) calendar.updateSize(); // lịch cần đo lại khi vừa hiện ra
  }
  $$('header [data-tab]').forEach((b) => { b.onclick = () => showTab(b.dataset.tab); });

  // ---------- Sao lưu ----------
  const backupMsg = $('#backup-message');

  $('#export').onclick = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const now = new Date();
    const stamp = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const a = h('a', { href: URL.createObjectURL(blob), download: `roster-backup-${stamp}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  $('#restore').onchange = async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    const previous = { ...data };
    try {
      const backup = await withLoading('Đang tải dữ liệu…', async () => JSON.parse(await file.text()));
      const keys = Object.keys(KINDS);
      if (!keys.every((k) => Array.isArray(backup[k]))) throw new Error('File này không phải backup của ứng dụng.');
      // đi qua parser để chắc chắn dữ liệu đúng định dạng
      const clean = {};
      for (const k of keys) clean[k] = backup[k].length ? KINDS[k].parse(JSON.stringify(backup[k])).records : [];
      if (!confirm('Dữ liệu hiện tại sẽ được THAY THẾ bằng dữ liệu trong backup. Tiếp tục?')) return;
      keys.forEach((k) => save(k, clean[k]));
      showMessage(backupMsg, `Đã khôi phục ${clean.employees.length} nhân viên, ${clean.shifts.length} ca làm, ${clean.holidays.length} kỳ nghỉ.`, true);
    } catch (e) {
      try { Object.keys(KINDS).forEach((k) => save(k, previous[k])); } catch (_) { /* giữ thông báo lỗi gốc */ }
      showMessage(backupMsg, 'Không khôi phục được: ' + e.message, false);
    } finally {
      ev.target.value = '';
      renderAll();
    }
  };

  $('#clear-all').onclick = () => {
    if (!confirm('Xóa toàn bộ nhân viên, ca làm và nghỉ phép? Không thể hoàn tác.')) return;
    Object.keys(KINDS).forEach((k) => { save(k, []); });
    loadErrors.length = 0;
    showMessage(backupMsg, 'Đã xóa toàn bộ dữ liệu.', true);
    renderAll();
  };

  // ---------- Sự kiện lọc / tìm ----------
  $('#f-view').onclick = () => {
    const toTable = $('#schedule').hidden;
    $('#schedule').hidden = !toTable;
    $('#calendar-box').hidden = toTable;
    $('#f-view').textContent = toTable ? 'Xem dạng lịch' : 'Xem dạng bảng';
    if (!toTable) calendar.updateSize();
  };
  $('#p-search').oninput = renderPeople;
  $$('#span-picker button').forEach((b) => {
    b.onclick = () => {
      weeks = Number(b.dataset.weeks);
      $$('#span-picker button').forEach((x) => x.classList.toggle('active', x === b));
      renderSchedule();
    };
  });
  $('#l-name').oninput = renderLeave;
  const setWeek = (date) => { if (date) week = R.mondayOf(date); };
  $('#f-week').onchange = () => { setWeek($('#f-week').value); renderAll(); };
  $('#q-week').onchange = () => { setWeek($('#q-week').value); renderAll(); };
  $('#f-reset').onclick = () => { selected = ''; $('#p-search').value = ''; week = R.mondayOf(todayDate()); renderSchedule(); };
  $('#search-form').onsubmit = (ev) => { ev.preventDefault(); searched = true; renderSearch(); };
  // đổi điều kiện thì ẩn kết quả cũ để tránh đọc nhầm
  $('#search-form').oninput = () => { updateEndTime(); searched = false; $('#search-result').replaceChildren(); };

  dropUnwanted();
  if (!data.employees.length) showTab('import');
  renderAll();
})();
