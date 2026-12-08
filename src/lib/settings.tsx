import { getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang, L10n } from '../content/types';
import { load, save } from './storage';

interface Settings {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Target gup of the next attestation (0 = 1st dan). */
  gup: number;
  setGup: (g: number) => void;
  voice: boolean;
  setVoice: (v: boolean) => void;
  t: (s: L10n) => string;
}
const Ctx = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const deviceLang: Lang = getLocales()[0]?.languageCode === 'en' ? 'en' : 'uk';
  const [lang, setLangS] = useState<Lang>(deviceLang);
  const [gup, setGupS] = useState(9);
  const [voice, setVoiceS] = useState(false);
  useEffect(() => {
    load('settings', { lang: deviceLang, gup: 9, voice: false }).then((s) => {
      setLangS(s.lang);
      setGupS(s.gup);
      setVoiceS(s.voice);
    });
  }, [deviceLang]);
  const value = useMemo<Settings>(() => {
    const persist = (p: Partial<{ lang: Lang; gup: number; voice: boolean }>) =>
      save('settings', { lang, gup, voice, ...p });
    return {
      lang, gup, voice,
      setLang: (l) => { setLangS(l); persist({ lang: l }); },
      setGup: (g) => { setGupS(g); persist({ gup: g }); },
      setVoice: (v) => { setVoiceS(v); persist({ voice: v }); },
      t: (s) => s[lang],
    };
  }, [lang, gup, voice]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): Settings {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSettings outside SettingsProvider');
  return v;
}
