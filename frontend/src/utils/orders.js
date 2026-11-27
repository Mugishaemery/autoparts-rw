// Small helpers shared by the order screens.
export const orderCode = (id) => String(id).slice(-6).toUpperCase(); // same short code the chatbot shows
export const formatDate = (d) => new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
export const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'];
