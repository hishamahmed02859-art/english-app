import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getSpeechRate,
  primeSpeech,
  recognitionSupport,
  speak,
  speechSupport,
  startListening,
  stopSpeaking,
} from './speech';
import { withMicNotice } from './micNotice';

export interface LiveVoice {
  /** Voice mode is on: the microphone opens, and reopens after each answer. */
  active: boolean;
  listening: boolean;
  /** The words heard so far, shown while he is still talking. */
  interim: string;
  speaking: boolean;
  /** What the device cannot do, said plainly instead of failing quietly. */
  notice: string;
  /** True when this device can speak text out loud at all. */
  canSpeak: boolean;
  toggle: () => void;
  stop: () => void;
  /** Shut the microphone while a turn is in flight. Call before sending. */
  hold: () => void;
  /** Read the answer, then the correction, then open the microphone again. */
  speakAnswer: (answer: string, correction?: string | null) => void;
  /** Open the microphone again without speaking, for a turn that was typed. */
  resume: () => void;
}

/**
 * One implementation of the call-like voice loop, shared by every chat screen:
 * the device listens, the sentence sends itself when he pauses, the answer and
 * the correction are read out, and the microphone reopens for the next turn.
 * Only the words the recogniser heard ever reach the server, exactly as if typed.
 *
 * A screen that wants the words in its text box instead of sent passes a callback
 * that fills the box and then calls stop(); nothing is sent on its behalf.
 */
export function useLiveVoice(onUtterance: (text: string) => void): LiveVoice {
  const { t } = useTranslation();
  const [active, setActive] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState('');
  const activeRef = useRef(false);
  const busyRef = useRef(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const onUtteranceRef = useRef(onUtterance);
  onUtteranceRef.current = onUtterance;
  const listenRef = useRef<() => void>(() => {});

  const stop = useCallback(() => {
    activeRef.current = false;
    busyRef.current = false;
    setActive(false);
    setListening(false);
    setSpeaking(false);
    setInterim('');
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    stopSpeaking();
  }, []);

  const listen = useCallback(() => {
    if (!activeRef.current || busyRef.current) return;
    const support = recognitionSupport();
    if (!support.supported) {
      activeRef.current = false;
      setActive(false);
      setNotice(support.reason === 'insecure' ? t('voice.insecure') : t('voice.unsupported'));
      return;
    }
    // The assistant must not hear itself answer.
    stopSpeaking();
    setSpeaking(false);
    let delivered = false;
    const recognition = startListening(
      (text) => {
        delivered = true;
        setListening(false);
        onUtteranceRef.current(text);
      },
      () => {
        setListening(false);
        // The microphone closing by itself is a pause, not the end of the call.
        if (delivered || !activeRef.current || busyRef.current) return;
        window.setTimeout(() => {
          if (activeRef.current && !busyRef.current) listenRef.current();
        }, 350);
      },
      (code) => {
        setListening(false);
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setNotice(t('voice.blocked'));
          activeRef.current = false;
          setActive(false);
          return;
        }
        if (code === 'network') setNotice(t('voice.network'));
      },
      { lang: 'en-US', interim: setInterim, continuous: false, silent: true },
    );
    if (recognition) {
      recognitionRef.current = recognition;
      setListening(true);
    }
  }, [t]);

  listenRef.current = listen;

  const hold = useCallback(() => {
    busyRef.current = true;
    setInterim('');
    setListening(false);
  }, []);

  const resume = useCallback(() => {
    busyRef.current = false;
    if (activeRef.current) listenRef.current();
  }, []);

  const speakAnswer = useCallback(
    (answer: string, correction?: string | null) => {
      if (!activeRef.current) return;
      setSpeaking(true);
      const finish = () => {
        setSpeaking(false);
        resume();
      };
      speak(answer, 'en-US', getSpeechRate(), () => {
        // The correction is the part he is meant to hear again, so it follows the answer.
        if (correction) speak(correction, 'en-US', getSpeechRate(), finish);
        else finish();
      });
    },
    [resume],
  );

  const toggle = useCallback(() => {
    if (activeRef.current) {
      stop();
      return;
    }
    // The first microphone use in this browser gets one honest line before it opens.
    // The button on that line is itself a tap, so iOS still allows the speech that follows.
    withMicNotice(() => {
      setNotice('');
      // Must happen inside the tap: iOS only lets later speech through after this.
      primeSpeech();
      const support = recognitionSupport();
      if (!support.supported) {
        setNotice(support.reason === 'insecure' ? t('voice.insecure') : t('voice.unsupported'));
        return;
      }
      activeRef.current = true;
      setActive(true);
      listenRef.current();
    });
  }, [stop, t]);

  // Leaving the screen must not leave the microphone or a voice running.
  useEffect(() => {
    return () => {
      activeRef.current = false;
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  return {
    active,
    listening,
    interim,
    speaking,
    notice,
    canSpeak: speechSupport().synthesis,
    toggle,
    stop,
    hold,
    speakAnswer,
    resume,
  };
}
