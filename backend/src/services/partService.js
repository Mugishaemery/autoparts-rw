// Deleting a part must also clean everything that points to it (links, photos, carts, wishlists).
// Old ORDERS keep their own copy of the name and price, so order history stays correct.
const Part = require('../models/Part');
const Compatibility = require('../models/Compatibility');
const Image = require('../models/Image');
const { Cart, Wishlist } = require('../models/Cart');

exports.deletePart = async (part) => {
  await Promise.all([
    Part.deleteOne({ _id: part._id }),
    Compatibility.deleteMany({ part: part._id }),
    Image.deleteMany({ _id: { $in: part.images || [] } }),
    Cart.updateMany({}, { $pull: { items: { part: part._id } } }),
    Wishlist.updateMany({}, { $pull: { parts: part._id } }),
  ]);
};
