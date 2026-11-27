// Chooses the provider: MOBILE_MONEY_MODE=mock (default, simulator) or sandbox (real MTN / Airtel sandbox APIs).
exports.getProvider = (name) => {
  if ((process.env.MOBILE_MONEY_MODE || 'mock') !== 'sandbox') return require('./mockProvider');
  return name === 'airtel' ? require('./airtelProvider') : require('./mtnProvider');
};
