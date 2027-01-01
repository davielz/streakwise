import React, { useEffect, useMemo, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonLabel,
  IonPage,
  IonSegment,
  IonSegmentButton,
  useIonViewDidEnter,
} from '@ionic/react';
import { arrowForwardOutline } from 'ionicons/icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppHeader from '../components/AppHeader';
import CombinedHeatmap from '../components/CombinedHeatmap';
import MilestoneBadge from '../components/MilestoneBadge';
import {
  MountainStatIcon,
  ProgressRingIcon,
  SunPeakIcon,
} from '../components/StatIcons';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import { useLang, useT } from '../i18n';
import { useAnimatedNumber, useReducedMotion } from '../services/motion';
import {
  calculateProgressSummary,
  getAchievedMilestones,
  type ProgressPeriod,
} from '../services/progress';
import { formatSuccessRate } from '../services/stats';
import { useHabitStore } from '../store/useHabitStore';
import { formatReadableLocalDate } from '../utils/date';

const STAT_ANIM_MS = 700;

interface ProgressSummaryCardsProps {
  completed: number;
  successRate: number | null;
  perfectDays: number;
  animKey: string;
}

const ProgressSummaryCards: React.FC<ProgressSummaryCardsProps> = ({
  completed,
  successRate,
  perfectDays,
  animKey,
}) => {
  const tr = useT();
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(reducedMotion);

  const animatedCompleted = useAnimatedNumber(completed, STAT_ANIM_MS, 0);
  const animatedRate = useAnimatedNumber(successRate ?? 0, STAT_ANIM_MS, 0);
  const animatedPerfect = useAnimatedNumber(perfectDays, STAT_ANIM_MS, 0);

  useEffect(() => {
    if (reducedMotion) {
      setReady(true);
      return;
    }
    setReady(false);
    const rafId = window.requestAnimationFrame(() => {
      setReady(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [animKey, reducedMotion]);

  const hasRate = successRate !== null;
  const ringPercent = hasRate && ready ? (successRate ?? 0) : 0;

  return (
    <section
      key={animKey}
      className="sw-progress-summary-grid"
      aria-label={tr.progress.summaryAria}
    >
      <div className="sw-stat-box">
        <MountainStatIcon className="sw-progress-stat-icon" />
        <span className="sw-stat-value sw-stat-num">{animatedCompleted}</span>
        <span className="sw-stat-label">{tr.heatmap.done}</span>
      </div>
      <div className="sw-stat-box">
        <ProgressRingIcon percent={ringPercent} className="sw-progress-stat-icon" />
        <span className="sw-stat-value sw-stat-num">
          {hasRate ? formatSuccessRate(animatedRate) : '–'}
        </span>
        <span className="sw-stat-label">{tr.progress.successLabel}</span>
      </div>
      <div className="sw-stat-box">
        <SunPeakIcon className="sw-progress-stat-icon" />
        <span className="sw-stat-value sw-stat-highlight sw-stat-num">
          {animatedPerfect}
        </span>
        <span className="sw-stat-label">{tr.stats.perfectDays}</span>
      </div>
    </section>
  );
};

const ProgressPage: React.FC = () => {
  const lang = useLang();
  const tr = useT();
  const habits = useHabitStore((s) => s.habits);
  const today = useHabitStore((s) => s.today);
  const reducedMotion = useReducedMotion();
  const [period, setPeriod] = useState<ProgressPeriod>('week');
  const [enterKey, setEnterKey] = useState(1);
  const [barsReady, setBarsReady] = useState(reducedMotion);

  useIonViewDidEnter(() => {
    setEnterKey((n) => n + 1);
  });

  const periodAnimKey = `${enterKey}-${period}`;

  useEffect(() => {
    if (reducedMotion) {
      setBarsReady(true);
      return;
    }
    setBarsReady(false);
    const rafId = window.requestAnimationFrame(() => {
      setBarsReady(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [periodAnimKey, reducedMotion]);

  const summary = useMemo(
    () => calculateProgressSummary(habits, period, today, lang),
    [habits, period, today, lang],
  );
  const periodTitle: Record<ProgressPeriod, string> = {
    week: tr.progress.periodThisWeek,
    month: tr.progress.periodThisMonth,
    year: tr.progress.periodThisYear,
  };

  const latestMilestones = useMemo(
    () => getAchievedMilestones(habits, today).slice(0, 4),
    [habits, today],
  );

  return (
    <IonPage>
      <AppHeader />
      <IonContent fullscreen>
        {!summary.hasAnyCheckIn ? (
          <div key={enterKey} className="sw-empty-state sw-empty-reveal">
            <SunPeakIcon className="sw-progress-empty-icon" />
            <h1 className="sw-empty-title">{tr.nav.progress}</h1>
            <p className="sw-empty-subtitle">
              {tr.progress.emptySubtitle}
            </p>
          </div>
        ) : (
          <div className="sw-progress-body">
            {/* 1. Pilihan waktu */}
            <IonSegment
              value={period}
              onIonChange={(e) => {
                const value = e.detail.value as ProgressPeriod | undefined;
                if (value === 'week' || value === 'month' || value === 'year') {
                  setPeriod(value);
                }
              }}
            >
              <IonSegmentButton value="week">
                <IonLabel>{tr.progress.periodWeek}</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="month">
                <IonLabel>{tr.progress.periodMonth}</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="year">
                <IonLabel>{tr.progress.periodYear}</IonLabel>
              </IonSegmentButton>
            </IonSegment>

            {/* 2. Kartu ringkasan (re-animate saat masuk tab & ganti waktu) */}
            <ProgressSummaryCards
              key={periodAnimKey}
              completed={summary.completed}
              successRate={summary.successRate}
              perfectDays={summary.perfectDays}
              animKey={periodAnimKey}
            />

            {/* 3. Grafik batang (Recharts) */}
            <section className="sw-overview-section">
              <div className="sw-overview-heatmap-bar">
                <h2 className="sw-section-heading">
                  {tr.progress.activityTitle(periodTitle[period])}
                </h2>
              </div>
              <div className="sw-card-surface sw-chart-wrap">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    key={periodAnimKey}
                    data={summary.barData}
                    margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--sw-border)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: 'var(--sw-text-muted)', fontSize: 11 }}
                      axisLine={{ stroke: 'var(--sw-border)' }}
                      tickLine={false}
                      interval={period === 'month' ? 4 : 0}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: 'var(--sw-text-muted)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'color-mix(in oklab, var(--sw-primary) 12%, transparent)' }}
                      contentStyle={{
                        backgroundColor: 'var(--sw-card)',
                        borderColor: 'var(--sw-border)',
                        borderRadius: 12,
                        color: 'var(--sw-text)',
                        fontSize: 13,
                      }}
                      formatter={(val) => [
                        tr.progress.tooltipDone(val as number | string ?? 0),
                        tr.progress.tooltipCount,
                      ]}
                    />
                    <Bar
                      dataKey="value"
                      fill="var(--sw-primary)"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={!reducedMotion}
                      animationDuration={650}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* 4. Heatmap gabungan (gelombang hanya saat masuk tab, bukan ganti waktu) */}
            <section className="sw-overview-section">
              <h2 className="sw-section-heading">{tr.progress.combinedHeading}</h2>
              <div className="sw-card-surface">
                <CombinedHeatmap
                  habits={habits}
                  today={today}
                  scrollTrigger={enterKey}
                />
                <div className="sw-heatmap-legend" aria-hidden="true">
                  <span className="sw-caption">{tr.progress.legendLess}</span>
                  {[0, 1, 2, 3, 4].map((lvl) => (
                    <span
                      key={lvl}
                      className={`sw-legend-swatch sw-legend-lvl-${lvl}`}
                    />
                  ))}
                  <span className="sw-caption">{tr.progress.legendMore}</span>
                </div>
              </div>
            </section>

            {/* 5. Peringkat habit */}
            <section className="sw-overview-section">
              <h2 className="sw-section-heading">{tr.progress.rankingHeading}</h2>
              <div className="sw-card-surface sw-ranking-list">
                {summary.rankings.map((item, idx) => {
                  const colorOption =
                    HABIT_COLOR_MAP[item.color] ?? HABIT_COLOR_MAP.orange;
                  const iconSrc = getHabitIconSrc(item.icon);
                  const barWidth = barsReady ? (item.successRate ?? 0) : 0;
                  const medalClass =
                    idx === 0
                      ? ' sw-medal-1'
                      : idx === 1
                        ? ' sw-medal-2'
                        : idx === 2
                          ? ' sw-medal-3'
                          : '';

                  return (
                    <div key={`${periodAnimKey}-${item.habitId}`} className="sw-ranking-row">
                      <span
                        className={`sw-ranking-pos${medalClass}`}
                        aria-label={tr.progress.rankingPosAria(idx + 1)}
                      >
                        {idx + 1}
                      </span>
                      <span
                        className="sw-ranking-icon"
                        style={{
                          backgroundColor: `color-mix(in oklab, ${colorOption.cssVar} 18%, transparent)`,
                          color: colorOption.cssVar,
                        }}
                        aria-hidden="true"
                      >
                        <IonIcon icon={iconSrc} />
                      </span>
                      <div className="sw-ranking-info">
                        <div className="sw-ranking-head">
                          <span className="sw-ranking-name">{item.name}</span>
                          <span className="sw-ranking-pct">
                            {formatSuccessRate(item.successRate)}
                          </span>
                        </div>
                        <div className="sw-milestone-progress">
                          <div
                            className="sw-milestone-progress-fill sw-bar-scale sw-ranking-bar-anim"
                            style={{
                              transform: `scaleX(${barWidth / 100})`,
                              backgroundColor: colorOption.cssVar,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 6. Milestone terbaru + Lihat semua (animasi hanya saat masuk tab) */}
            <section className="sw-overview-section">
              <div className="sw-overview-heatmap-bar">
                <h2 className="sw-section-heading">{tr.progress.recentMilestones}</h2>
                <IonButton
                  fill="clear"
                  size="small"
                  routerLink="/milestones"
                  routerDirection="forward"
                >
                  {tr.common.seeAll}
                  <IonIcon slot="end" icon={arrowForwardOutline} aria-hidden="true" />
                </IonButton>
              </div>
              <div key={enterKey} className="sw-card-surface sw-recent-milestones">
                {latestMilestones.length === 0 ? (
                  <p className="sw-caption">{tr.milestones.emptyPeriod}</p>
                ) : (
                  latestMilestones.map((item, idx) => (
                    <div
                      key={item.key}
                      className="sw-recent-milestone-row sw-milestone-pop"
                      style={{ animationDelay: `${idx * 60}ms` }}
                    >
                      <MilestoneBadge
                        badgeId={item.badgeId}
                        name={item.badgeName}
                        achieved
                        size="sm"
                        showLabel={false}
                      />
                      <div className="sw-habit-info">
                        <span className="sw-ranking-name">{item.badgeName}</span>
                        <span className="sw-caption">
                          {item.habitName}
                          {item.achievedDate
                            ? ` · ${formatReadableLocalDate(item.achievedDate, lang)}`
                            : ''}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default ProgressPage;
