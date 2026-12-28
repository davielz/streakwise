import React from 'react';
import {
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonToolbar,
} from '@ionic/react';
import { addOutline, archiveOutline, settingsOutline } from 'ionicons/icons';
import streakwiseLogo from '../../assets/logo/streakwise.svg';

interface AppHeaderProps {
  onAddHabit?: () => void;
  children?: React.ReactNode;
}

const AppHeader: React.FC<AppHeaderProps> = ({ onAddHabit, children }) => {
  return (
    <IonHeader translucent={false} className="ion-no-border">
      <IonToolbar>
        <div slot="start" className="sw-brand">
          <img
            src={streakwiseLogo}
            alt=""
            className="sw-brand-logo"
            aria-hidden="true"
          />
          <span className="sw-brand-name">Streakwise</span>
        </div>

        <IonButtons slot="end">
          <IonButton
            className="sw-icon-btn"
            aria-label="Tambah habit"
            disabled={!onAddHabit}
            onClick={onAddHabit}
          >
            <IonIcon slot="icon-only" icon={addOutline} aria-hidden="true" />
          </IonButton>
          <IonButton
            className="sw-icon-btn"
            aria-label="Arsip"
            routerLink="/archive"
            routerDirection="forward"
          >
            <IonIcon slot="icon-only" icon={archiveOutline} aria-hidden="true" />
          </IonButton>
          <IonButton
            className="sw-icon-btn"
            aria-label="Pengaturan"
            routerLink="/settings"
            routerDirection="forward"
          >
            <IonIcon slot="icon-only" icon={settingsOutline} aria-hidden="true" />
          </IonButton>
        </IonButtons>
      </IonToolbar>
      {children}
    </IonHeader>
  );
};

export default AppHeader;
