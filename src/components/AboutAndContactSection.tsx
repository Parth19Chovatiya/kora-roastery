import { useEffect, useState, type FormEvent } from 'react';
import { CAFE_INFO } from '../data/indianCafeData.ts';
import { HERO_MEDIA, type DrawerTabId } from '../data/signatures.ts';
import { dispatchCafeNotification } from '../lib/notificationAdapter.ts';

interface ContactRecord {
  id: string;
  refCode: string;
  name: string;
  contact: string;
  topic: string;
  message: string;
  createdAt: string;
}

const CONTACT_STORAGE_KEY = 'kora_contact_messages_v1';

const TEAM = [
  {
    name: 'Arjun Mehta (Demo)',
    role: 'Head Roaster',
    bio: 'Leads 10–15 kg drum profiles across Chikmagalur and Kodagu lots, logging every roast curve and rest window.',
  },
  {
    name: 'Nisha Kapoor (Demo)',
    role: 'Green Buyer & QC',
    bio: 'Works directly with smallholder collectives in Araku Valley and the Nilgiris and hosts Saturday cupping labs.',
  },
  {
    name: 'Devika Joshi (Demo)',
    role: 'Head Baker',
    bio: 'Runs Kora’s 100% vegetarian & eggless deck-oven kitchen — 36-hour sourdough boules, tarts, and Basque cakes.',
  },
] as const;

const PILLARS = [
  {
    title: 'Direct Estate Sourcing',
    body: 'Shade-grown Indian Arabica picked ripe in the Western and Eastern Ghats, never blended with fillers or chicory.',
  },
  {
    title: 'Small-Batch Transparency',
    body: 'Every bag carries its exact batch code, drop time, Agtron reading, and Q-score — inspectable right here on our site.',
  },
  {
    title: 'Eggless & Thoughtful Kitchen',
    body: 'Built for Ahmedabad’s table: 100% vegetarian & eggless patisserie, dairy-free oat pitchers, and marked Jain-friendly pairings.',
  },
] as const;

function makeRefCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KORA-MSG-${out}`;
}

export function AboutAndContactSection({
  onOpenDrawer,
}: {
  onOpenDrawer: (tab: DrawerTabId) => void;
}) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [topic, setTopic] = useState('Table & Group Inquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastRef, setLastRef] = useState<string | null>(null);
  const [messages, setMessages] = useState<ContactRecord[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONTACT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMessages(parsed);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (cleanContact.length < 5) {
      setError('Please enter a valid email address or phone number.');
      return;
    }
    if (cleanMessage.length < 10) {
      setError('Please write a short message (at least 10 characters).');
      return;
    }

    const record: ContactRecord = {
      id: `msg-${Date.now()}`,
      refCode: makeRefCode(),
      name: cleanName,
      contact: cleanContact,
      topic,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
    };

    const next = [record, ...messages].slice(0, 10);
    setMessages(next);
    try {
      window.localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }

    setError(null);
    setLastRef(record.refCode);
    setName('');
    setContact('');
    setMessage('');
    void dispatchCafeNotification(
      'contact-message',
      `${record.refCode} · ${record.topic} from ${record.name}`,
      { contact: record.contact }
    );
  };

  return (
    <>
      {/* About Section */}
      <section id="about" className="k-about" aria-label="About Kora Roastery and Bakehouse">
        <div className="k-grain" aria-hidden="true" />

        <div className="k-about-grid rv">
          <div className="k-about-copy">
            <div className="k-meyebrow">
              <span>ABOUT KORA</span>
              <i />
              <span className="k-gu">અમારી વાર્તા</span>
            </div>
            <h2>
              ROOTED IN INDIA.
              <em>ROASTED IN AHMEDABAD.</em>
            </h2>
            <p className="k-about-lead">
              Kora began as a single drum roaster and a quiet morning counter tucked off Sindhu
              Bhavan Road — built around a simple belief that Indian estate coffee deserves the
              same unhurried patience as freshly baked sourdough.
            </p>
            <p className="k-about-body">
              Every morning at 7 AM, we dial espresso, weigh V60 pours by the gram, and pull warm
              sourdough boules and eggless cardamom tarts straight from our stone deck oven.
              Whether you stop by for a crisp morning pour-over, a brass filter kaapi with friends,
              or a quiet hour with a notebook in the courtyard, the door is open daily until 11 PM.
            </p>

            <div className="k-about-stats">
              <div>
                <strong>4</strong>
                <span>Indian Growing Regions</span>
              </div>
              <div>
                <strong>36h</strong>
                <span>Cold-Proofed Sourdough</span>
              </div>
              <div>
                <strong>100%</strong>
                <span>Veg &amp; Eggless Bakehouse</span>
              </div>
            </div>
          </div>

          <figure className="k-about-photo">
            <img
              src={HERO_MEDIA.introUrl}
              alt="Twilight entrance of Kora Roastery & Bakehouse with warm amber lanterns"
              loading="lazy"
            />
            <figcaption>
              Sindhu Bhavan Road, Bodakdev · Open daily 8:00 AM – 11:00 PM IST
            </figcaption>
          </figure>
        </div>

        <div className="k-pillars-grid rv">
          {PILLARS.map((p) => (
            <article className="k-pillar-card" key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </article>
          ))}
        </div>

        <div className="k-team-wrap rv">
          <div className="k-card-kicker">People Behind the Counter · Demo Profiles</div>
          <div className="k-team-grid">
            {TEAM.map((member) => (
              <article className="k-team-card" key={member.name}>
                <h4>{member.name}</h4>
                <span>{member.role}</span>
                <p>{member.bio}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="k-contact" aria-label="Contact Kora Roastery and Bakehouse">
        <div className="k-grain" aria-hidden="true" />

        <div className="k-contact-grid rv">
          <div className="k-contact-info">
            <div className="k-meyebrow">
              <span>CONTACT US</span>
              <i />
              <span className="k-gu">સંપર્ક કરો</span>
            </div>
            <h2>
              SAY HELLO.
              <em>PULL UP A CHAIR.</em>
            </h2>
            <p className="k-about-body">
              Questions about private cupping sessions, whole-cake pre-orders, café wholesale
              beans, or feedback on your last cup? Reach out below or drop by our Bodakdev counter.
            </p>

            <dl className="k-contact-list">
              <div>
                <dt>Visit</dt>
                <dd>
                  {CAFE_INFO.addressLine1}
                  <br />
                  {CAFE_INFO.addressLine2}
                </dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>{CAFE_INFO.hoursDisplay}</dd>
              </div>
              <div>
                <dt>Phone &amp; WhatsApp (Demo)</dt>
                <dd>{CAFE_INFO.phoneDisplay}</dd>
              </div>
              <div>
                <dt>Email (Demo)</dt>
                <dd>{CAFE_INFO.emailDisplay}</dd>
              </div>
            </dl>

            <div className="k-match-actions">
              <button type="button" className="k-action ghost" onClick={() => onOpenDrawer('wholesale')}>
                B2B Wholesale &amp; GST Desk
              </button>
              <button type="button" className="k-action ghost" onClick={() => onOpenDrawer('bookings')}>
                Reserve Counter Seat
              </button>
            </div>
          </div>

          <form className="k-contact-form" onSubmit={handleSubmit} noValidate>
            <div className="k-card-kicker">Send a Note · Demo Mode</div>
            <h3>Write to the Roastery</h3>

            {error ? (
              <div className="k-status-bar err" role="alert">
                {error}
              </div>
            ) : null}

            {lastRef ? (
              <div className="k-status-bar" role="status">
                Message saved locally in demo mode. Reference: <strong>{lastRef}</strong> (no external email sent).
              </div>
            ) : null}

            <div className="k-grid-2">
              <label className="k-field">
                Your Name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  required
                />
              </label>
              <label className="k-field">
                Email or Phone
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="you@domain.com or +91..."
                  required
                />
              </label>
            </div>

            <label className="k-field">
              Topic
              <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option>Table &amp; Group Inquiry</option>
                <option>Whole Cake / Sourdough Pre-Order</option>
                <option>Private Cupping Workshop</option>
                <option>B2B Wholesale Beans</option>
                <option>Careers / Barista Role</option>
                <option>General Feedback</option>
              </select>
            </label>

            <label className="k-field">
              Message
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what you are planning, preferred date, or question..."
                required
              />
            </label>

            <div className="k-row" style={{ justifyContent: 'space-between' }}>
              <button type="submit" className="k-action">
                Send Message
              </button>
              <small style={{ opacity: 0.72 }}>Local demo inbox · Stored in browser only</small>
            </div>

            {messages.length > 0 ? (
              <div className="k-recent-msgs">
                <div className="k-card-kicker">Saved Demo Messages ({messages.length})</div>
                <ul>
                  {messages.slice(0, 3).map((m) => (
                    <li key={m.id}>
                      <strong>{m.refCode}</strong> · {m.topic} — {m.name}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </form>
        </div>
      </section>
    </>
  );
}
