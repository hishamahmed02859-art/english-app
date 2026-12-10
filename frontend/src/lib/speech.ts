interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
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
  recognition.onerror = onEnd;
  recognition.start();
  return recognition;
}
