const Stat = ({ label, value, note }) => (
  <div className="rounded-2xl border border-line bg-surface px-4.5 py-4">
    <div className="text-[13px] text-muted">{label}</div>
    <strong className="text-2xl">{value}</strong>
    {note && <div className="text-[13px] text-muted">{note}</div>}
  </div>
);

export default function Stats({ summary: { totals, people } }) {
  const over = people.filter((p) => p.status === 'over');
  const light = people.filter((p) => p.status === 'light');
  const names = (list) => list.map((p) => p.member.name).join(', ');
  return (
    <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
      <Stat label="Emails resolved" value={totals.emails} />
      <Stat label="Total points" value={totals.points} />
      <Stat label="Overloaded" value={over.length} note={names(over)} />
      <Stat label="Light workload" value={light.length} note={names(light)} />
    </div>
  );
}
