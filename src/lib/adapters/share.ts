/**
 * Share adapter isolated behind a tiny interface so Capacitor Share plugin can swap in cleanly.
 */

export interface ShareResult {
  method: 'web-share' | 'clipboard' | 'unsupported';
  message: string;
}

export async function shareSummaryText(title: string, text: string): Promise<ShareResult> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return { method: 'web-share', message: 'Shared via device share sheet.' };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { method: 'web-share', message: 'Share dismissed.' };
      }
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(`${title}\n\n${text}`);
      return { method: 'clipboard', message: 'Kit summary copied to clipboard.' };
    } catch {
      // Fall through
    }
  }

  return {
    method: 'unsupported',
    message: 'Use Print / Save as PDF to save or send this kit.'
  };
}
