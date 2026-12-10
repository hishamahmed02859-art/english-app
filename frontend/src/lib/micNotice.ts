const KEY = 'mic-notice-seen';

export type MicAlternative = 'typing' | 'skip';

export interface MicNoticeRequest {
  alternative: MicAlternative;
  start: () => void;
}

export const MIC_NOTICE_EVENT = 'mic-notice-request';

/**
 * Whether the honest line about the microphone still has to be shown in this browser.
 * Private mode cannot store the answer, so the line shows again there: saying it twice
 * is the harmless way to fail.
 */
export function micNoticePending(): boolean {
  try {
    return localStorage.getItem(KEY) !== '1';
  } catch {
    return true;
  }
}

export function markMicNoticeSeen(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Nothing to do: the line shows once more next time.
  }
}

/**
 * Starts listening, except on the first microphone use in this browser, where it asks
 * the screen to show one short line first. The button on that line starts listening,
 * so it is a line before the microphone opens, not a gate in front of it.
 */
export function withMicNotice(start: () => void, alternative: MicAlternative = 'typing'): void {
  if (!micNoticePending()) {
    start();
    return;
  }
  window.dispatchEvent(
    new CustomEvent<MicNoticeRequest>(MIC_NOTICE_EVENT, { detail: { alternative, start } }),
  );
}
