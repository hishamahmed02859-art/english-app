import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Send, Volume2 } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useArabicVisibility } from '../contexts/ArabicVisibilityContext';

import { ErrorBanner } from '../components/ErrorBanner';
import { VoiceButtons, VoiceInterimBubble, VoiceStatus } from '../components/VoiceControls';
import { apiErrorMessage } from '../lib/api';
import { tutorApi } from '../lib/endpoints';
import { speak, stopSpeaking } from '../lib/speech';
import { useLiveVoice } from '../lib/useLiveVoice';
import type { TutorReply } from '../lib/types';

interface BubbleMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  en?: string;
  ar?: string;
  correctionEn?: string | null;
  correctionAr?: string | null;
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
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const sendingRef = useRef(false);
  const sendRef = useRef<(text: string, spoken?: boolean) => void>(() => {});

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

  const voice = useLiveVoice((text) => sendRef.current(text, true));

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, voice.interim]);

  const sendText = useCallback(
    async (text: string, spoken = false) => {
      const trimmed = text.trim();
      if (!trimmed || !sessionId || sendingRef.current) return;
      voice.hold();
      setInput('');
      setError('');
      setMessages((current) => [...current, { id: `u-${Date.now()}`, role: 'user', text: trimmed }]);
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
        if (spoken) voice.speakAnswer(data.reply.en || data.reply.text, data.reply.correctionEn);
        else voice.resume();
      } catch (caught) {
        setError(apiErrorMessage(caught));
        setSending(false);
        sendingRef.current = false;
        voice.resume();
      }
    },
    [sessionId, voice],
  );

  sendRef.current = (text, spoken) => {
    void sendText(text, spoken);
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || !sessionId) return;
    await sendText(text);
  };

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
            <VoiceInterimBubble voice={voice} />
            {sending ? <p className="text-xs font-semibold text-slate-400">{t('tutor.thinking')}</p> : null}
            <div ref={bottomRef} />
          </div>
        )}

        <VoiceStatus voice={voice} />

        <p className="border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500">
          {voice.active ? t('voice.modeHint') : t('tutor.aiNotice')}
        </p>

        <form onSubmit={send} className="flex items-center gap-2 pt-2">
          <VoiceButtons voice={voice} />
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
      </Card>
    </div>
  );
}
