import React from 'react';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { trophyOutline } from 'ionicons/icons';

const MilestonesPage: React.FC = () => {
  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/progress" text="" aria-label="Kembali" />
          </IonButtons>
          <IonTitle>Semua milestone</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="sw-empty-state">
          <IonIcon
            icon={trophyOutline}
            className="sw-empty-icon"
            aria-hidden="true"
          />
          <p className="sw-empty-subtitle">Belum ada milestone diraih</p>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default MilestonesPage;
