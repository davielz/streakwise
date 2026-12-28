import React, { useState } from 'react';
import {
  IonAlert,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonViewWillEnter,
} from '@ionic/react';
import { archiveOutline, refreshOutline, trashOutline } from 'ionicons/icons';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import { formatFrequencySummary } from '../services/habitForm';
import { useHabitStore } from '../store/useHabitStore';
import type { HabitWithMeta } from '../types/habit';

const ArchivePage: React.FC = () => {
  const archivedHabits = useHabitStore((s) => s.archivedHabits);
  const loadArchivedHabits = useHabitStore((s) => s.loadArchivedHabits);
  const restoreHabit = useHabitStore((s) => s.restoreHabit);
  const deleteHabit = useHabitStore((s) => s.deleteHabit);

  const [pendingDelete, setPendingDelete] = useState<HabitWithMeta | null>(null);

  useIonViewWillEnter(() => {
    void loadArchivedHabits();
  });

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
        {archivedHabits.length === 0 ? (
          <div className="sw-empty-state">
            <IonIcon
              icon={archiveOutline}
              className="sw-empty-icon"
              aria-hidden="true"
            />
            <p className="sw-empty-subtitle">Arsip masih kosong</p>
          </div>
        ) : (
          <div className="sw-archive-list">
            {archivedHabits.map((habit) => {
              const colorOption =
                HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange;
              const iconSrc = getHabitIconSrc(habit.icon);
              return (
                <article key={habit.id} className="sw-archive-card">
                  <div className="sw-archive-head">
                    <span
                      className="sw-habit-icon-badge"
                      style={{
                        backgroundColor: `color-mix(in oklab, ${colorOption.cssVar} 18%, transparent)`,
                        color: colorOption.cssVar,
                      }}
                      aria-hidden="true"
                    >
                      <IonIcon icon={iconSrc} />
                    </span>
                    <div className="sw-habit-info">
                      <span className="sw-habit-title">{habit.name}</span>
                      <span className="sw-habit-status">
                        {formatFrequencySummary(habit.currentFrequency)} ·{' '}
                        {habit.totalRepetitions} repetisi
                      </span>
                    </div>
                  </div>

                  <div className="sw-archive-actions">
                    <IonButton
                      fill="outline"
                      size="small"
                      color="primary"
                      onClick={() => void restoreHabit(habit.id)}
                    >
                      <IonIcon slot="start" icon={refreshOutline} aria-hidden="true" />
                      Pulihkan
                    </IonButton>
                    <IonButton
                      fill="clear"
                      size="small"
                      color="danger"
                      onClick={() => setPendingDelete(habit)}
                    >
                      <IonIcon slot="start" icon={trashOutline} aria-hidden="true" />
                      Hapus
                    </IonButton>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <IonAlert
          isOpen={pendingDelete !== null}
          header="Hapus permanen?"
          message={
            pendingDelete
              ? `Habit "${pendingDelete.name}" beserta seluruh riwayat check-in akan dihapus permanen.`
              : ''
          }
          buttons={[
            {
              text: 'Batal',
              role: 'cancel',
              handler: () => setPendingDelete(null),
            },
            {
              text: 'Hapus',
              role: 'destructive',
              handler: () => {
                if (pendingDelete) {
                  void deleteHabit(pendingDelete.id);
                }
                setPendingDelete(null);
              },
            },
          ]}
          onDidDismiss={() => setPendingDelete(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default ArchivePage;
