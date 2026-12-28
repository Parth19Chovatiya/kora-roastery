import { useMemo, useState } from 'react';
import { HOURLY_CROWD_SBR, ROAST_TELEMETRY, SIGNATURE_META } from '../data/roasteryData.ts';
import { SIGNATURES, type DrawerTabId, type SignatureItem } from '../data/signatures.ts';
import { useLiveFloor } from '../hooks/useLiveFloor.ts';
import { FlavorRadar } from './FlavorRadar.tsx';

type BrewPref = 'any' | 'pour-over' | 'espresso' | 'cold' | 'bakery';
type MoodPref = 'any' | 'bright' | 'rich' | 'comfort' | 'indulgent';

function formatMinSec(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function RoasteryLabSection({
  onJumpToSlide,
  onAddToBag,
  onOpenDrawer,
}: {
  onJumpToSlide: (idx: number) => void;
  onAddToBag: (item: SignatureItem, variant?: string) => void;
  onOpenDrawer: (tab: DrawerTabId) => void;
}) {
  const floor = useLiveFloor();
  const [brewPref, setBrewPref] = useState<BrewPref>('pour-over');
  const [moodPref, setMoodPref] = useState<MoodPref>('bright');
  const [selectedBatchCode, setSelectedBatchCode] = useState<string>(ROAST_TELEMETRY[0]!.batchCode);
  const [selectedHourIdx, setSelectedHourIdx] = useState<number>(8); // 4p sourdough drop default

  const recommended = useMemo(() => {
    let bestIdx = 0;
    let bestScore = -1;
    SIGNATURES.forEach((item, idx) => {
      const meta = SIGNATURE_META[item.id]!;
      let score = 0;
      if (brewPref === 'any' || meta.matchBrew === brewPref) score += 2;
      if (moodPref === 'any' || meta.matchMood === moodPref) score += 2;
      if (meta.matchBrew === brewPref && meta.matchMood === moodPref) score += 1;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });
    return { item: SIGNATURES[bestIdx]!, idx: bestIdx, meta: SIGNATURE_META[SIGNATURES[bestIdx]!.id]! };
  }, [brewPref, moodPref]);

  const activeRoast =
    ROAST_TELEMETRY.find((r) => r.batchCode === selectedBatchCode) ?? ROAST_TELEMETRY[0]!;

  // Build SVG path for Bean Temperature (70°C - 220°C) & RoR (0 - 22°C/min)
  const chartW = 460;
  const chartH = 170;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const btPoints = activeRoast.beanTempCurve
    .map((temp, i) => {
      const x = padL + (i / (activeRoast.beanTempCurve.length - 1)) * plotW;
      const y = padT + plotH - ((temp - 70) / 155) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const rorPoints = activeRoast.rorCurve
    .map((ror, i) => {
      const x = padL + (i / (activeRoast.rorCurve.length - 1)) * plotW;
      const y = padT + plotH - (Math.min(22, ror) / 22) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const fcFrac = Math.min(0.95, activeRoast.firstCrackSec / activeRoast.dropSec);
  const fcX = padL + fcFrac * plotW;
  const selectedHour = HOURLY_CROWD_SBR[selectedHourIdx] ?? HOURLY_CROWD_SBR[0]!;

  return (
    <section id="lab" className="k-lab" aria-label="Roastery discovery, roast transparency, and live floor">
      <div className="k-grain" aria-hidden="true" />

      {/* Header */}
      <div className="k-lab-head rv">
        <div>
          <div className="k-meyebrow">
            <span>ROASTERY JOURNAL</span>
            <i />
            <span>TRANSPARENCY &amp; CRAFT</span>
          </div>
          <h2>
            TASTE, TRACE &amp;
            <em>TIME YOUR VISIT.</em>
          </h2>
        </div>
        <p>
          Match a pour to your mood, inspect every small-batch roast curve straight off our drum
          roaster, and check live Sindhu Bhavan Road seating before stepping out.
        </p>
      </div>

      {/* Top Row: Flavor Matchmaker + Onyx-style Find My Roast */}
      <div className="k-lab-grid">
        {/* 1. Guided Flavor Matchmaker */}
        <article className="k-lab-card rv">
          <div className="k-card-kicker">Flavor Matchmaker</div>
          <h3>Find your cup or bake</h3>
          <p className="k-lab-lead">Pick how you drink and what you crave right now.</p>

          <div className="k-chip-row" role="group" aria-label="Preferred brew or item">
            {([
              ['pour-over', 'Pour-Over'],
              ['espresso', 'Espresso'],
              ['cold', 'Cold Brew'],
              ['bakery', 'Bakehouse'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`k-chip ${brewPref === val ? 'on' : ''}`}
                onClick={() => setBrewPref(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="k-chip-row" role="group" aria-label="Flavor mood">
            {([
              ['bright', 'Bright & Floral'],
              ['rich', 'Rich & Velvet'],
              ['comfort', 'Nutty & Warm'],
              ['indulgent', 'Deep & Smoky'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`k-chip ${moodPref === val ? 'on' : ''}`}
                onClick={() => setMoodPref(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="k-match-result">
            <img src={recommended.item.itemUrl} alt={recommended.item.title} className="k-match-img" />
            <div className="k-match-info">
              <div className="k-match-tag">Recommended · No. {recommended.item.number}</div>
              <h4>{recommended.item.title}</h4>
              <p>{recommended.item.tagline}</p>
              <div className="k-match-meta">{recommended.meta.originTag}</div>
              <div className="k-match-actions">
                <button
                  type="button"
                  className="k-action"
                  onClick={() => onAddToBag(recommended.item)}
                >
                  Add ₹{recommended.item.priceInr}
                </button>
                <button
                  type="button"
                  className="k-action ghost"
                  onClick={() => onJumpToSlide(recommended.idx)}
                >
                  View Slide
                </button>
              </div>
            </div>
            <div className="k-match-radar">
              <FlavorRadar profile={recommended.meta.sensory} size={132} />
            </div>
          </div>
        </article>

        {/* 2. Find My Roast Transparency Curve */}
        <article className="k-lab-card rv">
          <div className="k-lab-top-row">
            <div>
              <div className="k-card-kicker">Find My Roast</div>
              <h3>{activeRoast.batchCode} · {activeRoast.name}</h3>
            </div>
            <div className="k-batch-switch" role="group" aria-label="Select batch">
              {ROAST_TELEMETRY.map((lot) => (
                <button
                  key={lot.batchCode}
                  type="button"
                  className={`k-chip ${lot.batchCode === activeRoast.batchCode ? 'on' : ''}`}
                  onClick={() => setSelectedBatchCode(lot.batchCode)}
                >
                  {lot.batchCode.slice(-2)}
                </button>
              ))}
            </div>
          </div>

          <div className="k-roast-metrics">
            <div>
              <span>Q-Score</span>
              <strong>{activeRoast.qScore.toFixed(2)}</strong>
            </div>
            <div>
              <span>Agtron</span>
              <strong>{activeRoast.agtronWhole}/{activeRoast.agtronGround}</strong>
            </div>
            <div>
              <span>Drop Time</span>
              <strong>{formatMinSec(activeRoast.dropSec)}</strong>
            </div>
            <div>
              <span>Dev %</span>
              <strong>{activeRoast.developmentPct}%</strong>
            </div>
          </div>

          <div className="k-chart-box">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" role="img" aria-label="Bean temperature and Rate of Rise curve">
              {[100, 150, 200].map((t) => {
                const y = padT + plotH - ((t - 70) / 155) * plotH;
                return (
                  <g key={t}>
                    <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="rgba(42,18,16,0.12)" strokeDasharray="3 4" />
                    <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9.5" fill="#6e5a52">
                      {t}°
                    </text>
                  </g>
                );
              })}

              {/* First crack vertical marker */}
              <line x1={fcX} y1={padT} x2={fcX} y2={chartH - padB} stroke="#a8823c" strokeDasharray="4 3" strokeWidth="1.2" />
              <text x={fcX - 4} y={padT + 10} textAnchor="end" fontSize="9" fill="#a8823c">
                1st Crack {formatMinSec(activeRoast.firstCrackSec)}
              </text>

              {/* RoR dashed curve */}
              <polyline fill="none" stroke="#c7483b" strokeWidth="1.4" strokeOpacity="0.65" points={rorPoints} />
              {/* Bean temp curve */}
              <polyline fill="none" stroke="#2a1210" strokeWidth="2.2" points={btPoints} />

              <text x={padL} y={chartH - 7} fontSize="9" fill="#6e5a52">Charge {activeRoast.chargeTempC}°C</text>
              <text x={chartW - padR} y={chartH - 7} textAnchor="end" fontSize="9" fill="#6e5a52">
                Drop {activeRoast.dropTempC}°C · {activeRoast.batchSizeKg}kg
              </text>
            </svg>
          </div>

          <p className="k-roast-note">
            <strong>QC Note ({activeRoast.roasterName}):</strong> {activeRoast.qcNotes}
          </p>
          <div className="k-match-actions">
            <button type="button" className="k-action ghost" onClick={() => onOpenDrawer('studio')}>
              Open Brew Ratio &amp; Timer
            </button>
          </div>
        </article>
      </div>

      {/* Bottom Row: Live Floor Status, Countdowns & SBR Hourly Crowd Curve */}
      <div className="k-crowd-panel rv">
        <div className="k-crowd-left">
          <div className="k-card-kicker">Live at Sindhu Bhavan Road</div>
          <h3>
            <span className={`k-live-dot inline ${floor.occupancy}`} />
            <span style={{ textTransform: 'capitalize' }}>{floor.occupancy}</span> · {floor.seatedGuests}/{floor.maxCapacity} seats
          </h3>

          <div className="k-drop-row">
            <div>
              <span>Next Roast Drop</span>
              <strong className="k-mono">{floor.roastCountdown.formatted}</strong>
              <small>{floor.roastCountdown.batchRef}</small>
            </div>
            <div>
              <span>Next Oven Drop</span>
              <strong className="k-mono">{floor.bakehouseCountdown.formatted}</strong>
              <small>{floor.bakehouseCountdown.batchRef}</small>
            </div>
          </div>

          <div className="k-staff-note">
            <span className="k-note-pin">Front Desk Note</span>
            <p>{floor.staffNote}</p>
          </div>
        </div>

        <div className="k-crowd-right">
          <div className="k-crowd-head">
            <span>Typical Day · Click an hour</span>
            <strong>
              {selectedHour.hourLabel} — {selectedHour.note}
            </strong>
          </div>
          <div className="k-bars" role="group" aria-label="Hourly crowd curve">
            {HOURLY_CROWD_SBR.map((slot, i) => (
              <button
                key={slot.hourLabel}
                type="button"
                className={`k-bar-col ${i === selectedHourIdx ? 'on' : ''}`}
                onClick={() => setSelectedHourIdx(i)}
                aria-label={`${slot.hourLabel}: ${slot.loadPct}% ${slot.vibe}`}
              >
                <span
                  className={`k-bar-fill ${slot.vibe}`}
                  style={{ height: `${Math.max(12, slot.loadPct)}%` }}
                />
                <small>{slot.hourLabel}</small>
              </button>
            ))}
          </div>
          <div className="k-match-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="k-action ghost" onClick={() => onOpenDrawer('bookings')}>
              Reserve Counter Seat
            </button>
            <button type="button" className="k-action ghost" onClick={() => onOpenDrawer('member-pass')}>
              Open QR Pass
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
