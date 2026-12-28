import React from 'react';
import { IonContent, IonIcon, IonPage } from '@ionic/react';
import { statsChartOutline } from 'ionicons/icons';
import AppHeader from '../components/AppHeader';

const ProgressPage: React.FC = () => {
  return (
    <IonPage>
      <AppHeader />
      <IonContent fullscreen>
        <div className="sw-empty-state">
          <IonIcon
            icon={statsChartOutline}
            className="sw-empty-icon"
            aria-hidden="true"
          />
          <h1 className="sw-empty-title">Progres</h1>
          <p className="sw-empty-subtitle">
            Check habit pertamamu untuk melihat progres
          </p>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ProgressPage;
