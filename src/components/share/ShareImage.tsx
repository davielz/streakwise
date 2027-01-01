import React, { useId, useMemo } from 'react';
import streakwiseLogoInline from '../../../assets/logo/streakwise.svg?inline';
import {
  HABIT_COLOR_MAP,
  getContrastIconColor,
  getHabitIconSrc,
} from '../../constants/habitOptions';
import { t, type Lang } from '../../i18n';
import { buildHeatmapGrid } from '../../services/heatmap';
import { ALL_MILESTONES } from '../../services/milestones';
import {
  SHARE_BACKGROUNDS,
  type ShareBgKey,
} from '../../services/shareBackgrounds';
import {
  SHARE_CANVAS_WIDTH,
  SHARE_CARD_INNER_WIDTH,
  SHARE_CARD_PADDING,
  SHARE_CARD_PALETTES,
  SHARE_CARD_RADIUS,
  SHARE_CARD_WIDTH,
  SHARE_FONT_FAMILY,
  SHARE_HEADER_ICON_RADIUS,
  SHARE_HEADER_ICON_SIZE,
  SHARE_HEADER_NAME_MAX_WIDTH,
  SHARE_HEATMAP_DAY_COL_WIDTH,
  SHARE_HEATMAP_MONTH_ROW_HEIGHT,
  SHARE_HEATMAP_STRIP_GAP,
  SHARE_RATIO_HEIGHTS,
  SHARE_RULE_HEIGHT,
  SHARE_STATS_ORDER,
  SHARE_STAT_ROW_HEIGHT,
  SHARE_WATERMARK_RADIUS,
  SHARE_WATERMARK_SIZE,
  computeDaysActive,
  computeHeatmapCellMetrics,
  computeShareCardDimensions,
  computeShareCardPlacement,
  computeShareDateRangeStart,
  convertIoniconToExportSvg,
  filterShareMonthLabels,
  computeCurrentMonthCompletedDays,
  getReadableHeatmapAccent,
  getShareHeatmapLevelFill,
  getShareHeatmapStrips,
  getShareStatsColumns,
  sanitizeSvgId,
  sortShareBadgeIds,
  truncateTextToWidth,
  type ShareCardTheme,
  type ShareDataToggleKey,
  type ShareRangeWeeks,
  type ShareRatioKey,
  type ShareStatKey,
} from '../../services/shareLayout';
import { calculateHabitStats, formatSuccessRate } from '../../services/stats';
import type { HabitWithMeta } from '../../types/habit';
import { formatDateRange } from '../../utils/date';
import { formatNumber } from '../../services/goals';
import { HEX_PATH, MILESTONE_BADGE_MAP } from '../MilestoneBadge';

export interface ShareImageProps {
  habit: HabitWithMeta;
  today: string;
  lang: Lang;
  bgKey: ShareBgKey;
  theme: ShareCardTheme;
  ratio: ShareRatioKey;
  rangeWeeks: ShareRangeWeeks;
  enabledData: Readonly<Record<ShareDataToggleKey, boolean>>;
  selectedBadgeIds: readonly string[];
  svgRef?: React.Ref<SVGSVGElement>;
}

