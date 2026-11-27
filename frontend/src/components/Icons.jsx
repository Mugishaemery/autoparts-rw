// Thin outline icons (inline SVG: no extra download). Use like <Cart className="h-5 w-5" />
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const I = (d, extra) => function Icon({ className = 'h-5 w-5', filled = false }) {
  return <svg viewBox="0 0 24 24" className={className} {...base} {...(filled ? { fill: 'currentColor' } : {})} {...extra}>{d}</svg>;
};

export const Search = I(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const Heart = I(<path d="M12 20s-7-4.4-9-9.2C1.8 7.4 3.7 4.5 6.8 4.5c1.9 0 3.4 1 5.2 3 1.8-2 3.3-3 5.2-3 3.1 0 5 2.9 3.8 6.3C19 15.6 12 20 12 20Z" />);
export const Cart = I(<><path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L19.5 8H6" /><circle cx="9.5" cy="19" r="1.3" /><circle cx="17" cy="19" r="1.3" /></>);
export const User = I(<><circle cx="12" cy="8" r="4" /><path d="M4 20c1-4 4-6 8-6s7 2 8 6" /></>);
export const Wrench = I(<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5Zm0 0-2-2m-6 13 2 2" />);
export const Arrow = I(<path d="M7 17 17 7M8 7h9v9" />);
export const Sparkle = I(<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7ZM19 15c.3 1.8 1.2 2.7 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.3 2.7-1.2 3-3Z" />);
export const Pencil = I(<path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />);
export const Trash = I(<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v6m4-6v6" />);
export const Camera = I(<><path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" /><circle cx="12" cy="13" r="3.5" /></>);
export const Pin = I(<><path d="M12 21s-6.5-5.4-6.5-11A6.5 6.5 0 0 1 12 3.5 6.5 6.5 0 0 1 18.5 10c0 5.6-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>);
export const Upload = I(<path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v4h16v-4" />);
export const Wallet = I(<><path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Zm0 0V6a2 2 0 0 1 2-2h11" /><path d="M16 14h4" /></>);
export const Box = I(<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9M12 12 4 7.5" />);
export const Truck = I(<><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>);
export const Coins = I(<><circle cx="9" cy="9" r="5" /><path d="M14 6.5A5 5 0 1 1 9.5 14" /></>);
export const Check = I(<path d="m5 12 4.5 4.5L19 7" />);
