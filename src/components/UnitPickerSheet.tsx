import React, { useEffect, useRef, useState } from 'react';
import { IonButton, IonIcon, IonModal } from '@ionic/react';
import {
  arrowBackOutline,
  checkmarkOutline,
  chevronForwardOutline,
} from 'ionicons/icons';
import { resolveCustomUnitInput } from '../services/habitForm';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

export interface UnitPickerSheetProps {
  isOpen: boolean;
  availableUnits: readonly string[];
  selectedUnit: string | null;
  customUnitValue: string;
  onSelect: (unitOption: string, customUnit: string) => void;
  onClose: () => void;
}

const UNIT_SHEET_BACK_PRIORITY = 125;

const UnitPickerSheet: React.FC<UnitPickerSheetProps> = ({
  isOpen,
  availableUnits,
  selectedUnit,
  customUnitValue,
  onSelect,
  onClose,
}) => {
  const [mode, setMode] = useState<'list' | 'custom'>('list');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const submitBtnRef = useRef<HTMLIonButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setMode('list');
      setError(null);
      setKeyboardOffset(0);
      return;
    }
    setMode('list');
    setDraft(customUnitValue);
    setError(null);
  }, [isOpen, customUnitValue]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(UNIT_SHEET_BACK_PRIORITY, () => {
        if (mode === 'custom') {
          setMode('list');
          setError(null);
          return;
        }
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, mode, onClose]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined' || !window.visualViewport) {
      return;
    }
    const vv = window.visualViewport;
    const update = () => {
      const occluded = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop),
      );
      setKeyboardOffset(occluded);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || mode !== 'custom') return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      submitBtnRef.current?.scrollIntoView({ block: 'nearest' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isOpen, mode]);

  const handleOpenCustom = () => {
    setDraft(customUnitValue);
    setError(null);
    setMode('custom');
  };

  const handleApplyCustom = (event: React.FormEvent) => {
    event.preventDefault();
    const res = resolveCustomUnitInput(draft, availableUnits);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSelect(res.unitOption, res.customUnit);
    onClose();
  };

  return (
    <IonModal
      isOpen={isOpen}
      initialBreakpoint={1}
      breakpoints={[0, 1]}
      handle
      className="sw-bottom-sheet"
      onDidDismiss={onClose}
    >
      <div
        className="sw-unit-sheet"
        style={
          keyboardOffset > 0
            ? { paddingBottom: `${keyboardOffset + 16}px` }
            : undefined
        }
      >
        {mode === 'list' ? (
          <>
            <h2 className="sw-unit-sheet-title">Pilih satuan</h2>
            <div className="sw-unit-sheet-list" role="list">
              {availableUnits.map((unit) => {
                const isSelected = selectedUnit === unit;
                return (
                  <button
                    key={unit}
                    type="button"
                    role="listitem"
                    className={`sw-unit-sheet-row${isSelected ? ' is-selected' : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => {
                      onSelect(unit, '');
                      onClose();
                    }}
                  >
                    <span className="sw-unit-sheet-row-label">{unit}</span>
                    {isSelected && (
                      <IonIcon
                        icon={checkmarkOutline}
                        className="sw-unit-sheet-check"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                role="listitem"
                className="sw-unit-sheet-row"
                onClick={handleOpenCustom}
              >
                <span className="sw-unit-sheet-row-label">Custom</span>
                <IonIcon
                  icon={chevronForwardOutline}
                  className="sw-unit-sheet-chevron"
                  aria-hidden="true"
                />
              </button>
            </div>
          </>
        ) : (
          <form className="sw-unit-custom-form" onSubmit={handleApplyCustom} noValidate>
            <div className="sw-unit-custom-header">
              <button
                type="button"
                className="sw-unit-back-btn"
                aria-label="Kembali ke daftar satuan"
                onClick={() => {
                  setMode('list');
                  setError(null);
                }}
              >
                <IonIcon icon={arrowBackOutline} aria-hidden="true" />
              </button>
              <h2 className="sw-unit-sheet-title">Custom</h2>
            </div>

            <div className="sw-field">
              <label htmlFor="unit-custom-input" className="sw-label">
                Nama satuan
              </label>
              <input
                ref={inputRef}
                id="unit-custom-input"
                type="text"
                maxLength={12}
                className={`sw-input${error ? ' is-invalid' : ''}`}
                placeholder="1–12 karakter (mis. gelas)"
                value={draft}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'unit-custom-error' : undefined}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError(null);
                }}
              />
              {error && (
                <span id="unit-custom-error" className="sw-field-error" role="alert">
                  {error}
                </span>
              )}
            </div>

            <IonButton
              ref={submitBtnRef}
              type="submit"
              expand="block"
              color="primary"
              className="sw-unit-sheet-submit"
            >
              Gunakan
            </IonButton>
          </form>
        )}
      </div>
    </IonModal>
  );
};

export default UnitPickerSheet;