const ShareImage: React.FC<ShareImageProps> = ({
  habit,
  today,
  lang,
  bgKey,
  theme,
  ratio,
  rangeWeeks,
  enabledData,
  selectedBadgeIds,
  svgRef,
}) => {
  const rawReactId = useId();
  const uid = sanitizeSvgId(rawReactId);
  const dict = t(lang);
  const shareDict = dict.share;
  const canvasH = SHARE_RATIO_HEIGHTS[ratio];
  const palette = SHARE_CARD_PALETTES[theme];
  const colorOption = HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange;
  const habitHex = colorOption.hex;
  const heatmapAccent = getReadableHeatmapAccent(habitHex, theme);
  const iconContrastHex = getContrastIconColor(habitHex);
  const bgDef = SHARE_BACKGROUNDS[bgKey];

  const stats = useMemo(
    () =>
      calculateHabitStats({
        startDate: habit.startDate,
        checkIns: habit.checkIns,
        checkInValues: habit.checkInValues,
        goalHistory: habit.goalHistory,
        frequencyHistory: habit.frequencyHistory,
        pauses: habit.pauses,
        today,
      }),
    [habit, today],
  );

  const strips = useMemo(() => {
    return getShareHeatmapStrips(today, rangeWeeks).map((spec) => {
      const grid = buildHeatmapGrid({
        rangeStart: spec.rangeStart,
        rangeEnd: spec.rangeEnd,
        habitStartDate: habit.startDate,
        today,
        checkIns: habit.checkIns,
        checkInValues: habit.checkInValues,
        goalHistory: habit.goalHistory,
        lang,
      });
      const metrics = computeHeatmapCellMetrics(spec.cols);
      const labels = filterShareMonthLabels(grid.monthLabels, spec.cols);
      return { spec, grid, metrics, labels };
    });
  }, [habit, today, rangeWeeks, lang]);

  const activeStats = useMemo(() => {
    const monthCount = computeCurrentMonthCompletedDays(habit, today);
    const daysActive = computeDaysActive(habit.startDate, today);

    const map: Record<ShareStatKey, { label: string; value: string; unit?: string }> = {
      total: {
        label: shareDict.stats.total,
        value: formatNumber(stats.totalRepetitions, lang),
      },
      cur: {
        label: shareDict.stats.cur,
        value: formatNumber(stats.currentStreak, lang),
        unit: lang === 'en' && stats.currentStreak === 1 ? 'day' : shareDict.unitDays,
      },
      best: {
        label: shareDict.stats.best,
        value: formatNumber(stats.bestStreak, lang),
        unit: lang === 'en' && stats.bestStreak === 1 ? 'day' : shareDict.unitDays,
      },
      rate: {
        label: shareDict.stats.rate,
        value: formatSuccessRate(stats.successRate),
      },
      month: {
        label: shareDict.stats.month,
        value: formatNumber(monthCount, lang),
        unit: lang === 'en' && monthCount === 1 ? 'day' : shareDict.unitDays,
      },
      age: {
        label: shareDict.stats.age,
        value: formatNumber(daysActive, lang),
      },
    };

    return SHARE_STATS_ORDER.filter((key) => enabledData[key]).map((key) => ({
      key,
      ...map[key],
    }));
  }, [habit, today, lang, stats, shareDict, enabledData]);

  const badges = useMemo(() => {
    const orderedIds = sortShareBadgeIds(selectedBadgeIds);
    return orderedIds
      .map((id) => ALL_MILESTONES.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [selectedBadgeIds]);

  const showName = enabledData.name;
  const showDate = enabledData.date;
  const showHeader = showName || showDate;

  const dims = computeShareCardDimensions({
    showHeader,
    rangeWeeks,
    statsCount: activeStats.length,
    badgesCount: badges.length,
  });

  const placement = computeShareCardPlacement(dims.height, canvasH);

  const bgMarkup = useMemo(
    () => bgDef.draw(canvasH, `${uid}bg`, habitHex, false),
    [bgDef, canvasH, uid, habitHex],
  );

  const convertedIcon = useMemo(
    () => convertIoniconToExportSvg(getHabitIconSrc(habit.icon), iconContrastHex),
    [habit.icon, iconContrastHex],
  );

  const truncatedName = useMemo(
    () =>
      truncateTextToWidth(
        habit.name,
        SHARE_HEADER_NAME_MAX_WIDTH,
        `800 52px ${SHARE_FONT_FAMILY}`,
      ),
    [habit.name],
  );

  const dateRangeStart = computeShareDateRangeStart(
    strips[0]?.spec.rangeStart ?? today,
    habit.startDate,
    today,
  );
  const dateRangeLabel = formatDateRange(dateRangeStart, today, lang);

  const dayRows: readonly [string, number][] = [
    [dict.date.daysShort[0], 0],
    [dict.date.daysShort[2], 2],
    [dict.date.daysShort[4], 4],
    [dict.date.daysShort[6], 6],
  ];

  const statCols = getShareStatsColumns(activeStats.length);
  const statColWidth = statCols > 0 ? SHARE_CARD_INNER_WIDTH / statCols : SHARE_CARD_INNER_WIDTH;

  const shadowFilterId = `${uid}sh`;
  const noiseFilterId = `${uid}nz`;
  const logoClipId = `${uid}lg`;
  const iconBoxSize = SHARE_HEADER_ICON_SIZE;
  const iconGlyphSize = 56;
  const iconGlyphOffset = (iconBoxSize - iconGlyphSize) / 2;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${SHARE_CANVAS_WIDTH} ${canvasH}`}
      role="img"
      aria-label={shareDict.previewAria}
      fontFamily={SHARE_FONT_FAMILY}
    >
      <defs>
        <filter id={shadowFilterId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="26" stdDeviation="30" floodOpacity="0.34" />
        </filter>
        <filter id={noiseFilterId} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={2} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <clipPath id={logoClipId}>
          <rect
            x={placement.watermarkX}
            y={placement.watermarkY}
            width={SHARE_WATERMARK_SIZE}
            height={SHARE_WATERMARK_SIZE}
            rx={SHARE_WATERMARK_RADIUS}
          />
        </clipPath>
      </defs>

      {/* Lapisan 1: Latar */}
      <g dangerouslySetInnerHTML={{ __html: bgMarkup }} />

      {/* Lapisan 2: Butiran halus */}
      <rect
        width={SHARE_CANVAS_WIDTH}
        height={canvasH}
        filter={`url(#${noiseFilterId})`}
        opacity={0.07}
      />

      {/* Lapisan 3: Card */}
      <g
        transform={`translate(${placement.x} ${placement.y}) scale(${placement.scale})`}
      >
        <rect
          width={SHARE_CARD_WIDTH}
          height={dims.height}
          rx={SHARE_CARD_RADIUS}
          fill={palette.cardBg}
          filter={`url(#${shadowFilterId})`}
        />
        <rect
          x={1}
          y={1}
          width={SHARE_CARD_WIDTH - 2}
          height={dims.height - 2}
          rx={SHARE_CARD_RADIUS - 1}
          fill="none"
          stroke={palette.borderStroke}
          strokeOpacity={0.08}
          strokeWidth={2}
        />

        {/* Header */}
        {showHeader && (
          <g transform={`translate(${SHARE_CARD_PADDING} ${dims.headerY})`}>
            <rect
              width={iconBoxSize}
              height={iconBoxSize}
              rx={SHARE_HEADER_ICON_RADIUS}
              fill={habitHex}
            />
            <svg
              x={iconGlyphOffset}
              y={iconGlyphOffset}
              width={iconGlyphSize}
              height={iconGlyphSize}
              viewBox={convertedIcon.viewBox}
            >
              <g
                fill={convertedIcon.wrapperFill}
                stroke={convertedIcon.wrapperStroke}
                strokeWidth="0"
                dangerouslySetInnerHTML={{ __html: convertedIcon.innerMarkup }}
              />
            </svg>
            {showName && (
              <text
                x={132}
                y={showDate ? 48 : 70}
                fontSize={52}
                fontWeight={800}
                fill={palette.ink}
                fontFamily={SHARE_FONT_FAMILY}
              >
                {truncatedName}
              </text>
            )}
            {showDate && (
              <text
                x={132}
                y={showName ? 94 : 65}
                fontSize={30}
                fontWeight={500}
                fill={palette.mute}
                fontFamily={SHARE_FONT_FAMILY}
              >
                {dateRangeLabel}
              </text>
            )}
          </g>
        )}

        {/* Heatmap */}
        {strips.map((strip, stripIdx) => {
          const stripY =
            dims.heatmapY +
            stripIdx * (dims.stripHeight + SHARE_HEATMAP_STRIP_GAP);
          const gridX = SHARE_CARD_PADDING + SHARE_HEATMAP_DAY_COL_WIDTH;
          const cellsY = stripY + SHARE_HEATMAP_MONTH_ROW_HEIGHT;
          const { pitch, size, radius } = strip.metrics;

          return (
            <g key={strip.spec.rangeStart}>
              {strip.labels.map((m) => (
                <text
                  key={`${m.label}-${m.col}`}
                  x={gridX + m.col * pitch}
                  y={stripY + 24}
                  fontSize={26}
                  fill={palette.mute}
                  fontFamily={SHARE_FONT_FAMILY}
                >
                  {m.label}
                </text>
              ))}

              {dayRows.map(([label, rowIdx]) => (
                <text
                  key={label}
                  x={SHARE_CARD_PADDING}
                  y={cellsY + rowIdx * pitch + size / 2 + 9}
                  fontSize={26}
                  fill={palette.mute}
                  fontFamily={SHARE_FONT_FAMILY}
                >
                  {label}
                </text>
              ))}

              {strip.grid.cells.map((cell) => {
                if (cell.state === 'future' || cell.state === 'outside') {
                  return null;
                }
                const isPreStart = cell.state === 'pre-start';
                const fill = isPreStart
                  ? palette.empty
                  : getShareHeatmapLevelFill(
                      cell.level,
                      heatmapAccent,
                      palette.empty,
                    );
                return (
                  <rect
                    key={cell.date}
                    x={gridX + cell.col * pitch}
                    y={cellsY + cell.row * pitch}
                    width={size}
                    height={size}
                    rx={radius}
                    fill={fill}
                    opacity={isPreStart ? 0.45 : 1}
                  />
                );
              })}
            </g>
          );
        })}

        {/* Statistik */}
        {dims.statsRuleY !== null && dims.statsY !== null && (
          <>
            <rect
              x={SHARE_CARD_PADDING}
              y={dims.statsRuleY}
              width={SHARE_CARD_INNER_WIDTH}
              height={SHARE_RULE_HEIGHT}
              fill={palette.line}
            />
            {activeStats.map((stat, idx) => {
              const col = idx % statCols;
              const row = Math.floor(idx / statCols);
              const x = SHARE_CARD_PADDING + col * statColWidth;
              const y = dims.statsY! + row * SHARE_STAT_ROW_HEIGHT;
              return (
                <g key={stat.key}>
                  <text
                    x={x}
                    y={y + 58}
                    fontSize={76}
                    fontWeight={800}
                    letterSpacing={-1}
                    fill={palette.ink}
                    fontFamily={SHARE_FONT_FAMILY}
                  >
                    {stat.value}
                    {stat.unit && (
                      <tspan
                        fontSize={30}
                        fontWeight={500}
                        fill={palette.mute}
                        dx={8}
                      >
                        {stat.unit}
                      </tspan>
                    )}
                  </text>
                  <text
                    x={x}
                    y={y + 106}
                    fontSize={30}
                    fill={palette.mute}
                    fontFamily={SHARE_FONT_FAMILY}
                  >
                    {stat.label}
                  </text>
                </g>
              );
            })}
          </>
        )}

        {/* Milestone */}
        {dims.badgesRuleY !== null && dims.badgesY !== null && (
          <>
            <rect
              x={SHARE_CARD_PADDING}
              y={dims.badgesRuleY}
              width={SHARE_CARD_INNER_WIDTH}
              height={SHARE_RULE_HEIGHT}
              fill={palette.line}
            />
            {badges.map((badge, idx) => {
              const x =
                SHARE_CARD_PADDING + idx * (SHARE_CARD_INNER_WIDTH / 4);
              const art =
                MILESTONE_BADGE_MAP[badge.id] ?? MILESTONE_BADGE_MAP.rep_1;
              return (
                <g key={badge.id}>
                  <g transform={`translate(${x - 8} ${dims.badgesY!}) scale(2)`}>
                    <path
                      d={HEX_PATH}
                      fill={art.bg}
                      stroke="#F5B400"
                      strokeWidth={3}
                    />
                    {art.renderArt()}
                  </g>
                  <text
                    x={x}
                    y={dims.badgesY! + 184}
                    fontSize={28}
                    fontWeight={700}
                    fill={palette.ink}
                    fontFamily={SHARE_FONT_FAMILY}
                  >
                    {badge.name}
                  </text>
                </g>
              );
            })}
          </>
        )}
      </g>

      {/* Lapisan 4: Watermark */}
      <g>
        <image
          href={streakwiseLogoInline}
          x={placement.watermarkX}
          y={placement.watermarkY}
          width={SHARE_WATERMARK_SIZE}
          height={SHARE_WATERMARK_SIZE}
          clipPath={`url(#${logoClipId})`}
          preserveAspectRatio="xMidYMid slice"
        />
        <text
          x={placement.watermarkX + 96}
          y={placement.watermarkY + 53}
          fontSize={44}
          fontWeight={800}
          fill={bgDef.watermarkColor}
          stroke="#000000"
          strokeOpacity={0.18}
          strokeWidth={3}
          paintOrder="stroke"
          fontFamily={SHARE_FONT_FAMILY}
        >
          Streakwise
        </text>
      </g>
    </svg>
  );
};

export default ShareImage;
