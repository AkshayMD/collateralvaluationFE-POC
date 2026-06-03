/**
 * Default page shell: full width of `<main>`, vertical rhythm, symmetric horizontal inset (Tailwind-only; no `mx-auto`).
 * Applied once in `Layout.tsx` so every protected route uses the available area beside the sidebar.
 */
export const pageShellClassName =
  'w-full min-w-0 max-w-full px-6 sm:px-8 pt-4 pb-12 max-[640px]:pt-3 max-[640px]:pb-8';
