
import { ReactNode, useSyncExternalStore } from 'react';

const lightColors = {
  background: '#F7F7FC',
  card: '#FFFFFF',
  text: '#202139',
  muted: '#85869B',
  border: '#EEEEF5',
};

const darkColors = {
  background: '#171526',
  card: '#29263D',
  text: '#FFFFFF',
  muted: '#B9B2CC',
  border: '#403B55',
};

// Shared global theme state
let darkMode = false;

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return darkMode;
}

function toggleDarkMode() {
  darkMode = !darkMode;
  listeners.forEach((listener) => listener());
}

// Kept for compatibility with the existing root layout
export function AppThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}

// Every screen reads from the same global theme
export function useAppTheme() {
  const isDark = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot
  );

  return {
    darkMode: isDark,
    colors: isDark ? darkColors : lightColors,
    toggleDarkMode,
  };
}
