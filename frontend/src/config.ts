/** Optional real lesson video; empty = simulated player (poster + subtitles). */
export const LESSON_VIDEO_URL: string = import.meta.env.VITE_LESSON_VIDEO_URL || '';
/** Backend URL. Empty = offline demo mode (seed stories, phrase chips, browser voice). */
export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
export const VIDEO_ID = 'ghar-se-food-business';
