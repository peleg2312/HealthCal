/**
 * The web build loads each route's code as its own file, and Expo Router asks for a screen's file only once the root
 * layout is ready (its fonts and the saved data), so on a slow network the first screen waited one more round trip
 * after everything else had arrived. This module, imported by the root layout (src/app/_layout.tsx), asks for the
 * opened tab's file as soon as the root layout's own file has run, while the fonts and the saved data load: the
 * router's request then finds it loaded. (Imported from the entry, index.ts, Metro's web chunks no longer load.)
 * It only fetches and defines the module; nothing is drawn, and a failed fetch is left to the router as before.
 */
const path = typeof window === 'undefined' ? '' : window.location.pathname.replace(/\/+$/, '') || '/';

if (path === '/') import('@/app/(tabs)/index').catch(() => {});
else if (path === '/diary') import('@/app/(tabs)/diary').catch(() => {});
else if (path === '/train') import('@/app/(tabs)/train').catch(() => {});
else if (path === '/progress') import('@/app/(tabs)/progress').catch(() => {});

export {};
