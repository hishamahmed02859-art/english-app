import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';

type ArabicVisibilityValue = {
  visible: boolean;
  toggle: () => void;
  setVisible: (value: boolean) => void;
};

const ArabicVisibilityContext = createContext<ArabicVisibilityValue>({
  visible: true,
  toggle: () => undefined,
  setVisible: () => undefined,
});

const ARABIC_BY_DEFAULT_LEVELS = ['A0', 'A1', 'A2'];

export function arabicDefaultForLevel(level?: string | null): boolean {
  const code = (level ?? 'A1').toUpperCase();
  return ARABIC_BY_DEFAULT_LEVELS.includes(code);
}

export function ArabicVisibilityProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const storageKey = user ? `arabic-visible:${user.id}` : null;

  const readInitial = useCallback(() => {
    if (storageKey) {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === '1') return true;
      if (stored === '0') return false;
    }
    return arabicDefaultForLevel(user?.currentLevel);
  }, [storageKey, user?.currentLevel]);

  const [visible, setVisibleState] = useState<boolean>(readInitial);

  useEffect(() => {
    setVisibleState(readInitial());
  }, [readInitial]);

  const setVisible = useCallback(
    (value: boolean) => {
      setVisibleState(value);
      if (storageKey) window.localStorage.setItem(storageKey, value ? '1' : '0');
    },
    [storageKey],
  );

  const toggle = useCallback(() => {
    setVisibleState((current) => {
      const next = !current;
      if (storageKey) window.localStorage.setItem(storageKey, next ? '1' : '0');
      return next;
    });
  }, [storageKey]);

  const value = useMemo(() => ({ visible, toggle, setVisible }), [visible, toggle, setVisible]);

  return <ArabicVisibilityContext.Provider value={value}>{children}</ArabicVisibilityContext.Provider>;
}

export function useArabicVisibility() {
  return useContext(ArabicVisibilityContext);
}
