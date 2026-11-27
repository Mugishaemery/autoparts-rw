// FR8: Product page: photo, price in RWF, OEM, stock, compatible vehicles, seller info, FITS badge.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useVehicle } from '../context/VehicleContext';
import { formatRWF } from '../utils/format';
import FitBadge from '../components/FitBadge';
import PartImage from '../components/PartImage';
import { useCategories } from '../context/CategoriesContext';
import VehicleSelector from '../components/VehicleSelector';
import PurchaseBar from '../components/PurchaseBar';
import ReviewsSection from '../components/ReviewsSection';
import StarRating from '../components/StarRating';

export default function PartDetails() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { vehicle } = useVehicle();
  const { label } = useCategories();
  const [part, setPart] = useState(null);
  const [error, setError] = useState('');
  const vehicleId = vehicle && vehicle.vehicleId;

  useEffect(() => {
    setError('');
    api.get(`/parts/${id}`, { params: vehicleId ? { vehicleId } : {} })
      .then((r) => setPart(r.data.part))
      .catch((e) => setError(errorText(e, i18n.language, t)));
  }, [id, vehicleId, i18n.language, t]);

  if (error) return <p role="alert" className="p-6 text-center text-red-800">{error}</p>;
  if (!part) return <p className="p-6 text-center" aria-busy="true">{t('common.loading')}</p>;

  // Group compatible vehicles: "Toyota Corolla: 2009-2013, 2014-2019"
  const groups = {};
  part.compatibleVehicles.forEach((v) => {
    const k = `${v.make} ${v.model}`;
    (groups[k] = groups[k] || []).push(`${v.yearFrom}–${v.yearTo}`);
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <Link to="/parts" className="inline-flex items-center min-h-[48px] font-semibold underline">← {t('parts.title')}</Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <PartImage part={part} className="w-full h-64 md:h-96 rounded-lg" />

        <div className="space-y-3">
          <h1 className="text-2xl font-bold">{part.name[i18n.language]}</h1>
          <p className="text-2xl font-extrabold">{formatRWF(part.price)}</p>

          {part.fits === null ? (
            <div className="space-y-2">
              <p className="text-road/80">{t('parts.pickVehicleToCheck')}</p>
              <VehicleSelector />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <FitBadge fits={part.fits} />
              <span className="text-sm text-road/70">{vehicle.label}</span>
            </div>
          )}

          <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1">
            <dt className="text-road/70">{t('parts.oem')}</dt><dd className="font-semibold">{part.oemNumber}</dd>
            <dt className="text-road/70">{t('parts.category')}</dt><dd>{label(part.category)}</dd>
            <dt className="text-road/70">{t('parts.stock')}</dt>
            <dd className={part.stock === 0 ? 'text-red-800 font-semibold' : ''}>
              {part.stock === 0 ? t('parts.outOfStock') : t('parts.inStockCount', { count: part.stock })}
            </dd>
            <dt className="text-road/70">{t('parts.seller')}</dt>
            <dd>{part.seller && (part.seller.shopName || part.seller.name)} ({part.shop})</dd>
          </dl>

          {part.description && part.description[i18n.language] && <p>{part.description[i18n.language]}</p>}
          {part.ratingCount > 0 && <p><StarRating value={part.ratingAvg} /> {part.ratingAvg} ({part.ratingCount})</p>}
          <PurchaseBar part={part} />
        </div>
      </div>

      <section className="bg-white rounded-lg border border-line p-4">
        <h2 className="font-bold mb-2">{t('parts.compatibleVehicles')}</h2>
        <ul className="space-y-1">
          {Object.entries(groups).map(([name, ranges]) => (
            <li key={name}><span className="font-semibold">{name}</span>: {ranges.join(', ')}</li>
          ))}
        </ul>
      </section>

      <ReviewsSection partId={part._id} />
    </div>
  );
}
