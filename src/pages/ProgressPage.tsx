import React, { useMemo, useState } from 'react';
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
import {
  arrowForwardOutline,
  flameOutline,
  statsChartOutline,
  trophyOutline,
} from 'ionicons/icons';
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
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import {
  calculateProgressSummary,
  getAchievedMilestones,
  type ProgressPeriod,
} from '../services/progress';
import { formatSuccessRate } from '../services/stats';
import { useHabitStore } from '../store/useHabitStore';
import { formatReadableLocalDate } from '../utils/date';

const PERIOD_TITLE: Record<ProgressPeriod, string> = {
  week: 'Minggu ini',
  month: 'Bulan ini',
  year: 'Tahun ini',
};

const ProgressPage: React.FC = () => {
  const habits = useHabitStore((s) => s.habits);
  const today = useHabitStore((s) => s.today);
  const [period, setPeriod] = useState<ProgressPeriod>('week');
  const [heatmapScrollTrigger, setHeatmapScrollTrigger] = useState(0);

  useIonViewDidEnter(() => {
    setHeatmapScrollTrigger((n) => n + 1);
  });

  const summary = useMemo(
    () => calculateProgressSummary(habits, period, today),
    [habits, period, today],
  );

  const latestMilestones = useMemo(
    () => getAchievedMilestones(habits, today).slice(0, 4),
    [habits, today],
  );

  return (
    <IonPage>
      <AppHeader />
      <IonContent fullscreen>
        {!summary.hasAnyCheckIn ? (
          <div className="sw-empty-state">
            <IonIcon
              icon={statsChartOutline}
              className="sw-empty-icon"
              aria-hidden="true"
            />
            <h1 className="sw-empty-title">Progres</h1>
            <p className="sw-empty-subtitle">
              Check habit pertamamu untuk melihat progres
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
                <IonLabel>Minggu</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="month">
                <IonLabel>Bulan</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="year">
                <IonLabel>Tahun</IonLabel>
              </IonSegmentButton>
            </IonSegment>

            {/* 2. Kartu ringkasan */}
            <section className="sw-progress-summary-grid" aria-label="Ringkasan progres">
              <div className="sw-stat-box">
                <span className="sw-stat-value">{summary.completed}</span>
                <span className="sw-stat-label">Selesai</span>
              </div>
              <div className="sw-stat-box">
                <span className="sw-stat-value">
                  {formatSuccessRate(summary.successRate)}
                </span>
                <span className="sw-stat-label">Keberhasilan</span>
              </div>
              <div className="sw-stat-box">
                <span className="sw-stat-value sw-stat-highlight">
                  {summary.perfectDays}
                </span>
                <span className="sw-stat-label">Hari sempurna</span>
              </div>
            </section>

            {/* 3. Grafik batang (Recharts) */}
            <section className="sw-overview-section">
              <div className="sw-overview-heatmap-bar">
                <h2 className="sw-section-heading">Aktivitas {PERIOD_TITLE[period]}</h2>
              </div>
              <div className="sw-card-surface sw-chart-wrap">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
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
                      formatter={(val) => [`${val ?? 0} selesai`, 'Jumlah']}
                    />
                    <Bar
                      dataKey="value"
                      fill="var(--sw-primary)"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* 4. Heatmap gabungan */}
            <section className="sw-overview-section">
              <h2 className="sw-section-heading">Heatmap gabungan (12 bulan)</h2>
              <div className="sw-card-surface">
                <CombinedHeatmap
                  habits={habits}
                  today={today}
                  scrollTrigger={heatmapScrollTrigger}
                />
                <div className="sw-heatmap-legend" aria-hidden="true">
                  <span className="sw-caption">Sedikit</span>
                  {[0, 1, 2, 3, 4].map((lvl) => (
                    <span
                      key={lvl}
                      className={`sw-legend-swatch sw-legend-lvl-${lvl}`}
                    />
                  ))}
                  <span className="sw-caption">Banyak</span>
                </div>
              </div>
            </section>

            {/* 5. Peringkat habit */}
            <section className="sw-overview-section">
              <h2 className="sw-section-heading">Peringkat habit</h2>
              <div className="sw-card-surface sw-ranking-list">
                {summary.rankings.map((item, idx) => {
                  const colorOption =
                    HABIT_COLOR_MAP[item.color] ?? HABIT_COLOR_MAP.orange;
                  const iconSrc = getHabitIconSrc(item.icon);
                  const barWidth = item.successRate ?? 0;

                  return (
                    <div key={item.habitId} className="sw-ranking-row">
                      <span className="sw-ranking-pos">{idx + 1}</span>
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
                            className="sw-milestone-progress-fill"
                            style={{
                              width: `${barWidth}%`,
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

            {/* 6. Milestone terbaru + Lihat semua */}
            <section className="sw-overview-section">
              <div className="sw-overview-heatmap-bar">
                <h2 className="sw-section-heading">Milestone terbaru</h2>
                <IonButton
                  fill="clear"
                  size="small"
                  routerLink="/milestones"
                  routerDirection="forward"
                >
                  Lihat semua
                  <IonIcon slot="end" icon={arrowForwardOutline} aria-hidden="true" />
                </IonButton>
              </div>
              <div className="sw-card-surface sw-recent-milestones">
                {latestMilestones.length === 0 ? (
                  <p className="sw-caption">Belum ada milestone diraih.</p>
                ) : (
                  latestMilestones.map((item) => {
                    const colorOption =
                      HABIT_COLOR_MAP[item.habitColor] ?? HABIT_COLOR_MAP.orange;
                    return (
                      <div key={item.key} className="sw-recent-milestone-row">
                        <span
                          className="sw-milestone-icon"
                          style={{
                            backgroundColor: colorOption.cssVar,
                            color: '#17100E',
                          }}
                          aria-hidden="true"
                        >
                          <IonIcon
                            icon={
                              item.category === 'streak'
                                ? flameOutline
                                : trophyOutline
                            }
                          />
                        </span>
                        <div className="sw-habit-info">
                          <span className="sw-ranking-name">{item.badgeName}</span>
                          <span className="sw-caption">
                            {item.habitName}
                            {item.achievedDate
                              ? ` · ${formatReadableLocalDate(item.achievedDate)}`
                              : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })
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
