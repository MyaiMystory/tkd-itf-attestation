import { getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang, L10n } from '../content/types';
import { load, save } from './storage';
import type { ThemeMode } from './theme';

interface Stored { lang: Lang; gup: number; voice: boolean; /** read each flashcard aloud when it appears */ cardVoice: boolean; theme: ThemeMode; /** grading date, YYYY-MM-DD */ examDate: string | null }
interface Settings extends Stored {
  setLang: (l: Lang) => void;
  /** Target gup of the next attestation (0 = 1st dan). */
  setGup: (g: number) => void;
  setVoice: (v: boolean) => void;
  setCardVoice: (v: boolean) => void;
  setTheme: (m: ThemeMode) => void;
  setExamDate: (d: string | null) => void;
  t: (s: L10n) => string;
}
const Ctx = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const deviceLang: Lang = getLocales()[0]?.languageCode === 'en' ? 'en' : 'uk';
  const [st, setSt] = useState<Stored>({ lang: deviceLang, gup: 9, voice: false, cardVoice: true, theme: 'system', examDate: null });
  useEffect(() => {
    load<Partial<Stored>>('settings', {}).then((s) => setSt((cur) => ({ ...cur, ...s, gup: s.gup === 10 ? 9 : s.gup ?? cur.gup })));
  }, []);
  const value = useMemo<Settings>(() => {
    const set = (p: Partial<Stored>) => setSt((cur) => { const n = { ...cur, ...p }; save('settings', n); return n; });
    return {
      ...st,
      setLang: (lang) => set({ lang }),
      setGup: (gup) => set({ gup }),
      setVoice: (voice) => set({ voice }),
      setCardVoice: (cardVoice) => set({ cardVoice }),
      setTheme: (theme) => set({ theme }),
      setExamDate: (examDate) => set({ examDate }),
      t: (s) => s[st.lang],
    };
  }, [st]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): Settings {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSettings outside SettingsProvider');
  return v;
}
