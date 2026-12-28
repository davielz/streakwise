import React, { useRef, useState } from 'react';
import {
  IonAlert,
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRadio,
  IonRadioGroup,
  IonTitle,
  IonToast,
  IonToggle,
  IonToolbar,
} from '@ionic/react';
import {
  cloudDownloadOutline,
  cloudUploadOutline,
  informationCircleOutline,
  notificationsOutline,
} from 'ionicons/icons';
import { useTheme } from '../components/ThemeContext';
import { habitRepository } from '../db/habitRepository';
import {
  buildBackupJson,
  exportBackupFile,
  validateBackupPayload,
  type BackupValidationSummary,
  type StreakwiseBackupPayload,
} from '../services/backup';
import type { ThemePreference } from '../services/theme';
import { useHabitStore } from '../store/useHabitStore';

const SettingsPage: React.FC = () => {
  const { preference, systemPrefersDark, setPreference } = useTheme();
  const notificationsEnabled = useHabitStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useHabitStore((s) => s.setNotificationsEnabled);
  const replaceAllData = useHabitStore((s) => s.replaceAllData);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    payload: StreakwiseBackupPayload;
    summary: BackupValidationSummary;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(false);

  const systemLabel = systemPrefersDark
    ? 'Sistem (Saat ini gelap)'
    : 'Sistem (Saat ini terang)';

  const handleToggleNotifications = async (checked: boolean) => {
    try {
      const ok = await setNotificationsEnabled(checked);
      if (checked && !ok) {
        setErrorMessage(
          'Izin notifikasi ditolak. Aktifkan izin notifikasi untuk Streakwise melalui Pengaturan Android.',
        );
      }
    } catch {
      setErrorMessage('Gagal memperbarui pengaturan notifikasi.');
    }
  };

  const handleExport = async () => {
    try {
      const tables = await habitRepository.exportAllData();
      const json = buildBackupJson(tables, __APP_VERSION__);
      const fileName = await exportBackupFile(json);
      setToastMessage(`Cadangan siap: ${fileName}`);
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      setErrorMessage(`Gagal mengekspor data.${detail ? ` ${detail}` : ''}`);
    }
  };

  const handleFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = validateBackupPayload(text);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      setPendingImport({ payload: result.payload, summary: result.summary });
    } catch {
      setErrorMessage('Gagal membaca file yang dipilih.');
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    const { payload } = pendingImport;
    setPendingImport(null);

    try {
      await replaceAllData(payload.data);
      setToastMessage('Data berhasil diimpor.');
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      setErrorMessage(
        `Impor gagal, data lama tidak berubah.${detail ? ` ${detail}` : ''}`,
      );
    }
  };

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
        {/* Tema */}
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

        {/* Notifikasi */}
        <h2 className="sw-settings-section-title">Notifikasi</h2>
        <IonList inset>
          <IonItem lines="none">
            <IonIcon slot="start" icon={notificationsOutline} aria-hidden="true" />
            <IonToggle
              checked={notificationsEnabled}
              justify="space-between"
              onIonChange={(e) => {
                void handleToggleNotifications(Boolean(e.detail.checked));
              }}
            >
              <IonLabel>
                <h3>Pengingat habit</h3>
                <p>Waktu pengingat dapat meleset sedikit tanpa alarm presisi</p>
              </IonLabel>
            </IonToggle>
          </IonItem>
        </IonList>

        {/* Ekspor & Impor Data */}
        <h2 className="sw-settings-section-title">Data</h2>
        <IonList inset>
          <IonItem button detail={false} onClick={() => void handleExport()}>
            <IonIcon slot="start" icon={cloudDownloadOutline} aria-hidden="true" />
            <IonLabel>
              <h3>Ekspor data</h3>
              <p>Simpan atau bagikan cadangan dalam format JSON</p>
            </IonLabel>
          </IonItem>
          <IonItem
            button
            detail={false}
            lines="none"
            onClick={() => fileInputRef.current?.click()}
          >
            <IonIcon slot="start" icon={cloudUploadOutline} aria-hidden="true" />
            <IonLabel>
              <h3>Impor data</h3>
              <p>Pulihkan dari file cadangan JSON</p>
            </IonLabel>
          </IonItem>
        </IonList>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          hidden
          aria-hidden="true"
          onChange={(e) => void handleFileSelected(e)}
        />

        {/* Tentang aplikasi */}
        <h2 className="sw-settings-section-title">Aplikasi</h2>
        <IonList inset>
          <IonItem
            button
            detail={false}
            lines="none"
            onClick={() => setShowAbout(true)}
          >
            <IonIcon
              slot="start"
              icon={informationCircleOutline}
              aria-hidden="true"
            />
            <IonLabel>
              <h3>Tentang Streakwise</h3>
              <p>Sedikit demi sedikit, lama-lama menjadi bukit</p>
            </IonLabel>
          </IonItem>
        </IonList>

        <div className="sw-settings-version">v{__APP_VERSION__}</div>

        {/* Konfirmasi impor */}
        <IonAlert
          isOpen={pendingImport !== null}
          header="Timpa data saat ini?"
          message={
            pendingImport
              ? `File valid: ${pendingImport.summary.habitsCount} habit dan ${pendingImport.summary.checkInsCount} check-in. Data saat ini akan diganti.`
              : ''
          }
          buttons={[
            {
              text: 'Batal',
              role: 'cancel',
              handler: () => setPendingImport(null),
            },
            {
              text: 'Impor & timpa',
              role: 'destructive',
              handler: () => {
                void handleConfirmImport();
              },
            },
          ]}
          onDidDismiss={() => setPendingImport(null)}
        />

        {/* Pesan error */}
        <IonAlert
          isOpen={errorMessage !== null}
          header="Terjadi kesalahan"
          message={errorMessage ?? ''}
          buttons={['OK']}
          onDidDismiss={() => setErrorMessage(null)}
        />

        {/* Tentang */}
        <IonAlert
          isOpen={showAbout}
          header={`Streakwise v${__APP_VERSION__}`}
          message="Aplikasi pelacak kebiasaan offline-first. Filosofi: sedikit demi sedikit, lama-lama menjadi bukit."
          buttons={['Tutup']}
          onDidDismiss={() => setShowAbout(false)}
        />

        <IonToast
          isOpen={toastMessage !== null}
          message={toastMessage ?? ''}
          duration={2400}
          onDidDismiss={() => setToastMessage(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default SettingsPage;
