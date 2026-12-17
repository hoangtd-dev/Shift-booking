/* Đổi qua lại giữa giờ bận và giờ rảnh trong 1 ngày. Khoảng: { start, end } "HH:MM"; end "00:00" = hết ngày. */
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const endMins = (t) => (t === '00:00' ? 1440 : mins(t));
const hhmm = (m) => (m === 1440 ? '00:00' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);

// Khoảng qua đêm (kết thúc <= bắt đầu) không nằm gọn trong 1 ngày
export const isOvernight = (r) => endMins(r.end) <= mins(r.start);

// Phần còn lại của ngày ngoài các khoảng đã cho (đầu vào không có khoảng qua đêm)
export function restOfDay(ranges) {
  const rest = [];
  let cursor = 0;
  for (const [start, end] of ranges.map((r) => [mins(r.start), endMins(r.end)]).sort((a, b) => a[0] - b[0])) {
    if (start > cursor) rest.push({ start: hhmm(cursor), end: hhmm(start) });
    cursor = Math.max(cursor, end);
  }
  if (cursor < 1440) rest.push({ start: hhmm(cursor), end: '00:00' });
  return rest;
}

// Đoạn [trái, rộng] theo % của ngày để vẽ thanh; khoảng qua đêm chỉ vẽ tới hết ngày
export const barOf = (r) => {
  const from = mins(r.start);
  const to = isOvernight(r) ? 1440 : endMins(r.end);
  return { left: (from / 1440) * 100, width: ((to - from) / 1440) * 100 };
};
