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
import { useT } from '../i18n';

interface AppHeaderProps {
  onAddHabit?: () => void;
  children?: React.ReactNode;
}

const AppHeader: React.FC<AppHeaderProps> = ({ onAddHabit, children }) => {
  const tr = useT();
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
            aria-label={tr.nav.addHabit}
            disabled={!onAddHabit}
            onClick={onAddHabit}
          >
            <IonIcon slot="icon-only" icon={addOutline} aria-hidden="true" />
          </IonButton>
          <IonButton
            className="sw-icon-btn"
            aria-label={tr.common.archive}
            routerLink="/archive"
            routerDirection="forward"
          >
            <IonIcon slot="icon-only" icon={archiveOutline} aria-hidden="true" />
          </IonButton>
          <IonButton
            className="sw-icon-btn"
            aria-label={tr.common.settings}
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
