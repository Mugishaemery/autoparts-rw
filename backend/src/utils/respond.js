// Every error is sent in BOTH languages so the frontend can show the user's language (NFR4).
exports.sendError = (res, status, code, en, rw) =>
  res.status(status).json({ success: false, code, message: { en, rw } });
