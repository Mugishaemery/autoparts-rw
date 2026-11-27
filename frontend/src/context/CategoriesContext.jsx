// Categories, shops and price range come from the server (the admin can add categories, NFR6).
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';

const Ctx = createContext(null);
export const useCategories = () => useContext(Ctx);

export function CategoriesProvider({ children }) {
  const { t, i18n } = useTranslation();
  const [meta, setMeta] = useState({ categories: [], shops: [], priceRange: null });

  const reload = useCallback(() => { api.get('/parts/meta').then((r) => setMeta(r.data)).catch(() => {}); }, []);
  useEffect(() => { reload(); }, [reload]);

  // Name of a category in the current language
  const label = (key) => {
    const c = meta.categories.find((x) => x.key === key);
    return c ? c.name[i18n.language] : t(`parts.categories.${key}`, { defaultValue: key });
  };

  return <Ctx.Provider value={{ meta, label, reload }}>{children}</Ctx.Provider>;
}
