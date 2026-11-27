// FR6: Make > Model > Year. When a Year is chosen we know the exact vehicle and save it for the whole app.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import { useVehicle } from '../context/VehicleContext';

const selectClass = 'w-full min-h-[48px] px-3 rounded-lg border border-road/30 bg-white text-base';

export default function VehicleSelector() {
  const { t } = useTranslation();
  const { vehicle, setVehicle } = useVehicle();
  const [makes, setMakes] = useState([]);
  const [models, setModels] = useState([]);
  const [years, setYears] = useState([]);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');

  useEffect(() => { api.get('/vehicles/makes').then((r) => setMakes(r.data.makes)).catch(() => {}); }, []);

  const pickMake = (m) => {
    setMake(m); setModel(''); setModels([]); setYears([]);
    if (m) api.get('/vehicles/models', { params: { make: m } }).then((r) => setModels(r.data.models)).catch(() => {});
  };
  const pickModel = (m) => {
    setModel(m); setYears([]);
    if (m) api.get('/vehicles/years', { params: { make, model: m } }).then((r) => setYears(r.data.years)).catch(() => {});
  };
  const pickYear = (vehicleId) => {
    const y = years.find((x) => x.vehicleId === vehicleId);
    if (y) setVehicle({ vehicleId, label: `${make} ${model} ${y.year}` });
  };

  // A vehicle is already chosen: show it with a "change" button
  if (vehicle) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand/15 border border-brand/40 p-3">
        <p className="font-semibold">{vehicle.label}</p>
        <button type="button" onClick={() => setVehicle(null)} className="min-h-[48px] px-4 rounded-lg border border-road/30 bg-white font-semibold">
          {t('parts.changeVehicle')}
        </button>
      </div>
    );
  }

  return (
    <section className="rounded-lg bg-white border border-line p-4" aria-label={t('parts.selectVehicle')}>
      <h2 className="font-bold mb-3">{t('parts.selectVehicle')}</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <label>
          <span className="block mb-1 text-sm font-medium">{t('parts.make')}</span>
          <select className={selectClass} value={make} onChange={(e) => pickMake(e.target.value)}>
            <option value="">—</option>
            {makes.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label>
          <span className="block mb-1 text-sm font-medium">{t('parts.model')}</span>
          <select className={selectClass} value={model} disabled={!make} onChange={(e) => pickModel(e.target.value)}>
            <option value="">—</option>
            {models.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label>
          <span className="block mb-1 text-sm font-medium">{t('parts.year')}</span>
          <select className={selectClass} value="" disabled={!model} onChange={(e) => pickYear(e.target.value)}>
            <option value="">—</option>
            {years.map((y) => <option key={y.year} value={y.vehicleId}>{y.year}</option>)}
          </select>
        </label>
      </div>
    </section>
  );
}
