import React from 'react';
import { IonButton, IonContent, IonIcon, IonPage } from '@ionic/react';
import { checkmarkCircleOutline } from 'ionicons/icons';
import AppHeader from '../components/AppHeader';

const HabitsPage: React.FC = () => {
  return (
    <IonPage>
      <AppHeader />
      <IonContent fullscreen>
        <div className="sw-empty-state">
          <IonIcon
            icon={checkmarkCircleOutline}
            className="sw-empty-icon"
            aria-hidden="true"
          />
          <h1 className="sw-empty-title">Belum ada habit</h1>
          <IonButton color="primary" disabled>
            Buat habit
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default HabitsPage;
