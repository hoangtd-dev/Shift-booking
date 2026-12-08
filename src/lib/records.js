import { str } from './text.js';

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
export function parseRecords(text, wrapperKey) {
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
