import React, { useEffect, useRef } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  isTabRootPath,
  popTabHistory,
  pushTabVisit,
} from '../services/tabHistory';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

/**
 * Prioritas di atas navigasi default Ionic (0) dan di bawah overlay (100),
 * sesuai PRD 3.4.
 */
const TAB_HISTORY_BACK_PRIORITY = 50;

const BackButtonHandler: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const historyRef = useRef<string[]>(
    isTabRootPath(location.pathname) ? [location.pathname] : ['/tabs/habits'],
  );
  const pathnameRef = useRef<string>(location.pathname);
  const isPoppingRef = useRef<boolean>(false);

  useEffect(() => {
    pathnameRef.current = location.pathname;
    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      return;
    }
    if (isTabRootPath(location.pathname)) {
      historyRef.current = pushTabVisit(historyRef.current, location.pathname);
    }
  }, [location.pathname]);

  useEffect(() => {
    const onBackButton = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(TAB_HISTORY_BACK_PRIORITY, (processNextHandler) => {
        const currentPath = pathnameRef.current;

        // Di halaman turunan (Arsip, Pengaturan, Semua milestone), teruskan ke navigasi Ionic.
        if (!isTabRootPath(currentPath)) {
          processNextHandler();
          return;
        }

        // Di halaman utama tab, kembali ke tab yang dikunjungi sebelumnya.
        const { nextHistory, targetPath } = popTabHistory(historyRef.current);
        if (targetPath) {
          historyRef.current = nextHistory;
          isPoppingRef.current = true;
          navigate(targetPath, { replace: true });
          return;
        }

        // Riwayat habis: keluar dari aplikasi.
        if (Capacitor.isNativePlatform()) {
          void App.exitApp();
        }
      });
    };

    document.addEventListener('ionBackButton', onBackButton);
    return () => {
      document.removeEventListener('ionBackButton', onBackButton);
    };
  }, [navigate]);

  return null;
};

export default BackButtonHandler;
