interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
}

interface RecognitionResultList {
  length: number;
  [index: number]: RecognitionResult;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { resultIndex: number; results: RecognitionResultList }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

export interface ListeningOptions {
  /** Language the learner speaks. English by default: that is what they practise. */
  lang?: string;
  /** Called with the words so far, before the learner finishes, so they can see it listening. */
  interim?: (text: string) => void;
  /** Keep the microphone open after a pause instead of ending the turn. */
  continuous?: boolean;
  /** Return null quietly instead of alerting, so the screen can say what is wrong. */
  silent?: boolean;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

/** Speeds the learner can pick from, slowest first. */
export const SPEECH_RATES = [0.5, 0.65, 0.8, 1] as const;

const RATE_KEY = 'speech-rate';
const DEFAULT_RATE = 0.65;

export function getSpeechRate(): number {
  const stored = Number(localStorage.getItem(RATE_KEY));
  return SPEECH_RATES.includes(stored as (typeof SPEECH_RATES)[number]) ? stored : DEFAULT_RATE;
}

export function setSpeechRate(rate: number): void {
  localStorage.setItem(RATE_KEY, String(rate));
  window.dispatchEvent(new CustomEvent('speech-rate-changed', { detail: rate }));
}

export function speak(text: string, lang = 'en-US', rate = getSpeechRate(), onEnd?: () => void): void {
  if (!('speechSynthesis' in window) || !text.trim()) {
    onEnd?.();
    return;
  }
  // A one-off read replaces whatever block was playing, so its pause state goes too.
  if (sequence) {
    sequence = null;
    emitState();
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  const voice = voiceFor(lang);
  if (voice) utterance.voice = voice;
  if (onEnd) {
    // Some devices never fire onend: a silenced tab, a missing voice, a cancelled
    // utterance. Without a fallback the conversation would wait forever, so the
    // callback is also armed on a timer that matches a slow reading of the text.
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(watchdog);
      onEnd();
    };
    const words = text.trim().split(/\s+/).length;
    const watchdog = window.setTimeout(finish, Math.round((words * 420) / Math.max(rate, 0.4)) + 3000);
    utterance.onend = finish;
    utterance.onerror = finish;
  }
  window.speechSynthesis.speak(utterance);
}


export type SpeechStatus = 'idle' | 'playing' | 'paused';

interface Sequence {
  key: string;
  sentences: string[];
  index: number;
  status: SpeechStatus;
  lang: string;
  rate: number;
  onEnd?: () => void;
}

let sequence: Sequence | null = null;

export function speechState(): { key: string; status: SpeechStatus } {
  return sequence ? { key: sequence.key, status: sequence.status } : { key: '', status: 'idle' };
}

function emitState(): void {
  const state = speechState();
  window.dispatchEvent(new CustomEvent('speech-state-changed', { detail: state }));
}

/** Breaks a block into sentences, so a pause can resume at the sentence it stopped on. */
function splitSentences(text: string): string[] {
  const flat = text.replace(/\s+/g, ' ').trim();
  const parts = flat.split(/(?<=[.!?\u061F])\s+/).filter(Boolean);
  const chunks: string[] = [];
  for (const part of parts) {
    if (part.length <= 160) {
      chunks.push(part);
      continue;
    }
    let current = '';
    for (const piece of part.split(/(?<=[,،;:])\s+/)) {
      if (current && `${current} ${piece}`.length > 160) {
        chunks.push(current);
        current = piece;
      } else {
        current = current ? `${current} ${piece}` : piece;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks.length > 0 ? chunks : [flat];
}

function speakSentence(index: number): void {
  if (!sequence) return;
  if (index >= sequence.sentences.length) {
    const done = sequence.onEnd;
    sequence = null;
    emitState();
    done?.();
    return;
  }
  sequence.index = index;
  sequence.status = 'playing';
  emitState();
  const utterance = new SpeechSynthesisUtterance(sequence.sentences[index]);
  utterance.lang = sequence.lang;
  utterance.rate = sequence.rate;
  const voice = voiceFor(sequence.lang);
  if (voice) utterance.voice = voice;
  const key = sequence.key;
  utterance.onend = () => {
    if (!sequence || sequence.key !== key || sequence.status !== 'playing') return;
    speakSentence(index + 1);
  };
  utterance.onerror = () => {
    // a cancelled utterance fires here; the stored state already says what happened
  };
  window.speechSynthesis.speak(utterance);
}

/**
 * Play, pause or resume one block of text. Pausing keeps the sentence it reached,
 * so resuming carries on from there instead of starting the block again.
 */
export function toggleSpeak(key: string, text: string, lang = 'en-US', rate = getSpeechRate(), onEnd?: () => void): void {
  if (!('speechSynthesis' in window) || !text.trim()) {
    onEnd?.();
    return;
  }
  if (sequence && sequence.key === key) {
    if (sequence.status === 'playing') {
      window.speechSynthesis.cancel();
      sequence.status = 'paused';
      emitState();
      return;
    }
    const resumeAt = sequence.index;
    sequence.status = 'playing';
    if (onEnd) sequence.onEnd = onEnd;
    // Chrome drops an utterance queued in the same tick as a cancel.
    window.setTimeout(() => speakSentence(resumeAt), 60);
    return;
  }
  window.speechSynthesis.cancel();
  sequence = {
    key,
    sentences: splitSentences(text),
    index: 0,
    status: 'playing',
    lang,
    rate,
    onEnd,
  };
  window.setTimeout(() => speakSentence(0), 60);
}

/** Stops and forgets the position, so the next play starts at the beginning. */
export function resetSpeech(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  sequence = null;
  emitState();
}

export function stopSpeaking(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

/**
 * Pulls the English part out of a lesson line so a vocabulary row like
 * "apple — تفاحة" reads only the English word.
 */
export function englishPart(line: string): string {
  const trimmed = line.trim();
  const separator = trimmed.indexOf('—');
  const head = separator > 0 ? trimmed.slice(0, separator) : trimmed;
  const english = head.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
  return /[A-Za-z]/.test(english) ? english : '';
}

/** Whether this browser can listen at all, and why not when it cannot. */
export function recognitionSupport(): { supported: boolean; reason: 'unsupported' | 'insecure' | '' } {
  const globalWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Recognition = globalWindow.SpeechRecognition ?? globalWindow.webkitSpeechRecognition;
  if (!Recognition) return { supported: false, reason: 'unsupported' };
  // Recognition is served over the network, and browsers refuse it on plain http.
  if (!window.isSecureContext) return { supported: false, reason: 'insecure' };
  return { supported: true, reason: '' };
}

export function startListening(
  onResult: (text: string) => void,
  onEnd: () => void,
  onError?: (code: string) => void,
  options: ListeningOptions = {},
): SpeechRecognitionLike | null {
  const { lang = 'en-US', interim, continuous = false, silent = false } = options;
  const globalWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Recognition = globalWindow.SpeechRecognition ?? globalWindow.webkitSpeechRecognition;
  if (!Recognition) {
    if (!silent) alert('متصفحك لا يدعم التعرف على الصوت. استخدم Chrome.');
    return null;
  }
  const recognition = new Recognition();
  recognition.lang = lang;
  recognition.continuous = continuous;
  recognition.interimResults = Boolean(interim) || continuous;
  recognition.maxAlternatives = 1;

  // Words land in pieces: interim ones change as the recogniser revises them, final
  // ones are settled. The final text is only handed over once, on end.
  let settled = '';
  recognition.onresult = (event) => {
    let pending = '';
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const transcript = result?.[0]?.transcript ?? '';
      if (result.isFinal) settled = `${settled} ${transcript}`.trim();
      else pending = `${pending} ${transcript}`.trim();
    }
    if (interim) {
      interim(pending || settled);
    } else if (settled) {
      const text = settled;
      settled = '';
      onResult(text);
    }
  };
  recognition.onend = () => {
    if (settled) {
      const text = settled;
      settled = '';
      onResult(text);
    }
    onEnd();
  };
  // A recogniser error used to end the recording silently, which read as "nothing
  // happened". It now reaches the caller so the screen can say what went wrong.
  recognition.onerror = (event) => {
    onError?.(event?.error ?? 'unknown');
    onEnd();
  };
  recognition.start();
  return recognition;
}

let speechPrimed = false;

/**
 * iPhone will not speak from a callback that runs later, such as after the answer
 * comes back, unless it has already spoken something during a real tap. The mic
 * tap primes it with a silent utterance so the reply is allowed through.
 */
export function primeSpeech(): void {
  if (speechPrimed || !('speechSynthesis' in window)) return;
  try {
    const warm = new SpeechSynthesisUtterance(' ');
    warm.volume = 0;
    warm.rate = 2;
    window.speechSynthesis.speak(warm);
    speechPrimed = true;
  } catch {
    // Nothing to do: the reply still appears in writing.
  }
}

let voicesCache: SpeechSynthesisVoice[] = [];

function loadVoices(): void {
  if (!('speechSynthesis' in window)) return;
  voicesCache = window.speechSynthesis.getVoices();
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

/** The device voice for a language, falling back to the same language family. */
export function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  if (!('speechSynthesis' in window)) return undefined;
  if (voicesCache.length === 0) loadVoices();
  const wanted = lang.toLowerCase();
  const exact = voicesCache.find((voice) => voice.lang.toLowerCase() === wanted);
  if (exact) return exact;
  const family = wanted.split('-')[0];
  return voicesCache.find((voice) => voice.lang.toLowerCase().startsWith(family));
}

/**
 * What this device can actually do out loud. Arabic speech is common on phones and
 * missing on some desktops, so the screen says which half is available instead of
 * pretending the reply will be spoken.
 */
export function speechSupport(): { synthesis: boolean; arabic: boolean; english: boolean } {
  if (!('speechSynthesis' in window)) return { synthesis: false, arabic: false, english: false };
  return {
    synthesis: true,
    arabic: Boolean(voiceFor('ar-EG') ?? voiceFor('ar-SA') ?? voiceFor('ar')),
    english: Boolean(voiceFor('en-US') ?? voiceFor('en-GB') ?? voiceFor('en')),
  };
}
