import { useEffect, useState } from 'react';
import {
  CAFE_INFO,
  GUEST_NOTES,
  INDIAN_HOUSE_SPECIALS,
} from '../data/indianCafeData.ts';
import type { DrawerTabId } from '../data/signatures.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function getIstOpenStatus(): { isOpen: boolean; label: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
    const isOpen = hour >= CAFE_INFO.openHourIst && hour < CAFE_INFO.closeHourIst;
    if (isOpen && hour >= CAFE_INFO.closeHourIst - 1) {
      return { isOpen: true, label: 'Open Now · Closing Soon (11 PM)' };
    }
    return isOpen
      ? { isOpen: true, label: 'Open Now · Till 11:00 PM IST' }
      : { isOpen: false, label: 'Closed Now · Opens 8:00 AM IST' };
  } catch {
    return { isOpen: true, label: CAFE_INFO.hoursDisplay };
  }
}

export function VisitAndTrustSection({
  onOpenDrawer,
}: {
  onOpenDrawer: (tab: DrawerTabId) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [openPolicy, setOpenPolicy] = useState<string | null>(null);
  const ist = getIstOpenStatus();

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleCopyAddress = async () => {
    const text = `Kora Roastery & Bakehouse, ${CAFE_INFO.addressLine1}, ${CAFE_INFO.addressLine2}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setInstallPrompt(null);
  };

  const policies = [
    {
      id: 'dietary',
      title: 'Eggless, Vegan & Jain Kitchen Note',
      body: 'All patisserie and tarts at Kora SBR are baked 100% vegetarian & eggless. Dedicated almond/oat milk pitchers are kept separate, and Jain-friendly sourdough & coffee pairings are clearly marked on the counter card.',
    },
    {
      id: 'fssai',
      title: 'Food Safety & Allergens (Demo Notice)',
      body: `${CAFE_INFO.fssaiNotice}. Wheat/gluten, dairy, and tree nuts (pistachio, almond, hazelnut) are handled in our Bodakdev deck-oven bakehouse.`,
    },
    {
      id: 'privacy',
      title: 'Privacy & Local-First Demo Data',
      body: 'This public showcase operates in local demo mode with zero third-party ad trackers or analytics cookies. Bookings, QR pass stamps, bag items, and event RSVPs stay inside your own browser storage.',
    },
    {
      id: 'security',
      title: 'Security & Responsible Disclosure',
      body: 'Served over HTTPS with strict Content-Security-Policy, HSTS preload, X-Frame-Options: DENY, nosniff, and Referrer-Policy headers at the Cloudflare edge. See /.well-known/security.txt for reporting details.',
    },
  ];

  return (
    <section id="visit" className="k-visit" aria-label="Indian House Specials, Guest Notes and Visit Ahmedabad">
      <div className="k-grain" aria-hidden="true" />

      {/* Indian Café House Specials Strip */}
      <div className="k-specials-wrap rv">
        <div className="k-meyebrow">
          <span>HOUSE SPECIALS</span>
          <i />
          <span className="k-gu">અમદાવાદ ફેવરિટ્સ</span>
        </div>
        <h2>
          INDIAN CAFÉ CLASSICS.
          <em>REIMAGINED.</em>
        </h2>
        <div className="k-specials-grid">
          {INDIAN_HOUSE_SPECIALS.map((sp) => (
            <article className="k-special-card" key={sp.id}>
              <div className="k-special-top">
                <div>
                  <h3>{sp.name}</h3>
                  {sp.gujarati ? <span className="k-gu-sm">{sp.gujarati}</span> : null}
                </div>
                <strong>₹{sp.priceInr}</strong>
              </div>
              <p>{sp.description}</p>
              <div className="k-tag-row">
                {sp.tags.map((t) => (
                  <span key={t} className="k-diet-pill">
                    {t}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Guest Notes (Demo Testimonials) */}
      <div className="k-notes-wrap rv">
        <div className="k-card-kicker">Guest Notes · Demo Preview</div>
        <div className="k-notes-grid">
          {GUEST_NOTES.map((note) => (
            <blockquote className="k-quote-card" key={note.id}>
              <p>&ldquo;{note.quote}&rdquo;</p>
              <footer>
                <strong>{note.author}</strong>
                <span>{note.context}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>

      {/* Visit Sindhu Bhavan Road + Practical Amenities */}
      <div className="k-visit-grid rv">
        <div className="k-visit-card">
          <div className="k-row" style={{ justifyContent: 'space-between' }}>
            <div className="k-card-kicker">Visit the Roastery</div>
            <span className={`k-open-pill ${ist.isOpen ? 'open' : 'closed'}`}>
              {ist.label}
            </span>
          </div>
          <h3>Sindhu Bhavan Road, Ahmedabad</h3>
          <p className="k-addr">
            {CAFE_INFO.addressLine1}
            <br />
            {CAFE_INFO.addressLine2}
          </p>

          <dl className="k-amenities">
            <div>
              <dt>Hours</dt>
              <dd>{CAFE_INFO.hoursDisplay}</dd>
            </div>
            <div>
              <dt>Payments</dt>
              <dd>UPI · RuPay · Cards · Cash</dd>
            </div>
            <div>
              <dt>Spaces</dt>
              <dd>Quiet Courtyard · Work-Friendly Wi-Fi</dd>
            </div>
            <div>
              <dt>Parking</dt>
              <dd>Evening Valet · EV Two-Wheeler Bay</dd>
            </div>
          </dl>

          <div className="k-match-actions">
            <a
              href={CAFE_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="k-action"
            >
              Get Directions
            </a>
            <button type="button" className="k-action ghost" onClick={handleCopyAddress}>
              {copied ? 'Address Copied ✓' : 'Copy Address'}
            </button>
            <button type="button" className="k-action ghost" onClick={() => onOpenDrawer('bookings')}>
              Book Tasting Bar
            </button>
            {installPrompt && !installed ? (
              <button type="button" className="k-action" onClick={handleInstall}>
                Install App (PWA)
              </button>
            ) : null}
          </div>
        </div>

        {/* Policies & Compliance Accordion */}
        <div className="k-visit-card">
          <div className="k-card-kicker">Trust, Food Safety &amp; Security</div>
          <h3>Transparency Standards</h3>
          <div className="k-policy-list">
            {policies.map((pol) => {
              const isOpen = openPolicy === pol.id;
              return (
                <div className="k-policy-item" key={pol.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    className="k-policy-btn"
                    onClick={() => setOpenPolicy(isOpen ? null : pol.id)}
                  >
                    <span>{pol.title}</span>
                    <span>{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen ? <p className="k-policy-body">{pol.body}</p> : null}
                </div>
              );
            })}
          </div>
          <div className="k-security-links">
            <a href="/.well-known/security.txt" target="_blank" rel="noopener noreferrer">
              security.txt
            </a>
            <span>·</span>
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">
              sitemap.xml
            </a>
            <span>·</span>
            <a href="/manifest.webmanifest" target="_blank" rel="noopener noreferrer">
              PWA manifest
            </a>
          </div>
        </div>
      </div>

      {/* Global Footer */}
      <footer className="k-global-footer">
        <div>
          <strong>KORA ROASTERY &amp; BAKEHOUSE</strong> · Bodakdev, Ahmedabad · <span className="k-gu-sm">સ્વાગત છે</span>
        </div>
        <div className="k-footer-links">
          <button type="button" onClick={() => onOpenDrawer('walkthrough')}>Walk-Through</button>
          <button type="button" onClick={() => onOpenDrawer('bookings')}>Book &amp; Subscribe</button>
          <button type="button" onClick={() => onOpenDrawer('studio')}>Brew Studio</button>
          <button type="button" onClick={() => onOpenDrawer('member-pass')}>QR Bean Pass</button>
          <button type="button" onClick={() => onOpenDrawer('wholesale')}>Wholesale GST</button>
          <button type="button" onClick={() => onOpenDrawer('live-floor')}>Live Floor</button>
        </div>
      </footer>
    </section>
  );
}
