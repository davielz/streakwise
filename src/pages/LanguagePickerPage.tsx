import React, { useEffect, useState } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { detectDeviceLang, t, type Lang } from '../i18n';
import { useHabitStore } from '../store/useHabitStore';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

const LANGUAGE_OPTIONS: ReadonlyArray<{ value: Lang; label: string }> = [
  { value: 'id', label: 'Bahasa Indonesia' },
  { value: 'en', label: 'English' },
];

const LANGUAGE_PICKER_BACK_PRIORITY = 100;

const LanguagePickerPage: React.FC = () => {
  const setLanguage = useHabitStore((s) => s.setLanguage);
  const [selected, setSelected] = useState<Lang>(() => detectDeviceLang());
  const [touched, setTouched] = useState(false);
  const [greetingLang, setGreetingLang] = useState<Lang>(() => detectDeviceLang());
  const [greetingOut, setGreetingOut] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const dict = t(selected);

  useEffect(() => {
    const onBackButton = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(LANGUAGE_PICKER_BACK_PRIORITY, () => {
        if (Capacitor.isNativePlatform()) {
          void App.exitApp();
        }
      });
    };
    document.addEventListener('ionBackButton', onBackButton);
    return () => {
      document.removeEventListener('ionBackButton', onBackButton);
    };
  }, []);

  useEffect(() => {
    if (touched) return;
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let timeoutId: number | undefined;
    const intervalId = window.setInterval(() => {
      setGreetingOut(true);
      timeoutId = window.setTimeout(() => {
        setGreetingLang((prev) => (prev === 'id' ? 'en' : 'id'));
        setGreetingOut(false);
      }, 250);
    }, 2000);

    return () => {
      window.clearInterval(intervalId);
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [touched]);

  const handleSelect = (lang: Lang) => {
    if (saving) return;
    setTouched(true);
    setGreetingOut(false);
    setGreetingLang(lang);
    setSelected(lang);
    setErrorMessage(null);
  };

  const handleContinue = async () => {
    if (saving) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      await setLanguage(selected);
    } catch {
      setErrorMessage(t(selected).languagePicker.saveError);
      setSaving(false);
    }
  };

  const greetingText = t(touched ? selected : greetingLang).languagePicker.greeting;

  return (
    <div className="sw-lang-picker" lang={selected}>
      <main className="sw-lang-picker-main">
        <svg
          className="sw-lang-picker-art"
          viewBox="0 0 360 190"
          aria-hidden="true"
        >
          <circle className="sw-lang-sun" cx="270" cy="52" r="24" />
          <path
            className="sw-lang-rise"
            d="M0 190 90 80l45 45 65-85 160 150Z"
            fill="#F97316"
          />
          <path
            className="sw-lang-rise"
            d="M200 40 178 69l14-5 9 11 10-13 16 8Z"
            fill="#F8F1EC"
          />
          <path
            className="sw-lang-rise-back"
            d="M0 190 60 135l50 30 50-40 80 65Z"
            fill="#9A3F22"
          />
        </svg>

        <div
          className={`sw-lang-greeting${greetingOut ? ' is-out' : ''}`}
          aria-hidden="true"
        >
          {greetingText}
        </div>
        <p className="sw-lang-subtitle">{dict.languagePicker.subtitle}</p>

        <div
          className="sw-lang-options"
          role="radiogroup"
          aria-label={dict.languagePicker.ariaGroup}
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const checked = selected === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={checked}
                className="sw-lang-option"
                disabled={saving}
                onClick={() => handleSelect(opt.value)}
              >
                <span>{opt.label}</span>
                <span className="sw-lang-check" aria-hidden="true">
                  ✓
                </span>
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <p className="sw-lang-error" role="alert">
            {errorMessage}
          </p>
        )}

        <button
          type="button"
          className="sw-lang-cta"
          disabled={saving}
          onClick={() => void handleContinue()}
        >
          {dict.common.continue}
        </button>
      </main>
    </div>
  );
};

export default LanguagePickerPage;
