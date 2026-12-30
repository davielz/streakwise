import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { closeOutline, searchOutline } from 'ionicons/icons';
import {
  HABIT_ICON_CATEGORIES,
  normalizeHabitIconKey,
} from '../constants/habitOptions';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

interface IconPickerModalProps {
  isOpen: boolean;
  selectedKey: string;
  accentCssVar: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}

const ICON_PICKER_BACK_PRIORITY = 115;

const IconPickerModal: React.FC<IconPickerModalProps> = ({
  isOpen,
  selectedKey,
  accentCssVar,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const selectedBtnRef = useRef<HTMLButtonElement | null>(null);
  const normalizedSelected = normalizeHabitIconKey(selectedKey);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(ICON_PICKER_BACK_PRIORITY, () => {
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, onClose]);

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HABIT_ICON_CATEGORIES;

    return HABIT_ICON_CATEGORIES.map((category) => {
      const catMatch = category.name.toLowerCase().includes(q);
      const icons = catMatch
        ? category.icons
        : category.icons.filter(
            (item) =>
              item.label.toLowerCase().includes(q) ||
              item.key.toLowerCase().includes(q),
          );
      return { name: category.name, icons };
    }).filter((cat) => cat.icons.length > 0);
  }, [query]);

  const scrollToSelected = () => {
    if (selectedBtnRef.current) {
      selectedBtnRef.current.scrollIntoView({
        block: 'center',
        behavior: 'auto',
      });
    }
  };

  return (
    <IonModal
      isOpen={isOpen}
      onDidPresent={scrollToSelected}
      onDidDismiss={onClose}
    >
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>Pilih ikon</IonTitle>
          <IonButtons slot="end">
            <IonButton
              type="button"
              className="sw-icon-btn"
              aria-label="Tutup pemilih ikon"
              onClick={onClose}
            >
              <IonIcon slot="icon-only" icon={closeOutline} aria-hidden="true" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
        <div className="sw-icon-picker-search-wrap">
          <IonIcon
            icon={searchOutline}
            className="sw-icon-picker-search-icon"
            aria-hidden="true"
          />
          <input
            type="search"
            className="sw-input sw-icon-picker-search"
            placeholder="Cari ikon atau kategori..."
            aria-label="Cari ikon"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </IonHeader>

      <IonContent fullscreen>
        <div className="sw-icon-picker-body">
          {filteredCategories.length === 0 ? (
            <p className="sw-icon-picker-empty">Ikon tidak ditemukan</p>
          ) : (
            filteredCategories.map((category) => (
              <section key={category.name} className="sw-icon-picker-section">
                <h2 className="sw-icon-picker-heading">{category.name}</h2>
                <div className="sw-icon-picker-grid">
                  {category.icons.map((opt) => {
                    const isSelected = normalizedSelected === opt.key;
                    return (
                      <button
                        key={opt.key}
                        ref={isSelected ? selectedBtnRef : undefined}
                        type="button"
                        className={`sw-icon-picker-item${isSelected ? ' is-selected' : ''}`}
                        style={
                          isSelected
                            ? {
                                borderColor: accentCssVar,
                                backgroundColor: `color-mix(in oklab, ${accentCssVar} 18%, var(--sw-card))`,
                                color: accentCssVar,
                              }
                            : undefined
                        }
                        aria-label={opt.label}
                        aria-pressed={isSelected}
                        title={opt.label}
                        onClick={() => {
                          onSelect(opt.key);
                          onClose();
                        }}
                      >
                        <IonIcon icon={opt.icon} aria-hidden="true" />
                        <span className="sw-icon-picker-label">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </IonContent>
    </IonModal>
  );
};

export default IconPickerModal;
