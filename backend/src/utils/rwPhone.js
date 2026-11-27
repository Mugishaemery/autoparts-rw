// Rwanda mobile numbers: 078XXXXXXX / 079XXXXXXX = MTN,  072XXXXXXX / 073XXXXXXX = Airtel.
// Accepts: 078xxxxxxx, 78xxxxxxx, 25078xxxxxxx, +25078xxxxxxx (spaces and dashes are ignored).
const RX = /^(?:\+?250|0)?(7[2389]\d{7})$/;

exports.normalizePhone = (input) => {
  const m = RX.exec(String(input || '').replace(/[\s-]/g, ''));
  if (!m) return null;
  const national = m[1]; // 78xxxxxxx
  const provider = national.startsWith('78') || national.startsWith('79') ? 'mtn' : 'airtel';
  return { local: `0${national}`, national, msisdn: `250${national}`, provider };
};

// 0781234567 -> 078****567  (we only keep the masked version)
exports.maskPhone = (local) => `${local.slice(0, 3)}****${local.slice(-3)}`;
