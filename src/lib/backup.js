/* Backup theo năm. Dữ liệu có ngày (kỳ nghỉ, email, ngày nghỉ của team) chỉ lấy của năm đó;
   danh sách người, ca lặp lại và tài liệu không thuộc riêng năm nào nên lấy toàn bộ. */
const overlaps = (from, to, year) => from.slice(0, 4) <= String(year) && to.slice(0, 4) >= String(year);
const holidayIn = (year) => (h) => overlaps(h.startDate, h.endDate, year);
const logIn = (year) => (l) => l.date.startsWith(`${year}-`);
const dayOffIn = (year) => (d) => overlaps(d.from, d.to, year);

export function yearSlice(data, year) {
  return {
    ...data,
    holidays: data.holidays.filter(holidayIn(year)),
    emailLogs: data.emailLogs.filter(logIn(year)),
    teamMembers: data.teamMembers.map((m) => (m.daysOff ? { ...m, daysOff: m.daysOff.filter(dayOffIn(year)) } : m)),
    year,
  };
}

// Nhập file của một năm: giữ lại dữ liệu có ngày của các năm khác
export function mergeYear(current, { year, ...incoming }) {
  const result = { ...incoming };
  const keep = (key, inYear) => {
    if (!incoming[key]) return;
    const ids = new Set(incoming[key].map((x) => JSON.stringify(x)));
    result[key] = current[key].filter((x) => !inYear(x) && !ids.has(JSON.stringify(x))).concat(incoming[key]);
  };
  keep('holidays', holidayIn(year));
  keep('emailLogs', logIn(year));
  if (incoming.teamMembers) {
    result.teamMembers = incoming.teamMembers.map((m) => {
      const old = current.teamMembers.find((x) => x.id === m.id);
      const others = (old?.daysOff || []).filter((d) => !dayOffIn(year)(d));
      return others.length ? { ...m, daysOff: [...others, ...(m.daysOff || [])] } : m;
    });
  }
  return result;
}

export function yearsIn(data, currentYear) {
  const dates = [
    ...data.shifts.map((s) => s.originalShiftStart),
    ...data.holidays.flatMap((h) => [h.startDate, h.endDate]),
    ...data.emailLogs.map((l) => l.date),
  ];
  return [...new Set([currentYear, ...dates.map((d) => Number(d.slice(0, 4)))])].sort((a, b) => b - a);
}
