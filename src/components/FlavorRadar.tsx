import type { SensoryProfile } from '../data/roasteryData.ts';

const AXES: readonly { key: keyof SensoryProfile; label: string }[] = [
  { key: 'acidity', label: 'Acidity' },
  { key: 'sweetness', label: 'Sweet' },
  { key: 'body', label: 'Body' },
  { key: 'clarity', label: 'Clarity' },
  { key: 'finish', label: 'Finish' },
];

export function FlavorRadar({
  profile,
  size = 144,
  stroke = '#2a1210',
  fill = 'rgba(168, 130, 60, 0.28)',
  labelColor = '#6e5a52',
}: {
  profile: SensoryProfile;
  size?: number;
  stroke?: string;
  fill?: string;
  labelColor?: string;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.26;

  const pointAt = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    const r = (Math.max(0, Math.min(10, value)) / 10) * maxR;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const;
  };

  const dataPoly = AXES.map((a, i) => pointAt(i, profile[a.key]).join(',')).join(' ');
  const ringValues = [3.33, 6.66, 10];

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-34 -8 ${size + 68} ${size + 16}`}
      role="img"
      aria-label="Five-axis sensory flavor profile"
    >
      {ringValues.map((rv) => (
        <polygon
          key={rv}
          points={AXES.map((_, i) => pointAt(i, rv).join(',')).join(' ')}
          fill="none"
          stroke={stroke}
          strokeOpacity="0.16"
          strokeWidth="1"
        />
      ))}

      {AXES.map((a, i) => {
        const [x, y] = pointAt(i, 10);
        const [lx, ly] = pointAt(i, 12.2);
        const anchor = i === 0 ? 'middle' : i === 1 || i === 2 ? 'start' : 'end';
        return (
          <g key={a.key}>
            <line
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke={stroke}
              strokeOpacity="0.15"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly}
              textAnchor={anchor}
              dominantBaseline="central"
              fontSize="8.8"
              letterSpacing="0.06em"
              fill={labelColor}
              fontFamily="Jost, sans-serif"
            >
              {a.label.toUpperCase()}
            </text>
          </g>
        );
      })}

      <polygon points={dataPoly} fill={fill} stroke={stroke} strokeWidth="1.4" />
      {AXES.map((a, i) => {
        const [px, py] = pointAt(i, profile[a.key]);
        return <circle key={a.key} cx={px} cy={py} r="2.5" fill={stroke} />;
      })}
    </svg>
  );
}
