import { useEffect, useState } from 'react';
import { INDIAN_ORIGINS, ROASTERY_EVENTS } from '../data/indianCafeData.ts';
import type { DrawerTabId } from '../data/signatures.ts';

const RSVP_STORAGE_KEY = 'kora_event_rsvps_v1';

export function IndianHeritageSection({
  onJumpToSlide,
  onOpenDrawer,
}: {
  onJumpToSlide: (idx: number) => void;
  onOpenDrawer: (tab: DrawerTabId) => void;
}) {
  const [activeOriginId, setActiveOriginId] = useState(INDIAN_ORIGINS[0]!.id);
  const [rsvps, setRsvps] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(RSVP_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setRsvps(parsed.filter((v) => typeof v === 'string'));
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const toggleRsvp = (eventId: string) => {
    setRsvps((prev) => {
      const next = prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId];
      try {
        window.localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const activeOrigin =
    INDIAN_ORIGINS.find((o) => o.id === activeOriginId) ?? INDIAN_ORIGINS[0]!;

  return (
    <section id="origins" className="k-origins" aria-label="Indian Coffee Origins and Roastery Events">
      <div className="k-grain" aria-hidden="true" />

      <div className="k-origins-head rv">
        <div>
          <div className="k-meyebrow">
            <span className="k-gu">સ્વાગત · અમારા મૂળ</span>
            <i />
            <span>INDIAN SINGLE ESTATES</span>
          </div>
          <h2>
            FROM INDIA&apos;S HILLS.
            <em>TO BODAKDEV.</em>
          </h2>
        </div>
        <p>
          Every bag roasted at Kora is traced directly to shade-grown family farms across the
          Western and Eastern Ghats — roasted small in Ahmedabad and brewed for both V60 purists
          and brass filter kaapi regulars.
        </p>
      </div>

      <div className="k-origin-tabs rv" role="tablist" aria-label="Indian coffee-growing regions">
        {INDIAN_ORIGINS.map((origin) => (
          <button
            key={origin.id}
            type="button"
            role="tab"
            aria-selected={origin.id === activeOrigin.id}
            className={`k-origin-tab ${origin.id === activeOrigin.id ? 'on' : ''}`}
            onClick={() => setActiveOriginId(origin.id)}
          >
            <strong>{origin.region}</strong>
            <span>{origin.state} · {origin.elevation}</span>
          </button>
        ))}
      </div>

      <article className="k-origin-card rv" role="tabpanel">
        <div className="k-origin-main">
          <div className="k-card-kicker">
            {activeOrigin.state} · {activeOrigin.batchCode}
          </div>
          <h3>{activeOrigin.estate}</h3>
          <p className="k-origin-cup">{activeOrigin.cupSummary}</p>
          <p className="k-origin-story">{activeOrigin.story}</p>
          <div className="k-match-actions">
            <button
              type="button"
              className="k-action"
              onClick={() => onJumpToSlide(activeOrigin.recommendedSlideIdx)}
            >
              View Signature Pour
            </button>
            <button
              type="button"
              className="k-action ghost"
              onClick={() => onOpenDrawer('studio')}
            >
              Open Brew Ratio
            </button>
          </div>
        </div>

        <dl className="k-origin-specs">
          <div>
            <dt>Elevation</dt>
            <dd>{activeOrigin.elevation}</dd>
          </div>
          <div>
            <dt>Harvest Window</dt>
            <dd>{activeOrigin.harvest}</dd>
          </div>
          <div>
            <dt>Process</dt>
            <dd>{activeOrigin.process}</dd>
          </div>
          <div>
            <dt>Shade Canopy</dt>
            <dd>{activeOrigin.shadeCanopy}</dd>
          </div>
        </dl>
      </article>

      {/* Weekend Workshops & Courtyard Events */}
      <div className="k-events-wrap rv">
        <div className="k-events-head">
          <div className="k-card-kicker">Ahmedabad Courtyard Calendar</div>
          <h3>Weekend Workshops &amp; Filter Kaapi Labs</h3>
        </div>
        <div className="k-events-grid">
          {ROASTERY_EVENTS.map((evt) => {
            const joined = rsvps.includes(evt.id);
            const left = Math.max(0, evt.seatsTotal - evt.seatsTaken - (joined ? 1 : 0));
            return (
              <article className="k-event-card" key={evt.id}>
                <div className="k-event-when">
                  <span>{evt.day}</span>
                  <span>{evt.time}</span>
                </div>
                <h4>{evt.title}</h4>
                <p>{evt.description}</p>
                <div className="k-event-meta">
                  <span>{evt.spot}</span>
                  <span>{evt.fee}</span>
                </div>
                <div className="k-event-foot">
                  <small>{left} spot(s) left</small>
                  <button
                    type="button"
                    className={`k-chip ${joined ? 'on' : ''}`}
                    aria-pressed={joined}
                    onClick={() => toggleRsvp(evt.id)}
                  >
                    {joined ? 'RSVP Saved ✓' : 'Hold a Spot'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
