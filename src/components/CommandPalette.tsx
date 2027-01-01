import { useEffect, useState } from 'react';
import { SIGNATURES, type DrawerTabId } from '../data/signatures.ts';

interface PaletteAction {
  id: string;
  group: string;
  label: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectSlide,
  onOpenDrawer,
  onJumpMenu,
}: {
  open: boolean;
  onClose: () => void;
  onSelectSlide: (index: number) => void;
  onOpenDrawer: (tab: DrawerTabId) => void;
  onJumpMenu: () => void;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const actions: PaletteAction[] = [
    ...SIGNATURES.map((item, idx) => ({
      id: `sig-${item.id}`,
      group: 'Signatures',
      label: `${item.number} · ${item.title} (${item.region})`,
      run: () => {
        onSelectSlide(idx);
        onClose();
      },
    })),
    {
      id: 'nav-lab',
      group: 'Navigate',
      label: 'Jump to Matchmaker, Roast Curve & Live Crowd',
      run: () => {
        document.querySelector('#lab')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'nav-origins',
      group: 'Navigate',
      label: 'Jump to Indian Coffee Origins & Weekend Events',
      run: () => {
        document.querySelector('#origins')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'nav-menu',
      group: 'Navigate',
      label: 'Jump to Menu (Six Pours, Six Rituals)',
      run: () => {
        onJumpMenu();
        onClose();
      },
    },
    {
      id: 'nav-about',
      group: 'Navigate',
      label: 'Jump to About Kora (Story & Team)',
      run: () => {
        document.querySelector('#about')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'nav-contact',
      group: 'Navigate',
      label: 'Jump to Contact Us (Send a Note)',
      run: () => {
        document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'nav-visit',
      group: 'Navigate',
      label: 'Jump to House Specials, Visit SBR & Policies',
      run: () => {
        document.querySelector('#visit')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      },
    },
    {
      id: 'mod-wt',
      group: 'Roastery Desk',
      label: 'Spatial Roastery Walk-Through (4 Stops)',
      run: () => {
        onOpenDrawer('walkthrough');
        onClose();
      },
    },
    {
      id: 'mod-bk',
      group: 'Roastery Desk',
      label: 'Bookings & Bean Subscriptions',
      run: () => {
        onOpenDrawer('bookings');
        onClose();
      },
    },
    {
      id: 'mod-st',
      group: 'Roastery Desk',
      label: 'Barista Studio, Ratio Calculator & Brew Timer',
      run: () => {
        onOpenDrawer('studio');
        onClose();
      },
    },
    {
      id: 'mod-mb',
      group: 'Roastery Desk',
      label: 'Member QR Bean Pass & Rewards',
      run: () => {
        onOpenDrawer('member-pass');
        onClose();
      },
    },
    {
      id: 'mod-ws',
      group: 'Roastery Desk',
      label: 'Wholesale & GST Ledger + CSV Export',
      run: () => {
        onOpenDrawer('wholesale');
        onClose();
      },
    },
    {
      id: 'mod-lf',
      group: 'Roastery Desk',
      label: 'Live Floor Status & Batch Countdowns',
      run: () => {
        onOpenDrawer('live-floor');
        onClose();
      },
    },
    {
      id: 'mod-cms',
      group: 'Roastery Desk',
      label: 'Owner CMS (Sold-Out, Live Prices, Orders & Backups)',
      run: () => {
        onOpenDrawer('owner-cms');
        onClose();
      },
    },
  ];

  const q = query.trim().toLowerCase();
  const filtered = q ? actions.filter((a) => `${a.group} ${a.label}`.toLowerCase().includes(q)) : actions;

  return (
    <div
      className="k-drawer-backdrop"
      style={{ alignItems: 'flex-start', justifyContent: 'center', paddingTop: '12vh' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump Command Palette"
    >
      <div
        className="k-panel"
        style={{ width: 'min(520px, 92vw)', background: '#f3e3d6', padding: 18, gap: 12 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="k-field">
          <span>Quick Jump (Esc to close)</span>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search coffees, cakes, brew timer, QR pass, wholesale..."
          />
        </div>
        <div style={{ maxHeight: '46vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className="k-tab"
              style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', gap: 10 }}
              onClick={item.run}
            >
              <span>{item.label}</span>
              <small style={{ opacity: 0.6 }}>{item.group}</small>
            </button>
          ))}
          {filtered.length === 0 ? <p style={{ opacity: 0.6 }}>No matching actions.</p> : null}
        </div>
      </div>
    </div>
  );
}
