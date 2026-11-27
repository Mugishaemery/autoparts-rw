// Cart logic used by the chatbot now, and by the Cart API in Part 5.
const Part = require('../models/Part');
const { Cart } = require('../models/Cart');

// Adds a part to the user's cart. Never lets the quantity go above the stock.
exports.addToCart = async (userId, partId, quantity = 1) => {
  const part = await Part.findById(partId);
  if (!part) return { error: 'NOT_FOUND' };
  if (part.stock < 1) return { error: 'OUT_OF_STOCK', part };

  const cart = (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });
  const line = cart.items.find((i) => String(i.part) === String(partId));
  const wanted = (line ? line.quantity : 0) + quantity;
  const finalQty = Math.min(wanted, part.stock);

  if (line) line.quantity = finalQty;
  else cart.items.push({ part: partId, quantity: finalQty });
  await cart.save();

  return { part, quantity: finalQty, capped: wanted > part.stock };
};

// Sets an exact quantity (never above stock).
exports.setQuantity = async (userId, partId, quantity) => {
  const part = await Part.findById(partId);
  if (!part) return { error: 'NOT_FOUND' };
  const cart = await Cart.findOne({ user: userId });
  const line = cart && cart.items.find((i) => String(i.part) === String(partId));
  if (!line) return { error: 'NOT_IN_CART' };
  line.quantity = Math.max(1, Math.min(quantity, Math.max(part.stock, 1)));
  await cart.save();
  return { quantity: line.quantity, capped: quantity > part.stock };
};

exports.removeItem = async (userId, partId) => {
  await Cart.updateOne({ user: userId }, { $pull: { items: { part: partId } } });
};

exports.clearCart = async (userId) => {
  await Cart.updateOne({ user: userId }, { $set: { items: [] } });
};

// Cart with live prices and stock, ready for the screen. Totals are calculated HERE, never by the browser.
exports.getCartView = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.part', 'name price stock images category oemNumber shop seller').lean();
  const items = ((cart && cart.items) || [])
    .filter((i) => i.part) // the part may have been deleted by its seller
    .map((i) => ({
      part: i.part,
      quantity: i.quantity,
      lineTotal: i.part.price * i.quantity,
      available: i.part.stock >= i.quantity, // false = not enough stock any more
    }));
  return {
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((n, i) => n + i.lineTotal, 0),
    canCheckout: items.length > 0 && items.every((i) => i.available),
  };
};
