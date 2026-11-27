// Turns "days that had sales" into a full list of the last N days (days without sales = 0), for the charts.
exports.fillDays = (rows, days, end = new Date()) => {
  const byDay = Object.fromEntries(rows.map((r) => [r._id, r]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, total: byDay[key] ? byDay[key].total : 0, orders: byDay[key] ? byDay[key].orders : 0 });
  }
  return out;
};
