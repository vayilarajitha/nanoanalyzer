import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import { COLORS, CHART_PALETTE } from '../constants/theme';

// 1. Line + Area Chart matching Chart.js renderUptakeSizeChart (assets/js/charts.js)
export function UptakeLineChart({ points = [] }) {
  const data = Array.isArray(points) ? points : [];
  if (data.length === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={styles.emptyText}>No analysis data available</Text>
      </View>
    );
  }
  const isSinglePoint = data.length === 1;

  const width = 310;
  const height = 190;
  const padL = 32;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const coords = data.map((pt, idx) => {
    const x =
      data.length === 1
        ? padL + plotW / 2
        : padL + (idx / (data.length - 1)) * plotW;
    const val = Math.max(0, Math.min(100, Number(pt.value ?? pt.uptake ?? 0)));
    const y = padT + plotH - (val / 100) * plotH;
    return { x, y, label: pt.label || `${pt.size_nm || pt.size} nm`, val };
  });

  // Smooth polyline / curve path
  let linePath = '';
  let areaPath = '';
  if (coords.length > 0) {
    linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const cx = (prev.x + curr.x) / 2;
      linePath += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    areaPath = `${linePath} L ${coords[coords.length - 1].x} ${padT + plotH} L ${coords[0].x} ${padT + plotH} Z`;
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.legendTop}>
        <View style={styles.legendBoxCyan} />
        <Text style={styles.legendLabel}>Cellular Uptake Efficiency (%)</Text>
      </View>

      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0, 20, 40, 60, 80, 100].map((tick) => {
          const y = padT + plotH - (tick / 100) * plotH;
          return (
            <React.Fragment key={tick}>
              <Line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
              <SvgText
                x={padL - 6}
                y={y + 3}
                fill="#cbd5e1"
                fontSize="9"
                textAnchor="end"
              >
                {tick}
              </SvgText>
            </React.Fragment>
          );
        })}

        {coords.length > 1 && (
          <Path d={areaPath} fill="rgba(6, 182, 212, 0.15)" />
        )}
        {coords.length > 1 && (
          <Path d={linePath} fill="none" stroke="#06b6d4" strokeWidth="3" />
        )}

        {coords.map((c, idx) => (
          <React.Fragment key={idx}>
            <Circle
              cx={c.x}
              cy={c.y}
              r={coords.length === 1 ? 8 : 5}
              fill="#6366f1"
              stroke="#06b6d4"
              strokeWidth="2"
            />
            {(coords.length <= 6 || idx % 2 === 0 || idx === coords.length - 1) && (
              <SvgText
                x={c.x}
                y={height - 8}
                fill="#cbd5e1"
                fontSize="9"
                textAnchor="middle"
              >
                {c.label}
              </SvgText>
            )}
          </React.Fragment>
        ))}
      </Svg>

      {isSinglePoint && (
        <View style={styles.noteRow}>
          <Text style={styles.noteText}>Only one analysis point available</Text>
        </View>
      )}
    </View>
  );
}

// 2. Doughnut Chart matching Chart.js renderMaterialDistChart (cutout 70%)
function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export function MaterialDoughnutChart({ items = [] }) {
  if (!items || items.length === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={styles.emptyText}>No data available</Text>
      </View>
    );
  }
  const total = items.reduce((s, x) => s + (x.count || 0), 0) || 1;
  const size = 164;
  const cx = size / 2;
  const cy = size / 2;
  const r = 60;
  const strokeW = 24;

  let currentAngle = 0;
  const segments = items.map((item, idx) => {
    const frac = (item.count || 0) / total;
    const sweep = frac * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    return {
      ...item,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
      startAngle,
      endAngle,
      isFull: sweep >= 359.9,
      d: sweep > 0 && sweep < 359.9 ? describeArc(cx, cy, r, startAngle, endAngle) : '',
    };
  });

  return (
    <View style={styles.doughnutWrap}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeW}
        />
        {segments.map((seg, i) =>
          seg.isFull ? (
            <Circle
              key={seg.name || i}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeW}
            />
          ) : seg.d ? (
            <Path
              key={seg.name || i}
              d={seg.d}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeW}
            />
          ) : null
        )}
      </Svg>

      <View style={styles.swatchList}>
        {segments.map((seg) => (
          <View key={seg.name} style={styles.swatchItem}>
            <View style={[styles.swatchRect, { backgroundColor: seg.color }]} />
            <Text style={styles.swatchText} numberOfLines={1}>
              {seg.name}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// 3. Vertical Bar Chart matching Chart.js toxicityChart & cellLineChart
export function VerticalBarChart({
  data = [],
  legendLabel,
  fillColor,
  borderColor,
  maxVal = 100,
}) {
  if (!data || data.length === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={styles.emptyText}>No data available</Text>
      </View>
    );
  }
  const width = 310;
  const height = 185;
  const padL = 30;
  const padR = 12;
  const padT = 14;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const count = Math.max(1, data.length);
  const slotW = plotW / count;
  const barW = Math.min(34, slotW * 0.58);

  return (
    <View style={styles.wrap}>
      <View style={styles.legendTop}>
        <View style={[styles.swatchRect, { backgroundColor: fillColor, borderColor, borderWidth: 1 }]} />
        <Text style={styles.legendLabel}>{legendLabel}</Text>
      </View>

      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0, 25, 50, 75, 100].map((pct) => {
          const valTick = Math.round((pct / 100) * maxVal);
          const y = padT + plotH - (pct / 100) * plotH;
          return (
            <React.Fragment key={pct}>
              <Line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
              <SvgText x={padL - 5} y={y + 3} fill="#cbd5e1" fontSize="9" textAnchor="end">
                {valTick}
              </SvgText>
            </React.Fragment>
          );
        })}

        {data.map((d, idx) => {
          const val = Math.max(0, Math.min(maxVal, Number(d.value || 0)));
          const barH = (val / maxVal) * plotH;
          const x = padL + idx * slotW + (slotW - barW) / 2;
          const y = padT + plotH - barH;
          const shortLabel = (d.label || '').replace('Cancer ', '').split(' ')[0];
          return (
            <React.Fragment key={d.label || idx}>
              <Rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(3, barH)}
                rx={5}
                fill={fillColor}
                stroke={borderColor}
                strokeWidth="1"
              />
              <SvgText
                x={x + barW / 2}
                y={height - 10}
                fill="#cbd5e1"
                fontSize="8.5"
                textAnchor="middle"
              >
                {shortLabel}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  legendTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 6 },
  legendBoxCyan: {
    width: 26,
    height: 10,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 2,
    borderColor: '#06b6d4',
  },
  legendLabel: { fontSize: 11, fontWeight: '600', color: '#e2e8f0' },
  doughnutWrap: { alignItems: 'center', paddingTop: 6 },
  swatchList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
  },
  swatchItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatchRect: { width: 22, height: 10, borderRadius: 2 },
  swatchText: { fontSize: 11, fontWeight: '500', color: '#e2e8f0' },
  emptyChart: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  noteRow: {
    alignItems: 'center',
    marginTop: 6,
  },
  noteText: {
    color: COLORS.cyan,
    fontSize: 12,
    fontWeight: '500',
  },
});
