import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { IonIcon, IonModal, IonSpinner, IonToast } from '@ionic/react';
import { closeOutline } from 'ionicons/icons';
import { HABIT_COLOR_MAP } from '../../constants/habitOptions';
import { useLang, useT } from '../../i18n';
import { ALL_MILESTONES, type HabitMilestonesResult } from '../../services/milestones';
import {
  SHARE_BACKGROUNDS,
  SHARE_BG_KEYS,
  type ShareBgKey,
} from '../../services/shareBackgrounds';
import {
  downloadShareImage,
  getShareExportErrorMessage,
  shareHabitImage,
} from '../../services/shareExport';
import {
  SHARE_CANVAS_WIDTH,
  SHARE_RATIO_HEIGHTS,
  computeShareCardDimensions,
  computeShareCardPlacement,
  sanitizeSvgId,
  type ShareCardTheme,
  type ShareDataToggleKey,
  type ShareRangeWeeks,
  type ShareRatioKey,
} from '../../services/shareLayout';
import type { HabitWithMeta } from '../../types/habit';
import { HEX_PATH, MILESTONE_BADGE_MAP } from '../MilestoneBadge';
import { useTheme } from '../ThemeContext';
import ShareImage from './ShareImage';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

type ShareTabKey = 'bg' | 'card' | 'data' | 'badge';

const SHARE_BACK_PRIORITY = 115;
const THUMB_HEIGHT = 1530;

const INITIAL_DATA_TOGGLES: Record<ShareDataToggleKey, boolean> = {
  name: true,
  date: true,
  total: true,
  cur: true,
  best: true,
  rate: true,
  month: false,
  age: false,
};

const DATA_TOGGLE_KEYS: readonly ShareDataToggleKey[] = [
  'name',
  'date',
  'total',
  'cur',
  'best',
  'rate',
  'month',
  'age',
];

const STAT_KEYS: readonly ShareDataToggleKey[] = [
  'total',
  'cur',
  'best',
  'rate',
  'month',
  'age',
];

