import { useEffect, useState } from 'react';
import { recognitionSupport } from './speech';

/** What this browser can do with the microphone right now. */
export type MicAvailability = 'checking' | 'ready' | 'unsupported' | 'insecure' | 'denied';

/**
 * Checks the two things that stop voice mode before the learner taps anything: the
 * browser having no speech recognition at all, and the microphone permission being
 * refused. A screen can then say what is wrong instead of showing a dead button.
 *
 * Permission state is only readable where the browser supports the query; where it
 * does not (Safari, Firefox) the answer is "ready", because the microphone prompt
 * there is decided on the first tap and cannot be known in advance.
 */
export function useMicAvailability(): MicAvailability {
  const [state, setState] = useState<MicAvailability>('checking');

  useEffect(() => {
    const support = recognitionSupport();
    if (!support.supported) {
      setState(support.reason === 'insecure' ? 'insecure' : 'unsupported');
      return;
    }

    let cancelled = false;
    const permissions = navigator.permissions;
    if (!permissions?.query) {
      setState('ready');
      return;
    }

    permissions
      .query({ name: 'microphone' as PermissionName })
      .then((status) => {
        if (cancelled) return;
        setState(status.state === 'denied' ? 'denied' : 'ready');
        // The learner may allow or block it while the screen is open.
        status.onchange = () => {
          if (!cancelled) setState(status.state === 'denied' ? 'denied' : 'ready');
        };
      })
      .catch(() => {
        if (!cancelled) setState('ready');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
