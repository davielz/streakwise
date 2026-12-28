import React, { useEffect, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { calculateSnoozeEndDate } from '../services/pauses';
import { formatReadableLocalDate, isValidDateString } from '../utils/date';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

interface SnoozeModalProps {
  isOpen: boolean;
  habitName: string;
  today: string;
  onConfirm: (startDate: string, endDate: string) => Promise<void>;
  onClose: () => void;
}

type SnoozeMode = '1' | '3' | '7' | 'custom';

const SNOOZE_BACK_PRIORITY = 115;

const SnoozeModal: React.FC<SnoozeModalProps> = ({
  isOpen,
  habitName,
  today,
  onConfirm,
  onClose,
}) => {
  const [mode, setMode] = useState<SnoozeMode>('1');
  const [customEndDate, setCustomEndDate] = useState(today);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode('1');
      setCustomEndDate(today);
      setIsSaving(false);
    }
  }, [isOpen, today]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(SNOOZE_BACK_PRIORITY, () => {
        if (!isSaving) onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, isSaving, onClose]);

  const resolvedEndDate =
    mode === 'custom'
      ? customEndDate
      : calculateSnoozeEndDate(today, Number(mode));

  const isCustomValid =
    mode !== 'custom' ||
    (isValidDateString(customEndDate) && customEndDate >= today);

  const handleSave = async () => {
    if (!isCustomValid || isSaving) return;
    setIsSaving(true);
    try {
      await onConfirm(today, resolvedEndDate);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <IonModal
      isOpen={isOpen}
      initialBreakpoint={0.55}
      breakpoints={[0, 0.55, 0.75]}
      onDidDismiss={onClose}
    >
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onClose} disabled={isSaving}>
              Batal
            </IonButton>
          </IonButtons>
          <IonTitle>Tunda habit</IonTitle>
          <IonButtons slot="end">
            <IonButton
              strong
              color="primary"
              disabled={!isCustomValid || isSaving}
              onClick={() => void handleSave()}
            >
              Terapkan
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <div className="sw-snooze-body">
          <p className="sw-caption">
            {habitName} — penundaan dimulai hari ini dan tidak memutus streak.
          </p>

          <div className="sw-snooze-options" role="radiogroup" aria-label="Durasi tunda">
            {(
              [
                { key: '1', label: '1 hari (hari ini)' },
                { key: '3', label: '3 hari' },
                { key: '7', label: '7 hari' },
                { key: 'custom', label: 'Pilih tanggal akhir' },
              ] as { key: SnoozeMode; label: string }[]
            ).map((opt) => {
              const selected = mode === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`sw-chip${selected ? ' is-selected' : ''}`}
                  onClick={() => setMode(opt.key)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {mode === 'custom' && (
            <div className="sw-field">
              <label htmlFor="snooze-end-date" className="sw-label">
                Tanggal berakhir
              </label>
              <input
                id="snooze-end-date"
                type="date"
                min={today}
                className="sw-input"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
              {!isCustomValid && (
                <span className="sw-field-error" role="alert">
                  Pilih tanggal hari ini atau setelahnya.
                </span>
              )}
            </div>
          )}

          {isCustomValid && (
            <p className="sw-snooze-preview">
              Ditunda sampai {formatReadableLocalDate(resolvedEndDate)}
            </p>
          )}
        </div>
      </IonContent>
    </IonModal>
  );
};

export default SnoozeModal;
