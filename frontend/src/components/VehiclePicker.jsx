// The seller ticks every vehicle a part fits. This creates the Part <-> Vehicle many-to-many links (FR5).
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';

export default function VehiclePicker({ selected, onChange }) {
  const { t } = useTranslation();
  const [vehicles, setVehicles] = useState([]);
  useEffect(() => { api.get('/vehicles/all').then((r) => setVehicles(r.data.vehicles)).catch(() => {}); }, []);

  // Group: "Toyota Corolla" -> [generation, generation]
  const groups = useMemo(() => {
    const g = {};
    vehicles.forEach((v) => { (g[`${v.make} ${v.model}`] = g[`${v.make} ${v.model}`] || []).push(v); });
    return Object.entries(g);
  }, [vehicles]);

  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const toggleGroup = (list) => {
    const ids = list.map((v) => v._id);
    const all = ids.every((id) => selected.includes(id));
    onChange(all ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])]);
  };

  return (
    <div className="space-y-3">
      {groups.map(([name, list]) => (
        <fieldset key={name} className="rounded-lg border border-line bg-white p-3">
          <legend className="px-1 font-semibold">{name}</legend>
          <button type="button" onClick={() => toggleGroup(list)} className="mb-1 min-h-[48px] text-sm font-semibold underline">{t('seller.form.selectAll')}</button>
          <div className="flex flex-wrap gap-2">
            {list.map((v) => (
              <label key={v._id} className={`inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border px-3 ${selected.includes(v._id) ? 'border-brand bg-brand/10' : 'border-line'}`}>
                <input type="checkbox" className="h-5 w-5" checked={selected.includes(v._id)} onChange={() => toggle(v._id)} />
                {v.yearFrom}–{v.yearTo}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
