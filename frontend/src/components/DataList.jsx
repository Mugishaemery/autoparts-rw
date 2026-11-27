// NFR1: the SAME data is a TABLE on tablet/desktop and CARDS on phones (no sideways scrolling).
// columns: [{ key, label, render?(row), align?: 'right' }]. A column with no label (buttons) is shown full width on a card.
export default function DataList({ columns, rows, rowKey, empty }) {
  if (!rows.length) return <p className="py-10 text-center text-slate-500">{empty}</p>;
  const cell = (c, r) => (c.render ? c.render(r) : r[c.key]);
  const al = (c) => (c.align === 'right' ? 'text-right' : 'text-left');

  return (
    <>
      <div className="card hidden overflow-hidden md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-line bg-slate-50">
              {columns.map((c) => <th key={c.key} scope="col" className={`meta px-4 py-3 font-medium ${al(c)}`}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} className="border-b border-line last:border-0 hover:bg-slate-50/60">
                {columns.map((c) => <td key={c.key} className={`px-4 py-4 align-middle ${al(c)}`}>{cell(c, r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} className="card space-y-2 p-4">
            {columns.map((c) => (c.label ? (
              <div key={c.key} className="flex items-start justify-between gap-3">
                <span className="meta">{c.label}</span>
                <span className="text-right">{cell(c, r)}</span>
              </div>
            ) : <div key={c.key} className="pt-1">{cell(c, r)}</div>))}
          </li>
        ))}
      </ul>
    </>
  );
}
