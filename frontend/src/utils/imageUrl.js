// A part stores photo IDs. The photo itself is served by the backend at /api/images/<id>.
import { API_URL } from '../api/client';

export const imageUrl = (id) => (/^(https?:)?\//.test(id) ? id : `${API_URL}/images/${id}`);
