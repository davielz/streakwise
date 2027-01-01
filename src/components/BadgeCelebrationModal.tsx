import React, { useEffect, useMemo } from 'react';
import { IonButton } from '@ionic/react';
import { useLang, useT } from '../i18n';
import {
  formatBadgeRequirement,
  type CelebrationItem,
} from '../services/celebrations';
import { triggerSuccessHaptic, useReducedMotion } from '../services/motion';
import MilestoneBadge, { MILESTONE_BADGE_MAP } from './MilestoneBadge';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

interface BadgeCelebrationModalProps {
  items: readonly CelebrationItem[];
  onClose: () => void;
}

const CELEBRATION_BACK_PRIORITY = 130;
const PARTICLE_COUNT = 24;

const BadgeCelebrationModal: React.FC<BadgeCelebrationModalProps> = ({
  items,
  onClose,
}) => {
  const lang = useLang();
  const tr = useT();
  const reducedMotion = useReducedMotion();
  const isOpen = items.length > 0;

  useEffect(() => {
    if (!isOpen) return;
    triggerSuccessHaptic();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(CELEBRATION_BACK_PRIORITY, () => {
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, onClose]);

  const primaryBadgeColor = useMemo(() => {
    const first = items[0];
    if (!first) return '#F5B400';
    return MILESTONE_BADGE_MAP[first.badgeId]?.bg ?? '#F5B400';
  }, [items]);

  const particles = useMemo(() => {
    return Array.from({ length: PARTICLE_COUNT }, (_, idx) => {
      const angle = (idx / PARTICLE_COUNT) * Math.PI * 2;
      const dist = idx % 2 === 0 ? 112 : 84;
      const dx = `${Math.round(Math.cos(angle) * dist)}px`;
      const dy = `${Math.round(Math.sin(angle) * dist)}px`;
      const color =
        idx % 3 === 0 ? '#FDE047' : idx % 3 === 1 ? '#F5B400' : primaryBadgeColor;
      const delay = `${(idx % 6) * 40}ms`;
      return { dx, dy, color, delay };
    });
  }, [primaryBadgeColor]);

  if (!isOpen) return null;

  const isSingle = items.length === 1;
  const firstItem = items[0];

  return (
    <div
      className="sw-celebration-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={tr.milestones.celebrationAria}
    >
      <div className="sw-celebration-card">
        <p className="sw-celebration-eyebrow">{tr.stats.milestoneUnlocked}</p>

        <div className="sw-celebration-stage">
          {!reducedMotion && (
            <div className="sw-celebration-sparks" aria-hidden="true">
              {particles.map((p, idx) => (
                <span
                  key={idx}
                  className="sw-celebration-spark"
                  style={
                    {
                      backgroundColor: p.color,
                      animationDelay: p.delay,
                      '--sw-c-dx': p.dx,
                      '--sw-c-dy': p.dy,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          <div
            className={`sw-celebration-badges${isSingle ? ' is-single' : ' is-multi'}`}
          >
            {items.map((item) => (
              <div key={`${item.habitId}-${item.badgeId}`} className="sw-celebration-badge-item">
                <div className="sw-celebration-badge-anim">
                  <MilestoneBadge
                    badgeId={item.badgeId}
                    name={item.badgeName}
                    achieved
                    size={isSingle ? 'lg' : 'md'}
                    showLabel={!isSingle}
                    subtitle={
                      isSingle
                        ? undefined
                        : formatBadgeRequirement(item.category, item.target, lang)
                    }
                    interactive={false}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {isSingle ? (
          <div className="sw-celebration-meta">
            <h2 className="sw-celebration-title">{firstItem.badgeName}</h2>
            <p className="sw-celebration-habit">{firstItem.habitName}</p>
            <p className="sw-celebration-req">
              {formatBadgeRequirement(firstItem.category, firstItem.target, lang)}
            </p>
          </div>
        ) : (
          <div className="sw-celebration-meta">
            <h2 className="sw-celebration-title">
              {tr.milestones.newBadgesTitle(items.length)}
            </h2>
            <p className="sw-celebration-habit">{firstItem.habitName}</p>
          </div>
        )}

        <IonButton
          expand="block"
          color="primary"
          className="sw-celebration-btn"
          onClick={onClose}
        >
          {tr.common.continue}
        </IonButton>
      </div>
    </div>
  );
};

export default BadgeCelebrationModal;
