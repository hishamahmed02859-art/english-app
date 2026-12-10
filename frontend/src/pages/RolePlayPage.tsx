import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardCheck, Plus, Send, Volume2 } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useArabicVisibility } from '../contexts/ArabicVisibilityContext';

import { ErrorBanner } from '../components/ErrorBanner';
import { Modal } from '../components/Modal';
import { VoiceButtons, VoiceInterimBubble, VoiceStatus } from '../components/VoiceControls';
import { apiErrorMessage } from '../lib/api';
import { roleplayApi } from '../lib/endpoints';
import { speak } from '../lib/speech';
import { useLiveVoice } from '../lib/useLiveVoice';
import type { RoleplayFeedback, RoleplayField } from '../lib/types';

interface Bubble {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  translationAr?: string;
  correctionAr?: string | null;
  correctionEn?: string | null;
}

export function RolePlayPage() {
  const { visible: arabicVisible } = useArabicVisibility();
  const { t, i18n } = useTranslation();
  const [fields, setFields] = useState<RoleplayField[]>([]);
  const [field, setField] = useState('accounting');
  const [mode, setMode] = useState<'work' | 'interview'>('interview');
  const [goal, setGoal] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [scenario, setScenario] = useState<{ ar: string; en: string; aiRoleAr: string; userRoleAr: string } | null>(null);
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [input, setInput] = useState('');
  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedback, setFeedback] = useState<RoleplayFeedback | null>(null);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const sendingRef = useRef(false);
  const sendRef = useRef<(text: string, spoken?: boolean) => void>(() => {});
  // The same voice loop as the tutor chat, from the same implementation.
  const voice = useLiveVoice((text) => sendRef.current(text, true));

  useEffect(() => {
    const load = async () => {
      try {
        setFields(await roleplayApi.fields());
      } catch (caught) {
        setError(apiErrorMessage(caught));
      }
    };
    void load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const isRtl = i18n.language === 'ar';

  const start = useCallback(async () => {
    setStarting(true);
    setError('');
    setFeedback(null);
    try {
      const data = await roleplayApi.start({ field, mode, goal: goal.trim() });
      setSessionId(data.sessionId);
      setScenario({
        ar: data.scenario.ar,
        en: data.scenario.en,
        aiRoleAr: data.scenario.aiRoleAr,
        userRoleAr: data.scenario.userRoleAr,
      });
      setMessages([{ id: 'opening', role: 'assistant', text: data.opening }]);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setStarting(false);
    }
  }, [field, mode, goal]);

  const sendText = useCallback(
    async (raw: string, spoken = false) => {
      const text = raw.trim();
      if (!text || !sessionId || sendingRef.current) return;
      voice.hold();
      setInput('');
      setError('');
      setMessages((current) => [...current, { id: `u-${Date.now()}`, role: 'user', text }]);
      setSending(true);
      sendingRef.current = true;
      try {
        const data = await roleplayApi.send(sessionId, text);
        setMessages((current) => [
          ...current,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            translationAr: data.translationAr,
            correctionAr: data.correctionAr,
            correctionEn: data.correctionEn,
          },
        ]);
        setSending(false);
        sendingRef.current = false;
        if (spoken) voice.speakAnswer(data.reply, data.correctionEn);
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
    await sendText(input);
  };

  const requestFeedback = async () => {
    if (!sessionId) return;
    setFeedbackLoading(true);
    setError('');
    try {
      setFeedback(await roleplayApi.feedback(sessionId));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setFeedbackLoading(false);
    }
  };

  const learnerTurns = messages.filter((message) => message.role === 'user').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('roleplay.title')}</h1>
          <p className="text-sm text-slate-500">{t('roleplay.subtitle')}</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setSessionId(null);
            setMessages([]);
            setFeedback(null);
            setScenario(null);
          }}
        >
          <Plus size={16} /> {t('roleplay.newSession')}
        </Button>
      </div>

      {error ? <ErrorBanner message={error} /> : null}

      {!sessionId ? (
        <Card className="space-y-4">
          <div>
            <label className="label" htmlFor="field">
              {t('roleplay.field')}
            </label>
            <select id="field" className="field" value={field} onChange={(event) => setField(event.target.value)}>
              {fields.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {isRtl ? entry.labelAr : entry.labelEn}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">{fields.find((entry) => entry.id === field)?.hint}</p>
          </div>

          <div>
            <p className="label">{t('roleplay.mode')}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['work', 'interview'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  className={`rounded-xl border px-4 py-3 text-start text-sm font-semibold transition ${
                    mode === option ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {option === 'work' ? t('roleplay.modeWork') : t('roleplay.modeInterview')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="goal">
              {t('roleplay.goal')} <span className="font-normal text-slate-400">({t('common.optional')})</span>
            </label>
            <input
              id="goal"
              className="field"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              placeholder={t('roleplay.goalPlaceholder')}
              dir="auto"
            />
          </div>

          <Button size="lg" loading={starting} onClick={start}>
            {t('roleplay.start')}
          </Button>
        </Card>
      ) : (
        <>
          {scenario ? (
            <Card className="bg-brand-50">
              <p className="text-xs font-bold uppercase text-brand-700">{t('roleplay.scenario')}</p>
              <p className="mt-1 text-sm font-semibold text-brand-900" dir="ltr">
                {scenario.en}
              </p>
              {arabicVisible ? (
                <>
                  <p className="mt-1 text-sm text-brand-800" dir="rtl">
                    {scenario.ar}
                  </p>
                  <p className="mt-2 text-xs text-brand-800" dir="rtl">
                    {t('roleplay.yourRole')}: {scenario.userRoleAr} · {t('roleplay.aiRole')}: {scenario.aiRoleAr}
                  </p>
                </>
              ) : null}
            </Card>
          ) : null}

          <Card className="flex min-h-[50vh] flex-col gap-3">
            <div className="flex-1 space-y-3 overflow-y-auto">
              {messages.map((message) => (
                <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 ${
                      message.role === 'user' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    <p dir="ltr" className={message.role === 'user' ? '' : 'font-semibold'}>
                      {message.text}
                    </p>
                    {arabicVisible && message.translationAr ? (
                      <p dir="rtl" className="mt-1 border-t border-slate-200 pt-1 text-xs text-slate-600">
                        {message.translationAr}
                      </p>
                    ) : null}
                    {message.correctionEn ? (
                      <p dir="ltr" className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-800">
                        {message.correctionEn}
                      </p>
                    ) : null}
                    {arabicVisible && message.correctionAr ? (
                      <p dir="rtl" className="mt-1 text-xs text-amber-700">
                        {message.correctionAr}
                      </p>
                    ) : null}
                    {message.role === 'assistant' ? (
                      <button
                        type="button"
                        onClick={() => speak(message.text)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-700"
                      >
                        <Volume2 size={13} /> {t('common.speak')}
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
              <VoiceInterimBubble voice={voice} />
              {sending ? <p className="text-xs font-semibold text-slate-400">{t('roleplay.thinking')}</p> : null}
              <div ref={bottomRef} />
            </div>

            <VoiceStatus voice={voice} />

            <form onSubmit={send} className="flex items-center gap-2 border-t border-slate-200 pt-3">
              <VoiceButtons voice={voice} />
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t('roleplay.placeholder')}
                className="field flex-1"
                dir="auto"
              />
              <Button type="submit" loading={sending} disabled={input.trim().length === 0}>
                <Send size={16} />
              </Button>
            </form>

            <div className="flex items-center justify-between gap-2">
              <Button variant="secondary" loading={feedbackLoading} disabled={learnerTurns < 2} onClick={requestFeedback}>
                <ClipboardCheck size={16} /> {t('roleplay.getFeedback')}
              </Button>
              <span className="text-xs text-slate-400">
                {learnerTurns >= 2 ? t('roleplay.feedbackReady') : t('roleplay.minTurns')}
              </span>
            </div>
          </Card>
        </>
      )}

      <Modal open={Boolean(feedback)} title={t('roleplay.feedbackTitle')} onClose={() => setFeedback(null)}>
        {feedback ? (
          <div className="space-y-3 text-sm leading-7">
            <div className="rounded-xl bg-brand-50 p-3">
              <p className="text-xs font-bold text-brand-700">{t('roleplay.overall')}</p>
              <p className="font-semibold text-brand-900">{feedback.score_label}</p>
              <p className="mt-1 text-slate-700">{feedback.overall_ar}</p>
            </div>
            {feedback.strengths_ar.length > 0 ? (
              <div>
                <p className="font-bold text-green-700">{t('roleplay.strengths')}</p>
                <ul className="list-inside list-disc text-slate-700">
                  {feedback.strengths_ar.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {feedback.improvements_ar.length > 0 ? (
              <div>
                <p className="font-bold text-amber-700">{t('roleplay.improvements')}</p>
                <ul className="list-inside list-disc text-slate-700">
                  {feedback.improvements_ar.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {feedback.corrections.length > 0 ? (
              <div>
                <p className="font-bold text-slate-700">{t('roleplay.corrections')}</p>
                <ul className="space-y-2">
                  {feedback.corrections.map((item) => (
                    <li key={`${item.original}-${item.corrected}`} className="rounded-lg bg-slate-50 p-2">
                      <p dir="ltr" className="text-xs text-red-600 line-through">
                        {item.original}
                      </p>
                      <p dir="ltr" className="text-xs font-bold text-green-700">
                        {item.corrected}
                      </p>
                      <p className="text-xs text-slate-500">{item.note_ar}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {feedback.next_steps_ar.length > 0 ? (
              <div>
                <p className="font-bold text-slate-700">{t('roleplay.nextSteps')}</p>
                <ul className="list-inside list-disc text-slate-700">
                  {feedback.next_steps_ar.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
