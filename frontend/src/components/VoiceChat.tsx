import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { useArabicVisibility } from '../contexts/ArabicVisibilityContext';
import { apiErrorMessage } from '../lib/api';
import { tutorApi } from '../lib/endpoints';
import { speak, startListening, stopSpeaking } from '../lib/speech';
import type { TutorReply } from '../lib/types';

interface Turn {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  reply?: TutorReply;
}

interface VoiceChatProps {
  title: string;
  /** Sent with the first message so the tutor knows where the learner is. */
  openingContext: string;
  placeholder?: string;
}

/**
 * A spoken back-and-forth with the tutor: the learner talks, the app transcribes,
 * the AI answers, the answer is read aloud, and the mic opens again for the next turn.
 */
export function VoiceChat({ title, openingContext, placeholder }: VoiceChatProps) {
  const { t } = useTranslation();
  const { visible: arabicVisible } = useArabicVisibility();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [error, setError] = useState('');

  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const listeningRef = useRef(false);
  const nextId = useRef(1);
  const sendRef = useRef<(text: string) => void>(() => {});
  const startMicRef = useRef<() => void>(() => {});
  const turnsCountRef = useRef(0);

  useEffect(() => () => stopSpeaking(), []);

  const pushTurn = (turn: Omit<Turn, 'id'>) => {
    turnsCountRef.current += 1;
    setTurns((current) => [...current, { ...turn, id: nextId.current++ }]);
  };

  const startMic = useCallback(() => {
    if (listeningRef.current) return;
    stopSpeaking();
    const recognition = startListening(
      (transcript) => {
        listeningRef.current = false;
        recognitionRef.current = null;
        setListening(false);
        sendRef.current(transcript);
      },
      () => {
        listeningRef.current = false;
        recognitionRef.current = null;
        setListening(false);
      },
    );
    if (recognition) {
      recognitionRef.current = recognition;
      listeningRef.current = true;
      setListening(true);
    }
  }, []);
  startMicRef.current = startMic;

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message) return;
      setError('');
      setSending(true);
      pushTurn({ role: 'user', text: message });
      setInput('');
      try {
        let active = sessionId;
        if (!active) {
          const started = await tutorApi.start();
          active = started.sessionId;
          setSessionId(active);
        }
        const first = turnsCountRef.current <= 1;
        const result = await tutorApi.send(active, first ? `${openingContext}\n${message}` : message);
        const reply = result.reply;
        pushTurn({ role: 'assistant', text: reply.en || reply.ar, reply });
        if (autoSpeak) {
          const spoken = [reply.en, reply.correctionEn].filter(Boolean).join('. ');
          speak(spoken, 'en-US', undefined, () => {
            // Hands-free turn taking: reopen the mic once the tutor stops talking.
            if (!listeningRef.current) startMicRef.current();
          });
        }
      } catch (caught) {
        setError(apiErrorMessage(caught));
      } finally {
        setSending(false);
      }
    },
    [autoSpeak, openingContext, sessionId],
  );
  sendRef.current = (text: string) => {
    void send(text);
  };

  const toggleMic = () => {
    if (listeningRef.current) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      listeningRef.current = false;
      setListening(false);
      return;
    }
    startMic();
  };

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{title}</h2>
        <button
          type="button"
          onClick={() => {
            if (autoSpeak) stopSpeaking();
            setAutoSpeak((current) => !current);
          }}
          className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600"
          aria-label={t('voice.autoSpeak')}
        >
          {autoSpeak ? <Volume2 size={14} /> : <VolumeX size={14} />}
          {autoSpeak ? t('voice.on') : t('voice.off')}
        </button>
      </div>

      {turns.length === 0 ? (
        <p className="text-sm text-slate-500">{t('voice.hint')}</p>
      ) : (
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {turns.map((turn) =>
            turn.role === 'user' ? (
              <div key={turn.id} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl bg-brand-600 px-3 py-2 text-sm text-white">{turn.text}</p>
              </div>
            ) : (
              <div key={turn.id} className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-800">
                  {turn.reply ? (
                    <>
                      <p dir="ltr" className="font-semibold">
                        {turn.reply.en}
                      </p>
                      {arabicVisible && turn.reply.ar ? (
                        <p dir="rtl" className="mt-1 text-slate-600">
                          {turn.reply.ar}
                        </p>
                      ) : null}
                      {turn.reply.correctionEn ? (
                        <p dir="ltr" className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800">
                          {t('tutor.correction')}: {turn.reply.correctionEn}
                        </p>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => speak(turn.reply?.en ?? turn.text)}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand-700"
                      >
                        <Volume2 size={12} /> {t('tutor.speakReply')}
                      </button>
                    </>
                  ) : (
                    <p>{turn.text}</p>
                  )}
                </div>
              </div>
            ),
          )}
          {sending ? <p className="text-xs font-semibold text-slate-400">{t('tutor.thinking')}</p> : null}
        </div>
      )}

      {error ? <p className="text-xs font-semibold text-red-600">{error}</p> : null}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
        className="flex items-center gap-2"
      >
        <Button
          type="button"
          variant={listening ? 'danger' : 'secondary'}
          onClick={toggleMic}
          aria-label={t('voice.talk')}
        >
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
          {listening ? t('common.listening') : t('voice.talk')}
        </Button>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={placeholder ?? t('voice.placeholder')}
          className="field flex-1"
          dir="auto"
        />
        <Button type="submit" loading={sending} disabled={input.trim().length === 0}>
          <Send size={16} />
        </Button>
      </form>
    </Card>
  );
}
