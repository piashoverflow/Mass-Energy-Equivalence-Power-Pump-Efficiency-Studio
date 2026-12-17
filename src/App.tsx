import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Language, ModuleId, TRANSLATIONS } from './i18n/translations';
import { Module1MassEnergy } from './components/Module1MassEnergy';
import { Module2PowerLab } from './components/Module2PowerLab';
import { Module3PumpEfficiency } from './components/Module3PumpEfficiency';

export default function App() {
  const [lang, setLang] = useState<Language>('bn');
  const [activeModule, setActiveModule] = useState<ModuleId>('mass-energy');
  const [resetSignal, setResetSignal] = useState<number>(0);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const handleReset = () => {
    setResetSignal((n) => n + 1);
  };

  const tabs: { id: ModuleId; shortLabel: string; fullLabel: string }[] = [
    {
      id: 'mass-energy',
      shortLabel: t.tabs.massEnergyShort,
      fullLabel: t.tabs.massEnergyFull,
    },
    {
      id: 'power',
      shortLabel: t.tabs.powerShort,
      fullLabel: t.tabs.powerFull,
    },
    {
      id: 'efficiency',
      shortLabel: t.tabs.efficiencyShort,
      fullLabel: t.tabs.efficiencyFull,
    },
  ];

  return (
    <div className="min-h-screen bg-sky-50 text-slate-950 flex flex-col">
      {/* Top Navigation & Branding Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-sky-200 shadow-xs">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
          {/* Left: Dynamic Studio Title */}
          <h1 className="text-[15px] sm:text-base font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
            {t.appTitle}
          </h1>

          {/* Center: 3 Interactive Lab Mode Tabs (Pill Navigation) */}
          <nav
            aria-label="Physics Lab Modules"
            className="order-3 xl:order-2 w-full xl:w-auto flex items-center gap-1 p-1 bg-sky-50 border border-sky-200 rounded-full overflow-x-auto"
          >
            {tabs.map((tab) => {
              const isActive = activeModule === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.fullLabel}
                  onClick={() => setActiveModule(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/80'
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </nav>

          {/* Right: Language Switcher, Reset Button & Bold Red Institution Badge */}
          <div className="order-2 xl:order-3 flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Language Switcher"
              className="inline-flex items-center p-0.5 bg-sky-50 border border-sky-200 rounded-full"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                English
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-sky-200 bg-white hover:bg-sky-50 text-slate-900 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={t.reset}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.reset}</span>
            </button>

            <span className="bg-rose-50 border border-rose-300 text-rose-600 font-extrabold px-3 py-1 rounded-full text-sm whitespace-nowrap shrink-0">
              উদ্ভাস
            </span>
          </div>
        </div>
      </header>

      {/* Active Module Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4">
        {activeModule === 'mass-energy' && (
          <Module1MassEnergy t={t} resetSignal={resetSignal} />
        )}
        {activeModule === 'power' && (
          <Module2PowerLab t={t} resetSignal={resetSignal} />
        )}
        {activeModule === 'efficiency' && (
          <Module3PumpEfficiency t={t} resetSignal={resetSignal} />
        )}
      </main>
    </div>
  );
}
