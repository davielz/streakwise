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
  filterHabitIconCategories,
  getHabitIconCategoryLabel,
  getHabitIconLabel,
  normalizeHabitIconKey,
} from '../constants/habitOptions';
import { useLang, useT } from '../i18n';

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
  const lang = useLang();
  const tr = useT();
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

  const filteredCategories = useMemo(
    () => filterHabitIconCategories(query),
    [query],
  );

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
          <IonTitle>{tr.iconPicker.title}</IonTitle>
          <IonButtons slot="end">
            <IonButton
              type="button"
              className="sw-icon-btn"
              aria-label={tr.iconPicker.closeAria}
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
            placeholder={tr.iconPicker.searchPlaceholder}
            aria-label={tr.iconPicker.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </IonHeader>

      <IonContent fullscreen>
        <div className="sw-icon-picker-body">
          {filteredCategories.length === 0 ? (
            <p className="sw-icon-picker-empty">{tr.iconPicker.empty}</p>
          ) : (
            filteredCategories.map((category) => (
              <section key={category.name} className="sw-icon-picker-section">
                <h2 className="sw-icon-picker-heading">
                  {getHabitIconCategoryLabel(category.name, lang)}
                </h2>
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
                        aria-label={getHabitIconLabel(opt.key, lang)}
                        aria-pressed={isSelected}
                        onClick={() => {
                          onSelect(opt.key);
                          onClose();
                        }}
                      >
                        <IonIcon icon={opt.icon} aria-hidden="true" />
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
