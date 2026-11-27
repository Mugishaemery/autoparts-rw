// Shows the first photo (lazy loaded). If a part has no photo yet, shows a plain placeholder with its category.
import { useTranslation } from 'react-i18next';
import { useCategories } from '../context/CategoriesContext';
import { imageUrl } from '../utils/imageUrl';

export default function PartImage({ part, className = '' }) {
  const { i18n } = useTranslation();
  const { label } = useCategories();
  const src = part.images && part.images[0];
  if (src) return <img src={imageUrl(src)} alt={part.name[i18n.language]} loading="lazy" className={`object-cover ${className}`} />;
  return (
    <div className={`flex items-center justify-center bg-road/10 text-road/60 text-sm ${className}`} role="img" aria-label={part.name[i18n.language]}>
      {label(part.category)}
    </div>
  );
}
