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
import { archiveOutline } from 'ionicons/icons';

const ArchivePage: React.FC = () => {
  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/habits" text="" aria-label="Kembali" />
          </IonButtons>
          <IonTitle>Arsip</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="sw-empty-state">
          <IonIcon
            icon={archiveOutline}
            className="sw-empty-icon"
            aria-hidden="true"
          />
          <p className="sw-empty-subtitle">Arsip masih kosong</p>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ArchivePage;
