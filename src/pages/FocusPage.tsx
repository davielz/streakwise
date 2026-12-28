import React from 'react';
import { IonContent, IonIcon, IonPage } from '@ionic/react';
import { timerOutline } from 'ionicons/icons';
import AppHeader from '../components/AppHeader';

const FocusPage: React.FC = () => {
  return (
    <IonPage>
      <AppHeader />
      <IonContent fullscreen>
        <div className="sw-empty-state">
          <IonIcon
            icon={timerOutline}
            className="sw-empty-icon"
            aria-hidden="true"
          />
          <h1 className="sw-empty-title">Fokus</h1>
          <p className="sw-empty-subtitle">Segera Hadir</p>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default FocusPage;
