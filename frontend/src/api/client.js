// One axios instance for the whole app.
// Default "/api" = same address as the website. On your computer Vite forwards it to the backend (vite.config.js);
// on Railway nginx forwards it (frontend/nginx.conf.template).
import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || '/api';

let csrfToken = null; // kept in memory only (not localStorage)
export const setCsrf = (t) => { csrfToken = t; };

const api = axios.create({ baseURL: API_URL, withCredentials: true, timeout: 15000 }); // withCredentials = send the cookie

// Add the CSRF header to every request.
api.interceptors.request.use((cfg) => {
  if (csrfToken) cfg.headers['X-CSRF-Token'] = csrfToken;
  return cfg;
});

// Turns any error into a friendly message in the user's language (NFR4, NFR5).
export const errorText = (err, lang, t) => {
  if (!err.response) return t('auth.networkError'); // no internet / server down
  const m = err.response.data && err.response.data.message;
  return (m && m[lang]) || t('auth.unknownError');
};

export default api;
