// Talks to the Python AI service using the AI_SERVICE_URL variable (Railway internal URL, never localhost).
// Needs Node 18+ (built-in fetch, FormData, Blob).
class AiError extends Error {
  constructor(code, status, details) {
    super(code);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function call(path, init) {
  const base = process.env.AI_SERVICE_URL;
  if (!base) throw new AiError('AI_NOT_CONFIGURED');

  const headers = { ...(init.headers || {}) };
  if (process.env.AI_INTERNAL_KEY) headers['X-Internal-Key'] = process.env.AI_INTERNAL_KEY;

  let res;
  try {
    res = await fetch(`${base}${path}`, { ...init, headers, signal: AbortSignal.timeout(20000) });
  } catch (e) {
    throw new AiError('AI_UNAVAILABLE'); // service down, sleeping or too slow
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new AiError((data && data.code) || 'AI_ERROR', res.status, data);
  return data;
}

// FR4: send the photo, get Top 3 matches
exports.identifyImage = (buffer, mimetype) => {
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimetype }), 'upload');
  return call('/ai/identify', { method: 'POST', body: form });
};

// FR13: send the text, get intent + entities
exports.understand = (message, language) =>
  call('/ai/chat/understand', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, language }),
  });

// For the health check
exports.health = () => call('/ai/health', { method: 'GET' });
exports.AiError = AiError;
