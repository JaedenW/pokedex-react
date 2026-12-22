export const ANNOUNCER_ID = 'announcer';

/** Has a screen reader say something, through the live region in App. */
export function announce(message: string) {
  const region = document.getElementById(ANNOUNCER_ID);
  if (region) region.textContent = message;
}
