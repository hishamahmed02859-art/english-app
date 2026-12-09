import { YoutubeTranscript } from 'youtube-transcript';

export interface TranscriptSegment {
  start: number;
  duration: number;
  text: string;
}

const FETCH_TIMEOUT_MS = 20_000;

function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_resolve, reject) => {
      setTimeout(() => reject(new Error(`${label} timed out after ${FETCH_TIMEOUT_MS}ms`)), FETCH_TIMEOUT_MS);
    }),
  ]);
}

async function fetchForLanguage(videoId: string, lang: string): Promise<TranscriptSegment[]> {
  const transcript = await withTimeout(
    YoutubeTranscript.fetchTranscript(videoId, { lang }),
    `${lang} transcript fetch`,
  );
  return transcript.map((item) => ({
    start: Math.round(item.offset / 1000),
    duration: Math.round(item.duration / 1000),
    text: item.text.replace(/\s+/g, ' ').trim(),
  }));
}

/**
 * Tries English first, then Arabic. Returns null when YouTube refuses the
 * transcript (it does that a lot) so the seed can fall back to the built-in
 * curriculum instead of crashing.
 */
export async function fetchTranscript(videoId: string): Promise<TranscriptSegment[] | null> {
  for (const lang of ['en', 'ar']) {
    try {
      const segments = await fetchForLanguage(videoId, lang);
      if (segments.length > 0) {
        console.log(`[youtube] fetched ${segments.length} ${lang} transcript segments for ${videoId}`);
        return segments;
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`[youtube] ${lang} transcript unavailable for ${videoId}: ${reason}`);
    }
  }
  return null;
}

export interface TranscriptChunk {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
}

/** Splits a transcript into ~10 minute chunks. */
export function chunkTranscript(
  segments: TranscriptSegment[],
  chunkSeconds = 600,
): TranscriptChunk[] {
  if (segments.length === 0) return [];
  const last = segments[segments.length - 1];
  const totalSeconds = last.start + last.duration;
  const chunks: TranscriptChunk[] = [];

  for (let start = 0, index = 0; start < totalSeconds; start += chunkSeconds, index += 1) {
    const end = Math.min(start + chunkSeconds, totalSeconds);
    const text = segments
      .filter((segment) => segment.start >= start && segment.start < end)
      .map((segment) => segment.text)
      .join(' ')
      .trim();
    if (text.length > 0) {
      chunks.push({ index, startSec: start, endSec: end, text });
    }
  }

  return chunks;
}
