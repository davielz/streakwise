import React from 'react';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonList,
  IonPage,
  IonRadio,
  IonRadioGroup,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useTheme } from '../components/ThemeContext';
import type { ThemePreference } from '../services/theme';

const SettingsPage: React.FC = () => {
  const { preference, systemPrefersDark, setPreference } = useTheme();
  const systemLabel = systemPrefersDark
    ? 'Sistem (Saat ini gelap)'
    : 'Sistem (Saat ini terang)';

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/habits" text="" aria-label="Kembali" />
          </IonButtons>
          <IonTitle>Pengaturan</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <h2 className="sw-settings-section-title">Tema</h2>
        <IonList inset>
          <IonRadioGroup
            value={preference}
            onIonChange={(event) => {
              const value = event.detail.value as ThemePreference | undefined;
              if (value === 'system' || value === 'light' || value === 'dark') {
                setPreference(value);
              }
            }}
          >
            <IonItem>
              <IonRadio value="system" justify="space-between">
                {systemLabel}
              </IonRadio>
            </IonItem>
            <IonItem>
              <IonRadio value="dark" justify="space-between">
                Gelap
              </IonRadio>
            </IonItem>
            <IonItem lines="none">
              <IonRadio value="light" justify="space-between">
                Terang
              </IonRadio>
            </IonItem>
          </IonRadioGroup>
        </IonList>

        <div className="sw-settings-version">v{__APP_VERSION__}</div>
      </IonContent>
    </IonPage>
  );
};

export default SettingsPage;
