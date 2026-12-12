// Leave empty in development – Vite proxies /api, /uploads and /socket.io to the backend.
// Set VITE_API_URL only if the frontend and backend are deployed on different domains.
export const API_URL = import.meta.env.VITE_API_URL || '';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL || undefined;

export const APP_NAME = 'Chatly';
export const MESSAGE_PAGE_SIZE = 40;
export const EDIT_WINDOW_MS = 15 * 60 * 1000;
export const DELETE_EVERYONE_WINDOW_MS = 2 * 24 * 60 * 60 * 1000;
export const MAX_RECORDING_SECONDS = 15 * 60;
export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

export const WALLPAPERS = [
  { id: 'default', label: 'Default' },
  { id: 'plain', label: 'Plain' },
  { id: 'mint', label: 'Mint' },
  { id: 'sky', label: 'Sky' },
  { id: 'sand', label: 'Sand' },
  { id: 'lavender', label: 'Lavender' },
  { id: 'rose', label: 'Rose' },
  { id: 'slate', label: 'Slate' },
];

export const STATUS_COLORS = ['#075E54', '#128C7E', '#25D366', '#34B7F1', '#5E35B1', '#C2185B', '#E65100', '#37474F', '#6D4C41', '#AD1457'];
