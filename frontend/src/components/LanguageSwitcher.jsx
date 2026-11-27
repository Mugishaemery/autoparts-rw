// EN | RW switcher. "compact" = tiny text toggles for the dark top bar (desktop). Otherwise big touch buttons (min 48px).
import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher({ compact = false }) {
  const { i18n } = useTranslation();
  const set = (lng) => { i18n.changeLanguage(lng); localStorage.setItem('lang', lng); };

  return (
    <div className={compact ? 'inline-flex items-center gap-1' : 'inline-flex overflow-hidden rounded-lg border border-slate-300'} role="group" aria-label="Language">
      {['rw', 'en'].map((lng) => (
        <button key={lng} type="button" onClick={() => set(lng)} aria-pressed={i18n.language === lng}
          className={compact
            ? `rounded px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest ${i18n.language === lng ? 'bg-white text-ink' : 'text-slate-300 hover:text-white'}`
            : `min-h-[48px] min-w-[52px] px-3 font-mono text-sm font-bold uppercase tracking-widest ${i18n.language === lng ? 'bg-ink text-white' : 'bg-white text-ink'}`}>
          {lng}
        </button>
      ))}
    </div>
  );
}
