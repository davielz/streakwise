import React from 'react';
import {
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/react';
import { Navigate, Route, Routes } from 'react-router-dom';
import {
  checkboxOutline,
  shieldCheckmarkOutline,
  statsChartOutline,
  timerOutline,
} from 'ionicons/icons';
import HabitsPage from '../pages/HabitsPage';
import ProgressPage from '../pages/ProgressPage';
import AppBlockPage from '../pages/AppBlockPage';
import FocusPage from '../pages/FocusPage';
import { useT } from '../i18n';

const AppTabs: React.FC = () => {
  const tr = useT();
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Routes>
          <Route path="habits" element={<HabitsPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="block" element={<AppBlockPage />} />
          <Route path="focus" element={<FocusPage />} />
          <Route path="" element={<Navigate to="habits" replace />} />
        </Routes>
      </IonRouterOutlet>

      <IonTabBar slot="bottom">
        <IonTabButton tab="habits" href="/tabs/habits">
          <IonIcon icon={checkboxOutline} aria-hidden="true" />
          <IonLabel>{tr.nav.habits}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="progress" href="/tabs/progress">
          <IonIcon icon={statsChartOutline} aria-hidden="true" />
          <IonLabel>{tr.nav.progress}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="block" href="/tabs/block">
          <IonIcon icon={shieldCheckmarkOutline} aria-hidden="true" />
          <IonLabel>{tr.nav.block}</IonLabel>
        </IonTabButton>
        <IonTabButton tab="focus" href="/tabs/focus">
          <IonIcon icon={timerOutline} aria-hidden="true" />
          <IonLabel>{tr.nav.focus}</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
};

export default AppTabs;
