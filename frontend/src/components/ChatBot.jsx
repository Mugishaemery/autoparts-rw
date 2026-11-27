// FR13: PartBot. Full-screen on mobile, floating window on desktop (NFR1).
// Part 6: the mobile bottom nav "Chat" button opens it with:  window.dispatchEvent(new Event('open-partbot'))
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { useVehicle } from '../context/VehicleContext';
import { formatRWF } from '../utils/format';
import FitBadge from './FitBadge';
import { Sparkle } from './Icons';

export default function ChatBot() {
  const { t, i18n } = useTranslation();
  const { vehicle } = useVehicle();
  const lang = i18n.language;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]); // { from, text, suggestions, quickReplies }
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastPartId, setLastPartId] = useState(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  // Open from anywhere (bottom nav in Part 6)
  useEffect(() => {
    const openIt = () => setOpen(true);
    window.addEventListener('open-partbot', openIt);
    return () => window.removeEventListener('open-partbot', openIt);
  }, []);

  // Close with the Escape key
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // First time opened: welcome message
  useEffect(() => {
    if (open && messages.length === 0) setMessages([{ from: 'bot', text: t('chat.welcome') }]);
    if (open) setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Always scroll to the newest message
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, busy]);

  const send = async ({ text, action }) => {
    if (busy) return;
    if (text) setMessages((m) => [...m, { from: 'user', text }]);
    setBusy(true);
    try {
      const res = await api.post('/chat', {
        ...(text ? { message: text } : { action }),
        language: lang,
        vehicleId: vehicle ? vehicle.vehicleId : undefined,
        context: { lastPartId: lastPartId || undefined },
      });
      const d = res.data;
      if (d.lastPartId) setLastPartId(d.lastPartId);
      setMessages((m) => [...m, { from: 'bot', text: d.reply, suggestions: d.suggestions, quickReplies: d.quickReplies, lang: d.language }]);
    } catch (err) {
      setMessages((m) => [...m, { from: 'bot', text: errorText(err, lang, t), error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    send({ text });
  };

  const examples = t('chat.examples', { returnObjects: true });

  return (
    <>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} aria-label={t('chat.open')}
          className="no-print hidden md:inline-flex items-center fixed z-40 bottom-4 right-4 min-h-[56px] px-5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold shadow-glow gap-2">
          <Sparkle className="h-5 w-5" /> {t('chat.fab')}
        </button>
      )}

      {open && (
        <div role="dialog" aria-label="PartBot"
          className="no-print fixed z-50 inset-0 md:inset-auto md:bottom-4 md:right-4 md:w-[380px] md:h-[560px] flex flex-col bg-paper md:rounded-lg md:border md:border-line md:shadow-2xl">
          <header className="flex items-center justify-between bg-ink text-white px-4 py-2 md:rounded-t-2xl">
            <h2 className="font-bold">PartBot</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label={t('chat.close')} className="min-h-[48px] min-w-[48px] text-2xl">×</button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-3" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={m.from === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={`max-w-[90%] rounded-lg px-3 py-2 ${m.from === 'user' ? 'bg-ink text-white' : m.error ? 'bg-red-50 text-red-900 border border-red-200' : 'bg-white border border-line'}`}>
                  <p className="whitespace-pre-wrap">{m.text}</p>

                  {m.suggestions && m.suggestions.length > 0 && (
                    <ul className="mt-2 space-y-2">
                      {m.suggestions.map((s) => {
                        const l = m.lang || lang;
                        return (
                          <li key={s.partId} className="rounded-lg border border-line bg-paper p-2">
                            <p className="font-semibold">{s.name[l]}</p>
                            <p className="text-sm text-road/70">{s.shop} · {s.oemNumber}</p>
                            <div className="flex flex-wrap items-center gap-2 my-1">
                              <span className="font-bold">{formatRWF(s.price)}</span>
                              <FitBadge fits={s.fits} />
                              {s.stock === 0 && <span className="text-sm text-red-800 font-semibold">{t('parts.outOfStock')}</span>}
                            </div>
                            <div className="flex gap-2">
                              <button type="button" disabled={s.stock === 0 || busy}
                                onClick={() => send({ action: { type: 'add_to_cart', partId: s.partId, quantity: 1 } })}
                                className="min-h-[48px] flex-1 rounded-lg bg-brand hover:bg-brand-dark text-white font-bold disabled:opacity-50">
                                {t('chat.addToCart')}
                              </button>
                              <Link to={`/parts/${s.partId}`} onClick={() => setOpen(false)}
                                className="min-h-[48px] px-3 inline-flex items-center rounded-lg border border-road/30 font-semibold">
                                {t('chat.details')}
                              </Link>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {m.quickReplies && m.quickReplies.map((q) => (
                    <Link key={q.href} to={q.href} onClick={() => setOpen(false)}
                      className="mt-2 inline-flex items-center min-h-[48px] px-4 rounded-lg bg-ink text-white font-semibold">
                      {q.label[m.lang || lang]}
                    </Link>
                  ))}
                </div>
              </div>
            ))}

            {messages.length === 1 && Array.isArray(examples) && (
              <div className="flex flex-wrap gap-2">
                {examples.map((ex) => (
                  <button key={ex} type="button" onClick={() => send({ text: ex })}
                    className="min-h-[48px] px-3 rounded-full border border-road/30 bg-white text-left">{ex}</button>
                ))}
              </div>
            )}

            {busy && <p className="text-sm text-road/70" aria-busy="true">{t('chat.typing')}</p>}
          </div>

          <form onSubmit={submit} className="flex gap-2 p-3 border-t border-line bg-white md:rounded-b-2xl">
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} maxLength={300}
              placeholder={t('chat.placeholder')} aria-label={t('chat.placeholder')}
              className="flex-1 min-h-[48px] px-3 rounded-lg border border-road/30 text-base" />
            <button type="submit" disabled={busy || !input.trim()} className="min-h-[48px] px-4 rounded-lg bg-brand hover:bg-brand-dark text-white font-semibold disabled:opacity-50">
              {t('chat.send')}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
