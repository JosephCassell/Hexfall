/**
 * Whether the Dev Room / Dev Panel are available. On in `npm run dev` and `npm run electron:dev`;
 * off in production builds (the release downloads) unless built with VITE_DEV_TOOLS=1.
 */
export const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === '1';
