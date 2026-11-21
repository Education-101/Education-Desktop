/** Tells the menu badges (new exclusions, open equipment reports) to count again. */
export const refreshInbox = () => window.dispatchEvent(new Event('inbox:changed'));
