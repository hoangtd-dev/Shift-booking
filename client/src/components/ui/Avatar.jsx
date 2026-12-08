import { colorOf, initials } from '../../lib/format.js';

export default function Avatar({ name, text, color }) {
  return (
    <span className="grid size-8 flex-none place-items-center rounded-[10px] text-[11px] font-bold text-white"
      style={{ background: color || colorOf(name) }}>
      {text || initials(name)}
    </span>
  );
}

export const NameCell = ({ name }) => (
  <span className="inline-flex items-center gap-3"><Avatar name={name} /><strong>{name}</strong></span>
);
