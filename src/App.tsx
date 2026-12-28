import React from 'react';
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

import { ThemeProvider } from './components/ThemeContext';
import AppTabs from './components/AppTabs';
import ArchivePage from './pages/ArchivePage';
import SettingsPage from './pages/SettingsPage';
import MilestonesPage from './pages/MilestonesPage';

setupIonicReact({ mode: 'md' });

const App: React.FC = () => {
  return (
    <IonApp>
      <ThemeProvider>
        <IonReactRouter>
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
        </IonReactRouter>
      </ThemeProvider>
    </IonApp>
  );
};

export default App;
