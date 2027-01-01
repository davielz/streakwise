import React from 'react';
import { IonContent, IonIcon, IonPage } from '@ionic/react';
import { timerOutline } from 'ionicons/icons';
import AppHeader from '../components/AppHeader';
import { useT } from '../i18n';

const FocusPage: React.FC = () => {
  const tr = useT();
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
          <h1 className="sw-empty-title">{tr.nav.focus}</h1>
          <p className="sw-empty-subtitle">{tr.nav.comingSoon}</p>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default FocusPage;
