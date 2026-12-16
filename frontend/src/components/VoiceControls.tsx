import { useTranslation } from 'react-i18next';
import { Mic, MicOff, PhoneOff } from 'lucide-react';
import type { LiveVoice } from '../lib/useLiveVoice';
import { useMicAvailability } from '../lib/useMicAvailability';

/**
 * The microphone button and the end-voice button, shared by every chat screen so
 * the two chats cannot drift apart. Meant to sit inside the composer form.
 */
export function VoiceButtons({ voice }: { voice: LiveVoice }) {
  const { t } = useTranslation();
  const mic = useMicAvailability();
  // No dead button: where the browser cannot listen, the line below says why instead.
  if (mic === 'unsupported' || mic === 'insecure' || mic === 'denied') return null;
  return (
    <>
      <button
        type="button"
        onClick={voice.toggle}
        aria-pressed={voice.active}
        aria-label={voice.active ? t('voice.micStop') : t('voice.micStart')}
        data-testid="voice-toggle"
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition ${
          voice.listening
            ? 'bg-red-600 ring-4 ring-red-200'
            : voice.active
              ? 'bg-brand-700 ring-4 ring-brand-100'
              : 'bg-brand-600 hover:bg-brand-700'
        }`}
      >
        {voice.active ? <MicOff size={20} /> : <Mic size={20} />}
      </button>
      {voice.active ? (
        <button
          type="button"
          onClick={voice.stop}
          aria-label={t('voice.endVoice')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700"
        >
          <PhoneOff size={16} />
        </button>
      ) : null}
    </>
  );
}

/**
 * The line that says what the call is doing right now, and the plain notice when
 * this device cannot listen or cannot speak.
 */
export function VoiceStatus({ voice }: { voice: LiveVoice }) {
  const { t } = useTranslation();
  const mic = useMicAvailability();
  const micLine =
    mic === 'unsupported'
      ? t('voice.micUnsupportedLine')
      : mic === 'denied'
        ? t('voice.micDeniedLine')
        : mic === 'insecure'
          ? t('voice.insecure')
          : '';
  return (
    <>
      {micLine ? (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold leading-relaxed text-amber-800">
          {micLine}
        </p>
      ) : null}
      {voice.active ? (
        <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-800">
          <span className={`h-2.5 w-2.5 rounded-full ${voice.listening ? 'animate-ping bg-brand-600' : 'bg-brand-300'}`} />
          {voice.speaking ? t('voice.speakingNow') : voice.listening ? t('voice.listeningNow') : t('voice.waiting')}
        </div>
      ) : null}
      {voice.notice ? (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">{voice.notice}</p>
      ) : null}
      {!voice.canSpeak ? <p className="text-[11px] font-semibold text-amber-700">{t('voice.noOutput')}</p> : null}
    </>
  );
}

/** The words heard so far, shown in the thread as they arrive. */
export function VoiceInterimBubble({ voice }: { voice: LiveVoice }) {
  if (!voice.interim) return null;
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm leading-7 text-brand-800">
        <span dir="auto">{voice.interim}</span>
      </div>
    </div>
  );
}
