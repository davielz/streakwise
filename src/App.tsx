import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route, Routes } from 'react-router-dom';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Ionic dark palette berbasis class */
import '@ionic/react/css/palettes/dark.class.css';

/* Tema Streakwise */
import './theme/variables.css';

import { ThemeProvider, useTheme } from './components/ThemeContext';
import AppTabs from './components/AppTabs';
import BackButtonHandler from './components/BackButtonHandler';
import BadgeCelebrationModal from './components/BadgeCelebrationModal';
import LoadingScreen from './components/LoadingScreen';
import ArchivePage from './pages/ArchivePage';
import LanguagePickerPage from './pages/LanguagePickerPage';
import SettingsPage from './pages/SettingsPage';
import MilestonesPage from './pages/MilestonesPage';
import { habitRepository } from './db/habitRepository';
import { initDatabase } from './db/sqlite';
import { useDayRollover } from './hooks/useDayRollover';
import { t } from './i18n';
import { useHabitStore } from './store/useHabitStore';
import { getTodayLocalDate } from './utils/date';

setupIonicReact({ mode: 'md' });

const MIN_LOADING_MS = 1000;

const AppShell: React.FC = () => {
  const { resolved } = useTheme();
  const syncToday = useHabitStore((s) => s.syncToday);
  const syncNotifications = useHabitStore((s) => s.syncNotifications);
  const celebrationItems = useHabitStore((s) => s.celebrationItems);
  const dismissCelebration = useHabitStore((s) => s.dismissCelebration);
  const hasLanguageSetting = useHabitStore((s) => s.hasLanguageSetting);
  const [isReady, setIsReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const handleAppResume = useCallback(() => {
    if (isReady) {
      void syncNotifications(false);
    }
  }, [isReady, syncNotifications]);

  useDayRollover(syncToday, handleAppResume);

  const bootstrap = useCallback(async () => {
    setDbError(null);
    const startedAt = Date.now();

    try {
      await initDatabase();
      await habitRepository.ensureBadgeCelebrationsSeeded(getTodayLocalDate());
      await useHabitStore.getState().loadHabits();
      void useHabitStore.getState().syncNotifications(false);

      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, MIN_LOADING_MS - elapsed);
      if (remaining > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, remaining));
      }

      setIsReady(true);
    } catch (err) {
      const langDict = t(useHabitStore.getState().language).errors;
      const detail = err instanceof Error ? err.message : langDict.dbOpenDetail;
      setDbError(langDict.dbOpenFailed(detail));
    }
  }, []);

  useEffect(() => {
    // Sembunyikan splash sistem setelah loading screen selesai dirender.
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (Capacitor.isNativePlatform()) {
          void SplashScreen.hide().catch(() => {});
        }
      });
    });

    void bootstrap();

    return () => {
      cancelAnimationFrame(raf1);
    };
  }, [bootstrap]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    // Saat loading screen (#17100E) aktif, ikon status bar selalu terang (style Dark).
    const style = !isReady
      ? SystemBarsStyle.Dark
      : resolved === 'dark'
        ? SystemBarsStyle.Dark
        : SystemBarsStyle.Light;
    void SystemBars.setStyle({ style }).catch(() => {});
  }, [isReady, resolved]);

  return (
    <>
      {!isReady && (
        <LoadingScreen
          error={dbError}
          onRetry={() => {
            void bootstrap();
          }}
        />
      )}
      {isReady && !hasLanguageSetting && <LanguagePickerPage />}
      {isReady && hasLanguageSetting && (
        <IonReactRouter>
          <BackButtonHandler />
          <IonRouterOutlet>
            <Routes>
              <Route path="/tabs/*" element={<AppTabs />} />
              <Route path="/archive" element={<ArchivePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/milestones" element={<MilestonesPage />} />
              <Route path="/" element={<Navigate to="/tabs/habits" replace />} />
              <Route path="*" element={<Navigate to="/tabs/habits" replace />} />
            </Routes>
          </IonRouterOutlet>
          <BadgeCelebrationModal
            items={celebrationItems}
            onClose={dismissCelebration}
          />
        </IonReactRouter>
      )}
    </>
  );
};

const App: React.FC = () => {
  return (
    <IonApp>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </IonApp>
  );
};

export default App;
