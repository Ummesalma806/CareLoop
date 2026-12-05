import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const KEY = 'careloop-theme';

// Light is the default. The choice is remembered in this browser.
const saved = () => {
  try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
};
const apply = (theme) => document.documentElement.classList.toggle('dark', theme === 'dark');
apply(saved()); // runs when this file loads, before the first screen is drawn

// A small round button fixed in the bottom-right corner of every page
export default function ThemeToggle() {
  const [theme, setTheme] = useState(saved);

  useEffect(() => {
    apply(theme);
    try { localStorage.setItem(KEY, theme); } catch { /* ignore */ }
  }, [theme]);

  const dark = theme === 'dark';
  return (
    <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}
      className="fixed bottom-4 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-card transition hover:scale-105 hover:text-brand active:scale-95 sm:bottom-6 sm:right-6">
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}
