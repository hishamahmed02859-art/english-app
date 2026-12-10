import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, MicOff, PhoneOff, Plus, Send, Volume2 } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useArabicVisibility } from '../contexts/ArabicVisibilityContext';

import { ErrorBanner } from '../components/ErrorBanner';
import { apiErrorMessage } from '../lib/api';
import { tutorApi } from '../lib/endpoints';
import {
  getSpeechRate,
  primeSpeech,
  recognitionSupport,
  speak,
  speechSupport,
  startListening,
  stopSpeaking,
} from '../lib/speech';
import type { TutorReply } from '../lib/types';

interface BubbleMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  en?: string;
  ar?: string;
  correctionEn?: string | null;
  correctionAr?: string | null;
  /** Said out loud rather than typed, so the thread can show it came from the mic. */
  spoken?: boolean;
}

const SESSION_KEY = 'tutorSessionId';

export function AILabPage() {
  const { visible: arabicVisible } = useArabicVisibility();
  const { t } = useTranslation();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<BubbleMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [interim, setInterim] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const voiceOnRef = useRef(false);
  const sendingRef = useRef(false);
  const sendRef = useRef<(text: string, spoken?: boolean) => void>(() => {});
  const listenRef = useRef<() => void>(() => {});

  const startChat = useCallback(async () => {
    setStarting(true);
    setError('');
    try {
      const data = await tutorApi.start();
      setSessionId(data.sessionId);
      sessionStorage.setItem(SESSION_KEY, data.sessionId);
      const content = data.message.content as TutorReply;
      setMessages([
        {
          id: String(data.message.id),
          role: 'assistant',
          text: content.text,
          en: content.en,
          ar: content.ar,
          correctionEn: content.correctionEn,
          correctionAr: content.correctionAr,
        },
      ]);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setStarting(false);
    }
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (!stored) return;
    let cancelled = false;
    const restore = async () => {
      try {
        const history = await tutorApi.history(stored);
        if (cancelled || history.length === 0) return;
        setSessionId(stored);
        setMessages(
          history.map((message) => ({
            id: String(message.id),
            role: message.role,
            text: message.content,
          })),
        );
      } catch {
        sessionStorage.removeItem(SESSION_KEY);
      }
    };
    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, interim]);

  // Leaving the page must not leave the microphone or a voice running.
  useEffect(() => {
    return () => {
      voiceOnRef.current = false;
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  const speakAnswer = useCallback((reply: TutorReply, done: () => void) => {
    const english = reply.en || reply.text;
    setSpeaking(true);
    speak(english, 'en-US', getSpeechRate(), () => {
      // The correction is the part he is meant to hear again, so it follows the answer.
      if (reply.correctionEn) {
        speak(reply.correctionEn, 'en-US', getSpeechRate(), () => {
          setSpeaking(false);
          done();
        });
        return;
      }
      setSpeaking(false);
      done();
    });
  }, []);

  const sendText = useCallback(
    async (text: string, spoken = false) => {
      const trimmed = text.trim();
      if (!trimmed || !sessionId || sendingRef.current) return;
      setInput('');
      setInterim('');
      setError('');
      setMessages((current) => [...current, { id: `u-${Date.now()}`, role: 'user', text: trimmed, spoken }]);
      setSending(true);
      sendingRef.current = true;
      try {
        const data = await tutorApi.send(sessionId, trimmed);
        setMessages((current) => [
          ...current,
          {
            id: String(data.message.id),
            role: 'assistant',
            text: data.reply.text,
            en: data.reply.en,
            ar: data.reply.ar,
            correctionEn: data.reply.correctionEn,
            correctionAr: data.reply.correctionAr,
          },
        ]);
        setSending(false);
        sendingRef.current = false;
        if (spoken) {
          // A spoken turn stays a conversation: the answer is read out, then the mic reopens.
          speakAnswer(data.reply, () => {
            if (voiceOnRef.current) listenRef.current();
          });
          return;
        }
        if (voiceOnRef.current) listenRef.current();
      } catch (caught) {
        setError(apiErrorMessage(caught));
        setSending(false);
        sendingRef.current = false;
        if (voiceOnRef.current) listenRef.current();
      }
    },
    [sessionId, speakAnswer],
  );

  sendRef.current = (text, spoken) => {
    void sendText(text, spoken);
  };

  const stopVoice = useCallback(() => {
    voiceOnRef.current = false;
    setVoiceOn(false);
    setListening(false);
    setInterim('');
    setSpeaking(false);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    stopSpeaking();
  }, []);

  const startListen = useCallback(() => {
    if (!voiceOnRef.current || sendingRef.current) return;
    const support = recognitionSupport();
    if (!support.supported) {
      voiceOnRef.current = false;
      setVoiceOn(false);
      setNotice(support.reason === 'insecure' ? t('tutor.voiceInsecure') : t('tutor.micUnsupported'));
      return;
    }
    // The tutor must not hear itself answer.
    stopSpeaking();
    setSpeaking(false);
    let delivered = false;
    const recognition = startListening(
      (finalText) => {
        delivered = true;
        setListening(false);
        sendRef.current(finalText, true);
      },
      () => {
        setListening(false);
        // The microphone closing on its own is a pause, not the end of the call.
        if (delivered || !voiceOnRef.current || sendingRef.current) return;
        window.setTimeout(() => {
          if (voiceOnRef.current && !sendingRef.current) listenRef.current();
        }, 350);
      },
      (code) => {
        setListening(false);
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setNotice(t('tutor.micBlocked'));
          voiceOnRef.current = false;
          setVoiceOn(false);
          return;
        }
        if (code === 'network') setNotice(t('tutor.micNetwork'));
      },
      { lang: 'en-US', interim: setInterim, continuous: false, silent: true },
    );
    if (recognition) {
      recognitionRef.current = recognition;
      setListening(true);
    }
  }, [t]);

  listenRef.current = startListen;

  const toggleVoice = () => {
    if (voiceOn) {
      stopVoice();
      return;
    }
    setNotice('');
    // Must happen inside the tap: iOS only lets later speech through after this.
    primeSpeech();
    const support = recognitionSupport();
    if (!support.supported) {
      setNotice(support.reason === 'insecure' ? t('tutor.voiceInsecure') : t('tutor.micUnsupported'));
      return;
    }
    voiceOnRef.current = true;
    setVoiceOn(true);
    startListen();
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || !sessionId) return;
    await sendText(text);
  };

  const support = speechSupport();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('tutor.title')}</h1>
          <p className="text-sm text-slate-500">
            {arabicVisible ? t('tutor.subtitle') : t('tutor.subtitleArabic')}
          </p>
        </div>
        <Button variant="secondary" loading={starting} onClick={startChat}>
          <Plus size={16} /> {t('tutor.newChat')}
        </Button>
      </div>

      {error ? <ErrorBanner message={error} /> : null}

      <Card className="flex min-h-[55vh] flex-col gap-3">
        {messages.length === 0 ? (
          <p className="my-auto text-center text-sm text-slate-500">{t('tutor.startHint')}</p>
        ) : (
          <div className="flex-1 space-y-3 overflow-y-auto">
            {messages.map((message) => (
              <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 ${
                    message.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {message.role === 'assistant' && message.en ? (
                    <>
                      <p dir="ltr" className="font-semibold">
                        {message.en}
                      </p>
                      {arabicVisible && message.ar ? (
                        <p dir="rtl" className="mt-1 border-t border-slate-200 pt-1 text-slate-600">
                          {message.ar}
                        </p>
                      ) : null}
                      {message.correctionEn ? (
                        <p dir="ltr" className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800">
                          {t('tutor.correction')}: {message.correctionEn}
                        </p>
                      ) : null}
                      {arabicVisible && message.correctionAr ? (
                        <p dir="rtl" className="mt-1 text-xs text-amber-700">
                          {message.correctionAr}
                        </p>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => speak(message.en ?? message.text)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-700"
                      >
                        <Volume2 size={13} /> {t('tutor.speakReply')}
                      </button>
                    </>
                  ) : (
                    <p className="whitespace-pre-line" dir="auto">
                      {message.text}
                    </p>
                  )}
                </div>
              </div>
            ))}
            {interim ? (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm leading-7 text-brand-800">
                  <span dir="auto">{interim}</span>
                </div>
              </div>
            ) : null}
            {sending ? <p className="text-xs font-semibold text-slate-400">{t('tutor.thinking')}</p> : null}
            <div ref={bottomRef} />
          </div>
        )}

        {voiceOn ? (
          <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-800">
            <span className={`h-2.5 w-2.5 rounded-full ${listening ? 'animate-ping bg-brand-600' : 'bg-brand-300'}`} />
            {speaking ? t('tutor.speakingNow') : listening ? t('tutor.listeningNow') : t('tutor.voiceWaiting')}
          </div>
        ) : null}

        {notice ? <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">{notice}</p> : null}

        <p className="border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
          {voiceOn ? t('tutor.voiceHint') : t('tutor.aiNotice')}
        </p>

        <form onSubmit={send} className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={toggleVoice}
            aria-pressed={voiceOn}
            aria-label={voiceOn ? t('tutor.micStop') : t('tutor.micStart')}
            data-testid="voice-toggle"
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition ${
              listening
                ? 'bg-red-600 ring-4 ring-red-200'
                : voiceOn
                  ? 'bg-brand-700 ring-4 ring-brand-100'
                  : 'bg-brand-600 hover:bg-brand-700'
            }`}
          >
            {voiceOn ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
          {voiceOn ? (
            <button
              type="button"
              onClick={stopVoice}
              aria-label={t('tutor.endVoice')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700"
            >
              <PhoneOff size={16} />
            </button>
          ) : null}
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('tutor.placeholder')}
            className="field min-w-0 flex-1"
            dir="auto"
            disabled={!sessionId}
          />
          <Button type="submit" loading={sending} disabled={!sessionId || input.trim().length === 0}>
            <Send size={16} />
          </Button>
          <Button type="button" variant="ghost" onClick={stopSpeaking} aria-label={t('tutor.stopSpeaking')}>
            <Volume2 size={16} />
          </Button>
        </form>

        {!support.synthesis ? (
          <p className="text-[11px] font-semibold text-amber-700">{t('tutor.noVoiceOutput')}</p>
        ) : null}
      </Card>
    </div>
  );
}
