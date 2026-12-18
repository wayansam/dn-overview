declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

// Sends an event to Google Analytics. gtag only exists on the deployed site
// (see index.html), so elsewhere this does nothing.
// Never send personal details: no emails, account, ID or character names.
export const trackEvent = (
  name: string,
  params: Record<string, string | number> = {},
) => {
  if (typeof window.gtag === "function") window.gtag("event", name, params);
};
