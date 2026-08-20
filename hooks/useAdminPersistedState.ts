'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Persists a state value in sessionStorage across page navigations.
 * Merges object states with default values to prevent missing fields.
 */
export function usePersistedState<T>(
  key: string,
  initialValue: T
): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const item = window.sessionStorage.getItem(key);
      if (item !== null) {
        const parsed = JSON.parse(item);
        if (
          typeof initialValue === 'object' &&
          initialValue !== null &&
          !Array.isArray(initialValue)
        ) {
          return { ...initialValue, ...parsed };
        }
        return parsed as T;
      }
    } catch (e) {
      console.warn(`[usePersistedState] Error reading key "${key}":`, e);
    }
    return initialValue;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.warn(`[usePersistedState] Error saving key "${key}":`, e);
    }
  }, [key, state]);

  const reset = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(key);
      } catch (e) {
        console.warn(`[usePersistedState] Error resetting key "${key}":`, e);
      }
    }
    setState(initialValue);
  }, [key, initialValue]);

  return [state, setState, reset];
}

/**
 * Runs an effect only after subsequent dependency changes, skipping the initial mount.
 * Useful to prevent resetting page=1 when restored filters load on mount.
 */
export function useSkipFirstEffect(
  effect: React.EffectCallback,
  deps: React.DependencyList
) {
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    return effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
