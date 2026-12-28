import React from 'react';
import { IonContent, IonIcon, IonPage } from '@ionic/react';
import { shieldCheckmarkOutline } from 'ionicons/icons';
import AppHeader from '../components/AppHeader';

const AppBlockPage: React.FC = () => {
  return (
    <IonPage>
      <AppHeader />
      <IonContent fullscreen>
        <div className="sw-empty-state">
          <IonIcon
            icon={shieldCheckmarkOutline}
            className="sw-empty-icon"
            aria-hidden="true"
          />
          <h1 className="sw-empty-title">Blokir Aplikasi</h1>
          <p className="sw-empty-subtitle">Segera Hadir</p>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default AppBlockPage;
