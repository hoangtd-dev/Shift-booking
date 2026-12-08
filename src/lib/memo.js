/* Nhớ kết quả theo (object, tuần). Dữ liệu không bao giờ bị sửa tại chỗ (luôn tạo object mới),
   nên object cũ nghĩa là kết quả cũ vẫn đúng. */
export function memoByWeek(compute) {
  const cache = new WeakMap();
  return (source, monday) => {
    if (!cache.has(source)) cache.set(source, new Map());
    const weeks = cache.get(source);
    if (!weeks.has(monday)) weeks.set(monday, compute(source, monday));
    return weeks.get(monday);
  };
}
