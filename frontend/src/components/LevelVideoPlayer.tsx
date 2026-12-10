import { useEffect, useRef } from 'react';

/* The YouTube IFrame API is loaded once per page and reused by every player. */
declare global {
  interface Window {
    YT?: { Player: new (element: HTMLElement, options: Record<string, unknown>) => YouTubePlayer };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YouTubePlayer {
  getCurrentTime: () => number;
  pauseVideo: () => void;
  destroy: () => void;
}

let apiPromise: Promise<void> | null = null;

function loadIframeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<void>((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  });
  return apiPromise;
}

interface Props {
  videoId: string;
  startSeconds: number;
  endSeconds: number;
  title: string;
}

/**
 * Plays one slice of the course video. The end of the slice is enforced here,
 * not just requested from YouTube: while the video plays we read the current
 * time once a second and pause the moment it reaches the end of the slice, so a
 * level can never run on into the next one.
 */
export function LevelVideoPlayer({ videoId, startSeconds, endSeconds, title }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const stopTimer = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };

    void loadIframeApi().then(() => {
      if (cancelled || !hostRef.current || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player(hostRef.current, {
        videoId,
        playerVars: { start: startSeconds, end: endSeconds, rel: 0 },
        events: {
          onStateChange: (event: { data: number }) => {
            const player = playerRef.current;
            if (!player) return;
            if (event.data === 1) {
              stopTimer();
              timer = window.setInterval(() => {
                if (player.getCurrentTime() >= endSeconds) {
                  player.pauseVideo();
                  stopTimer();
                }
              }, 1000);
              return;
            }
            if (event.data !== 3) stopTimer();
          },
        },
      });
    });

    return () => {
      cancelled = true;
      stopTimer();
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [videoId, startSeconds, endSeconds]);

  return (
    <div className="overflow-hidden rounded-xl bg-slate-900">
      <div ref={hostRef} title={title} className="aspect-video w-full" />
    </div>
  );
}
