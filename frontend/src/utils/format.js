// Money is always shown in RWF (no decimals).
export const formatRWF = (n) => `${Number(n).toLocaleString('en-US')} RWF`;