interface ShareModalProps {
  isOpen: boolean;
  habit: HabitWithMeta;
  today: string;
  milestones: HabitMilestonesResult;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  habit,
  today,
  milestones,
  onClose,
}) => {
  const lang = useLang();
  const tr = useT();
  const { resolved: appTheme } = useTheme();
  const rawUid = useId();
  const thumbUidPrefix = sanitizeSvgId(rawUid);

  const [tab, setTab] = useState<ShareTabKey>('bg');
  const [bgKey, setBgKey] = useState<ShareBgKey>('fajar');
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>(appTheme);
  const [ratio, setRatio] = useState<ShareRatioKey>('9:16');
  const [rangeWeeks, setRangeWeeks] = useState<ShareRangeWeeks>(13);
  const [enabledData, setEnabledData] = useState<Record<ShareDataToggleKey, boolean>>(
    INITIAL_DATA_TOGGLES,
  );
  const [selectedBadgeIds, setSelectedBadgeIds] = useState<string[]>([]);
  const [busyAction, setBusyAction] = useState<'download' | 'share' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Reset setiap halaman share dibuka (PRD 1.3 & 5.4).
  useEffect(() => {
    if (!isOpen) return;
    setTab('bg');
    setBgKey('fajar');
    setCardTheme(appTheme);
    setRatio('9:16');
    setRangeWeeks(13);
    setEnabledData({ ...INITIAL_DATA_TOGGLES });
    setSelectedBadgeIds([]);
    setBusyAction(null);
    setToastMessage(null);
  }, [isOpen, appTheme]);

  // Back hanya menutup halaman share (PRD 6).
  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(SHARE_BACK_PRIORITY, () => {
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      setStageSize({ w: el.clientWidth, h: el.clientHeight });
    };
    update();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen]);

  const habitHex = (HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange).hex;

  const achievedBadges = useMemo(() => {
    const achievedIds = new Set([
      ...milestones.repetitions.badges.filter((b) => b.achieved).map((b) => b.id),
      ...milestones.streak.badges.filter((b) => b.achieved).map((b) => b.id),
    ]);
    return ALL_MILESTONES.filter((m) => achievedIds.has(m.id));
  }, [milestones]);

  const canvasH = SHARE_RATIO_HEIGHTS[ratio];
  const statsCount = STAT_KEYS.filter((k) => enabledData[k]).length;
  const dims = computeShareCardDimensions({
    showHeader: enabledData.name || enabledData.date,
    rangeWeeks,
    statsCount,
    badgesCount: selectedBadgeIds.length,
  });
  const placement = computeShareCardPlacement(dims.height, canvasH);

  const previewStyle = useMemo<React.CSSProperties>(() => {
    if (stageSize.w <= 0 || stageSize.h <= 0) {
      return { maxWidth: '100%', maxHeight: '100%' };
    }
    const maxW = Math.max(80, stageSize.w - 32);
    const maxH = Math.max(80, stageSize.h - 18);
    const fittedH = Math.min(maxH, (maxW * canvasH) / SHARE_CANVAS_WIDTH);
    const fittedW = (fittedH * SHARE_CANVAS_WIDTH) / canvasH;
    return {
      width: `${fittedW}px`,
      height: `${fittedH}px`,
    };
  }, [stageSize, canvasH]);

  const bgThumbnails = useMemo(() => {
    return SHARE_BG_KEYS.map((key) => ({
      key,
      markup: SHARE_BACKGROUNDS[key].draw(
        THUMB_HEIGHT,
        `${thumbUidPrefix}t${key}`,
        habitHex,
        true,
      ),
    }));
  }, [thumbUidPrefix, habitHex]);

  const handleToggleData = (key: ShareDataToggleKey) => {
    setEnabledData((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleBadge = (badgeId: string) => {
    setSelectedBadgeIds((prev) => {
      if (prev.includes(badgeId)) {
        return prev.filter((id) => id !== badgeId);
      }
      if (prev.length >= 4) {
        setToastMessage(tr.share.badgeLimitToast);
        return prev;
      }
      return [...prev, badgeId];
    });
  };

  const handleDownload = async () => {
    if (busyAction || !svgRef.current) return;
    setBusyAction('download');
    try {
      await downloadShareImage(svgRef.current, habit.name, ratio);
      setToastMessage(tr.share.savedToast);
    } catch (err) {
      setToastMessage(getShareExportErrorMessage(err, lang, 'save'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (busyAction || !svgRef.current) return;
    setBusyAction('share');
    try {
      await shareHabitImage(svgRef.current, habit.name, ratio);
    } catch (err) {
      setToastMessage(getShareExportErrorMessage(err, lang, 'share'));
    } finally {
      setBusyAction(null);
    }
  };

  const tabs: readonly { key: ShareTabKey; label: string }[] = [
    { key: 'bg', label: tr.share.tabs.bg },
    { key: 'card', label: tr.share.tabs.card },
    { key: 'data', label: tr.share.tabs.data },
    { key: 'badge', label: tr.share.tabs.badge },
  ];

  return (
    <IonModal
      isOpen={isOpen}
      className="sw-share-modal"
      onDidDismiss={onClose}
    >
      <div className="sw-share-page">
        <header className="sw-share-header">
          <button
            type="button"
            className="sw-share-close-btn"
            aria-label={tr.share.closeAria}
            onClick={onClose}
          >
            <IonIcon icon={closeOutline} aria-hidden="true" />
          </button>
          <span className="sw-share-title">{tr.share.title}</span>
          <span aria-hidden="true" />
        </header>

        <div ref={stageRef} className="sw-share-stage">
          {placement.isDense && (
            <div className="sw-share-hint" role="status">
              {tr.share.denseHint}
            </div>
          )}
          <div className="sw-share-preview-frame" style={previewStyle}>
            <ShareImage
              habit={habit}
              today={today}
              lang={lang}
              bgKey={bgKey}
              theme={cardTheme}
              ratio={ratio}
              rangeWeeks={rangeWeeks}
              enabledData={enabledData}
              selectedBadgeIds={selectedBadgeIds}
              svgRef={svgRef}
            />
          </div>
        </div>

        <section className="sw-share-sheet">
          <div className="sw-share-tabs" role="tablist" aria-label={tr.share.tabsAria}>
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                className="sw-share-tab-btn"
                aria-selected={tab === item.key}
                onClick={() => setTab(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div ref={panelRef} className="sw-share-panel">
            {tab === 'bg' && (
              <div className="sw-share-swatches">
                {bgThumbnails.map((item) => {
                  const selected = bgKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className="sw-share-swatch"
                      aria-pressed={selected}
                      aria-label={tr.share.bgAria(tr.share.backgrounds[item.key])}
                      onClick={() => setBgKey(item.key)}
                    >
                      <span className="sw-share-swatch-box">
                        <svg
                          viewBox={`0 0 ${SHARE_CANVAS_WIDTH} ${THUMB_HEIGHT}`}
                          preserveAspectRatio="xMidYMid slice"
                          aria-hidden="true"
                          dangerouslySetInnerHTML={{ __html: item.markup }}
                        />
                      </span>
                      <span className="sw-share-swatch-label">
                        {tr.share.backgroundShort[item.key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'card' && (
              <div className="sw-share-card-opts">
                <div className="sw-share-opt-row">
                  <span className="sw-share-opt-label">{tr.share.themeLabel}</span>
                  <div className="sw-share-seg">
                    <button
                      type="button"
                      className="sw-share-seg-btn"
                      aria-pressed={cardTheme === 'dark'}
                      onClick={() => setCardTheme('dark')}
                    >
                      {tr.share.themeDark}
                    </button>
                    <button
                      type="button"
                      className="sw-share-seg-btn"
                      aria-pressed={cardTheme === 'light'}
                      onClick={() => setCardTheme('light')}
                    >
                      {tr.share.themeLight}
                    </button>
                  </div>
                </div>

                <div className="sw-share-opt-row">
                  <span className="sw-share-opt-label">{tr.share.ratioLabel}</span>
                  <div className="sw-share-seg">
                    <button
                      type="button"
                      className="sw-share-seg-btn"
                      aria-pressed={ratio === '9:16'}
                      onClick={() => setRatio('9:16')}
                    >
                      <span
                        className="sw-share-ratio-shape"
                        style={{ width: 10, height: 18 }}
                        aria-hidden="true"
                      />
                      {tr.share.ratioStory}
                    </button>
                    <button
                      type="button"
                      className="sw-share-seg-btn"
                      aria-pressed={ratio === '4:5'}
                      onClick={() => setRatio('4:5')}
                    >
                      <span
                        className="sw-share-ratio-shape"
                        style={{ width: 14, height: 17 }}
                        aria-hidden="true"
                      />
                      {tr.share.ratioPost}
                    </button>
                    <button
                      type="button"
                      className="sw-share-seg-btn"
                      aria-pressed={ratio === '1:1'}
                      onClick={() => setRatio('1:1')}
                    >
                      <span
                        className="sw-share-ratio-shape"
                        style={{ width: 15, height: 15 }}
                        aria-hidden="true"
                      />
                      {tr.share.ratioSquare}
                    </button>
                  </div>
                </div>

                <div className="sw-share-opt-row">
                  <span className="sw-share-opt-label">{tr.share.rangeLabel}</span>
                  <div className="sw-share-seg">
                    {(
                      [
                        [13, tr.share.range3m],
                        [26, tr.share.range6m],
                        [52, tr.share.range12m],
                      ] as readonly [ShareRangeWeeks, string][]
                    ).map(([weeks, label]) => (
                      <button
                        key={weeks}
                        type="button"
                        className="sw-share-seg-btn"
                        aria-pressed={rangeWeeks === weeks}
                        onClick={() => setRangeWeeks(weeks)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'data' && (
              <div className="sw-share-data-grid">
                {DATA_TOGGLE_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className="sw-share-data-tog"
                    aria-pressed={enabledData[key]}
                    onClick={() => handleToggleData(key)}
                  >
                    {tr.share.dataToggles[key]}
                  </button>
                ))}
              </div>
            )}

            {tab === 'badge' && (
              achievedBadges.length === 0 ? (
                <p className="sw-share-badge-empty">{tr.share.badgeEmpty}</p>
              ) : (
                <>
                  <div className="sw-share-badge-count">
                    {tr.share.badgeCount(selectedBadgeIds.length)}
                  </div>
                  <div className="sw-share-swatches">
                    {achievedBadges.map((badge) => {
                      const selected = selectedBadgeIds.includes(badge.id);
                      const art =
                        MILESTONE_BADGE_MAP[badge.id] ?? MILESTONE_BADGE_MAP.rep_1;
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          className="sw-share-badge-item"
                          aria-pressed={selected}
                          onClick={() => handleToggleBadge(badge.id)}
                        >
                          <svg viewBox="0 0 64 72" aria-hidden="true">
                            <path
                              d={HEX_PATH}
                              fill={art.bg}
                              stroke="#F5B400"
                              strokeWidth={3}
                            />
                            {art.renderArt()}
                          </svg>
                          <span>{badge.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )
            )}
          </div>

          <div className="sw-share-actions">
            <button
              type="button"
              className="sw-share-btn sw-share-btn-outline"
              disabled={busyAction !== null}
              onClick={() => void handleDownload()}
            >
              {busyAction === 'download' ? (
                <IonSpinner name="crescent" className="sw-share-spinner" />
              ) : (
                tr.share.download
              )}
            </button>
            <button
              type="button"
              className="sw-share-btn sw-share-btn-primary"
              disabled={busyAction !== null}
              onClick={() => void handleShare()}
            >
              {busyAction === 'share' ? (
                <IonSpinner name="crescent" className="sw-share-spinner" />
              ) : (
                tr.share.shareAction
              )}
            </button>
          </div>
        </section>
      </div>

      <IonToast
        isOpen={toastMessage !== null}
        message={toastMessage ?? ''}
        duration={2200}
        onDidDismiss={() => setToastMessage(null)}
      />
    </IonModal>
  );
};

export default ShareModal;
