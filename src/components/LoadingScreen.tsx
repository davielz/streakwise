import React from 'react';
import { IonButton } from '@ionic/react';
import streakwiseLogo from '../../assets/logo/streakwise.svg';
import { useT } from '../i18n';

interface LoadingScreenProps {
  error?: string | null;
  onRetry?: () => void;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ error, onRetry }) => {
  const tr = useT();

  return (
    <div
      className="sw-loading-screen"
      role={error ? 'alert' : 'status'}
      aria-live="polite"
    >
      <img
        src={streakwiseLogo}
        alt="Streakwise"
        className="sw-loading-logo"
      />
      <div className="sw-loading-title">Streakwise</div>
      <div className="sw-loading-version">v{__APP_VERSION__}</div>

      {error && (
        <div className="sw-loading-error">
          <p className="sw-loading-error-text">{error}</p>
          {onRetry && (
            <IonButton color="primary" onClick={onRetry}>
              {tr.common.retry}
            </IonButton>
          )}
        </div>
      )}
    </div>
  );
};

export default LoadingScreen;
