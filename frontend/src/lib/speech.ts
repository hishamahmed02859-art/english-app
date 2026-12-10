interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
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
  if (onEnd) {
    utterance.onend = () => onEnd();
    utterance.onerror = () => onEnd();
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

export function startListening(
  onResult: (text: string) => void,
  onEnd: () => void,
  onError?: (code: string) => void,
): SpeechRecognitionLike | null {
  const globalWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Recognition = globalWindow.SpeechRecognition ?? globalWindow.webkitSpeechRecognition;
  if (!Recognition) {
    alert('متصفحك لا يدعم التعرف على الصوت. استخدم Chrome.');
    return null;
  }
  const recognition = new Recognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => onResult(event.results[0][0].transcript);
  recognition.onend = onEnd;
  // A recogniser error used to end the recording silently, which read as "nothing
  // happened". It now reaches the caller so the screen can say what went wrong.
  recognition.onerror = (event) => {
    onError?.(event?.error ?? 'unknown');
    onEnd();
  };
  recognition.start();
  return recognition;
}
