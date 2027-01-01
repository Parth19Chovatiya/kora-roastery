import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SIGNATURE_DIETARY } from '../data/indianCafeData.ts';
import { SIGNATURE_META } from '../data/roasteryData.ts';
import { HERO_MEDIA, SIGNATURES, type DrawerTabId, type SignatureItem } from '../data/signatures.ts';
import { useLiveFloor } from '../hooks/useLiveFloor.ts';
import {
  applyCmsToSignatures,
  DEFAULT_CMS_STATE,
  loadCmsState,
  saveCmsState,
  type KoraCmsState,
  type PickupOrderRecord,
} from '../lib/cmsStore.ts';
import { CommandPalette } from './CommandPalette.tsx';
import { AboutAndContactSection } from './AboutAndContactSection.tsx';
import { IndianHeritageSection } from './IndianHeritageSection.tsx';
import { PetalsCanvas } from './PetalsCanvas.tsx';
import { PickupBagDrawer, type BagLineItem } from './PickupBagDrawer.tsx';
import { RoasteryDrawer } from './RoasteryDrawer.tsx';
import { RoasteryLabSection } from './RoasteryLabSection.tsx';
import { VisitAndTrustSection } from './VisitAndTrustSection.tsx';

const WORDMARK = 'KORA';
const SWEEP_MS = 900;
const HOLD_MS = 4200;
const STEP_MIN_GAP_MS = 1250;
const EASE_ENTER = 'cubic-bezier(.22,.7,.25,1)';
const EASE_SWEEP = 'cubic-bezier(.62,.04,.3,1)';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function easeInOutCubic(p: number): number {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

function fadeIn(el: Element | null, y: number, delay: number, duration: number) {
  if (!el) return;
  el.animate(
    [
      { opacity: 0, translate: `0 ${y}px` },
      { opacity: 1, translate: '0 0' },
    ],
    { delay, duration, easing: EASE_ENTER, fill: 'both' }
  );
}

export function ChaverseExperience() {
  const floor = useLiveFloor();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPre, setIsPre] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTabId>('studio');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<BagLineItem[]>([]);
  const [cms, setCms] = useState<KoraCmsState>(() => loadCmsState());
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const catalog = useMemo(() => applyCmsToSignatures(cms), [cms]);

  const updateCms = useCallback((next: KoraCmsState) => {
    setCms(next);
    saveCmsState(next);
  }, []);

  const resetCms = useCallback(() => {
    setCms(DEFAULT_CMS_STATE);
    saveCmsState(DEFAULT_CMS_STATE);
  }, []);

  const handleOrderComplete = useCallback((order: PickupOrderRecord) => {
    setCms((prev) => {
      const next = { ...prev, orders: [order, ...prev.orders].slice(0, 50) };
      saveCmsState(next);
      return next;
    });
  }, []);

  // Refs for DOM-level WAAPI choreography (exact Chaverse feel, zero React re-renders per frame)
  const introRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const heroSceneRef = useRef<HTMLDivElement | null>(null);
  const heroMarkRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const taglineRef = useRef<HTMLParagraphElement | null>(null);
  const sliderRef = useRef<HTMLElement | null>(null);
  const menuRef = useRef<HTMLElement | null>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tlRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({
    idx: 0,
    heroGone: false,
    introEnded: false,
    busy: false,
    queued: null as number | null,
    lastStepAt: 0,
    pendingStepTimer: null as number | null,
    autoTimer: null as number | null,
    snapping: false,
    dragging: false,
    dragFired: false,
    dragStartX: 0,
    dragStartY: 0,
    wheelHistory: [] as number[],
    wheelLastTs: 0,
    wheelArmed: true,
    modalOpen: false,
  });

  useEffect(() => {
    stateRef.current.modalOpen = drawerOpen || paletteOpen || bagOpen;
  }, [drawerOpen, paletteOpen, bagOpen]);

  const addToBag = useCallback(
    (item: SignatureItem, variant?: string) => {
      const liveItem = catalog.find((c) => c.id === item.id);
      if (liveItem?.soldOut) return;
      const livePrice = liveItem?.priceInr ?? item.priceInr;
      const chosenVariant = variant ?? SIGNATURE_META[item.id]?.variants[0] ?? 'Standard';
      const lineId = `${item.id}::${chosenVariant}`;
      setBagItems((prev) => {
        const existing = prev.find((l) => l.id === lineId);
        if (existing) {
          return prev.map((l) => (l.id === lineId ? { ...l, qty: l.qty + 1 } : l));
        }
        return [
          ...prev,
          {
            id: lineId,
            itemId: item.id,
            title: item.shortTitle,
            variant: chosenVariant,
            unitPriceInr: livePrice,
            qty: 1,
            imageUrl: item.itemUrl,
          },
        ];
      });
      setBagOpen(true);
    },
    [catalog]
  );

  const updateBagQty = useCallback((lineId: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((line) => (line.id === lineId ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  }, []);

  const bagCount = bagItems.reduce((sum, l) => sum + l.qty, 0);

  const moveThumbLine = useCallback((idx: number) => {
    const tl = tlRef.current;
    const thumb = thumbRefs.current[idx];
    if (!tl || !thumb) return;
    const parent = thumb.parentElement;
    if (!parent) return;
    const x = thumb.offsetLeft + thumb.offsetWidth / 2 - tl.offsetWidth / 2;
    tl.style.transform = `translateX(${x}px)`;
  }, []);

  const enterLayer = useCallback((idx: number, t0: number) => {
    const layer = layerRefs.current[idx];
    setIsPre(false);
    if (!layer || prefersReducedMotion()) return;

    fadeIn(layer.querySelector('.k-eyebrow'), 10, t0, 560);
    fadeIn(layer.querySelector('.k-sub'), 10, t0 + 70, 560);

    const letters = layer.querySelectorAll('.k-title b.w span');
    letters.forEach((span, k) => {
      span.animate(
        [
          { opacity: 0, transform: 'translateY(.28em)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { delay: t0 + 120 + k * 38, duration: 520, easing: EASE_ENTER, fill: 'both' }
      );
    });

    const n = letters.length;
    fadeIn(layer.querySelector('.k-tag'), 8, t0 + 160 + n * 38, 620);
    fadeIn(layer.querySelector('.k-side'), 14, t0 + 260 + n * 24, 700);

    layer.querySelectorAll('.k-ing').forEach((ing, k) => {
      ing.animate(
        [
          { opacity: 0, transform: 'scale(.45)' },
          { opacity: 1, transform: 'scale(1.07)', offset: 0.62 },
          { opacity: 1, transform: 'scale(1)' },
        ],
        {
          delay: t0 + 240 + k * 150,
          duration: 620,
          easing: 'cubic-bezier(.3,.7,.35,1)',
          fill: 'both',
        }
      );
    });

    layer.querySelectorAll('.k-rings i').forEach((ring, k) => {
      ring.animate(
        [
          { opacity: 0, transform: 'scale(.42)' },
          { opacity: 0.95, offset: 0.14 },
          { opacity: 0, transform: 'scale(1.32)' },
        ],
        {
          delay: t0 + 120 + k * 260,
          duration: 1400,
          easing: 'cubic-bezier(.2,.6,.3,1)',
          fill: 'both',
        }
      );
    });
  }, []);

  const clearAuto = useCallback(() => {
    if (stateRef.current.autoTimer !== null) {
      window.clearTimeout(stateRef.current.autoTimer);
      stateRef.current.autoTimer = null;
    }
  }, []);

  const jumpRef = useRef<(idx: number) => void>(() => {});
  const stepRef = useRef<(dir: 1 | -1) => void>(() => {});

  const armAuto = useCallback(
    (delay = HOLD_MS) => {
      clearAuto();
      if (prefersReducedMotion()) return;
      stateRef.current.autoTimer = window.setTimeout(() => {
        const st = stateRef.current;
        const slider = sliderRef.current;
        const rect = slider?.getBoundingClientRect();
        const visible = rect ? rect.top <= window.innerHeight * 0.35 && rect.bottom >= window.innerHeight * 0.65 : false;
        if (
          document.hidden ||
          !st.heroGone ||
          st.busy ||
          st.pendingStepTimer !== null ||
          st.dragging ||
          st.modalOpen ||
          !visible
        ) {
          armAuto(900);
          return;
        }
        stepRef.current(1);
      }, delay);
    },
    [clearAuto]
  );

  const jump = useCallback(
    (targetIdx: number) => {
      const st = stateRef.current;
      const clamped = ((targetIdx % SIGNATURES.length) + SIGNATURES.length) % SIGNATURES.length;
      if (clamped === st.idx && !st.busy) return;
      if (st.busy) {
        st.queued = clamped;
        return;
      }

      clearAuto();
      const fromEl = layerRefs.current[st.idx];
      const toEl = layerRefs.current[clamped];
      if (!toEl) return;

      if (prefersReducedMotion()) {
        if (fromEl) {
          fromEl.classList.remove('current');
          fromEl.style.zIndex = '1';
        }
        toEl.classList.add('current');
        toEl.style.zIndex = '2';
        st.idx = clamped;
        setCurrentIdx(clamped);
        moveThumbLine(clamped);
        return;
      }

      st.busy = true;
      toEl.getAnimations({ subtree: true }).forEach((a) => a.cancel());

      st.idx = clamped;
      setCurrentIdx(clamped);
      moveThumbLine(clamped);

      toEl.classList.add('sweep');
      toEl.style.zIndex = '3';
      const mover = toEl.querySelector<HTMLElement>('.k-mover');
      const inner = toEl.querySelector<HTMLElement>('.k-inner');
      const smear = toEl.querySelector<HTMLImageElement>('.k-smear');

      const span = mover ? mover.offsetWidth : window.innerWidth * 1.36;

      mover?.animate(
        [{ transform: `translateX(${-span}px)` }, { transform: 'translateX(0px)' }],
        { duration: SWEEP_MS, easing: EASE_SWEEP, fill: 'both' }
      );
      inner?.animate(
        [{ transform: `translateX(${span}px)` }, { transform: 'translateX(0px)' }],
        { duration: SWEEP_MS, easing: EASE_SWEEP, fill: 'both' }
      );
      smear?.animate(
        [
          { opacity: 0.92 },
          { opacity: 0.92, offset: 0.8 },
          { opacity: 0 },
        ],
        { duration: SWEEP_MS + 300, easing: 'ease-in', fill: 'both' }
      );

      enterLayer(clamped, SWEEP_MS * 0.45);

      window.setTimeout(() => {
        if (fromEl && fromEl !== toEl) {
          fromEl.getAnimations({ subtree: true }).forEach((a) => a.cancel());
          fromEl.classList.remove('current');
          fromEl.style.zIndex = '1';
        }
        toEl.classList.remove('sweep');
        toEl.classList.add('current');
        toEl.style.zIndex = '2';
        st.busy = false;
        if (st.queued !== null && st.queued !== st.idx) {
          const nextQ = st.queued;
          st.queued = null;
          jumpRef.current(nextQ);
        } else {
          st.queued = null;
          armAuto(HOLD_MS);
        }
      }, SWEEP_MS + 330);
    },
    [armAuto, clearAuto, enterLayer, moveThumbLine]
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      const st = stateRef.current;
      const now = performance.now();
      const elapsed = now - st.lastStepAt;
      if (elapsed < STEP_MIN_GAP_MS) {
        if (st.pendingStepTimer === null) {
          st.pendingStepTimer = window.setTimeout(() => {
            st.pendingStepTimer = null;
            st.lastStepAt = performance.now();
            jumpRef.current(stateRef.current.idx + dir);
          }, STEP_MIN_GAP_MS - elapsed);
        }
        return;
      }
      st.lastStepAt = now;
      jumpRef.current(st.idx + dir);
    },
    []
  );

  useEffect(() => {
    jumpRef.current = jump;
    stepRef.current = step;
  }, [jump, step]);

  const animScroll = useCallback((targetY: number, dur = 1000) => {
    const st = stateRef.current;
    st.snapping = true;
    const startY = window.scrollY;
    const startT = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - startT) / dur);
      window.scrollTo(0, startY + (targetY - startY) * easeInOutCubic(p));
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          st.snapping = false;
          st.wheelHistory = [];
          st.wheelArmed = false;
        }, 160);
      }
    };
    requestAnimationFrame(tick);
  }, []);

  const reveal = useCallback(() => {
    const st = stateRef.current;
    if (st.heroGone) return;
    st.heroGone = true;

    const hero = heroRef.current;
    const scene = heroSceneRef.current;
    const mark = heroMarkRef.current;
    const D = 750;

    if (prefersReducedMotion()) {
      hero?.classList.add('off');
      enterLayer(0, 0);
      moveThumbLine(0);
      return;
    }

    moveThumbLine(0);
    mark?.animate(
      [
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(-14px)' },
      ],
      { duration: D * 0.6, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }
    );
    scene?.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }],
      { duration: D, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }
    );
    const fade = hero?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: D,
      easing: 'cubic-bezier(.4,0,.2,1)',
      fill: 'both',
    });
    enterLayer(0, D * 0.35);
    if (fade) {
      fade.onfinish = () => {
        hero?.classList.add('off');
      };
    } else {
      window.setTimeout(() => hero?.classList.add('off'), D);
    }
    armAuto(HOLD_MS + 600);
  }, [armAuto, enterLayer, moveThumbLine]);

  const backToHero = useCallback(() => {
    const st = stateRef.current;
    if (!st.heroGone || st.busy) return;
    clearAuto();
    if (st.idx !== 0) {
      jump(0);
      window.setTimeout(() => backToHero(), SWEEP_MS + 380);
      return;
    }
    st.heroGone = false;
    const hero = heroRef.current;
    const scene = heroSceneRef.current;
    const mark = heroMarkRef.current;
    hero?.classList.remove('off');
    hero?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 750,
      easing: 'cubic-bezier(.4,0,.2,1)',
      fill: 'both',
    });
    scene?.animate([{ transform: 'scale(1.035)' }, { transform: 'scale(1)' }], {
      duration: 750,
      easing: 'cubic-bezier(.4,0,.2,1)',
      fill: 'both',
    });
    mark?.animate(
      [
        { opacity: 0, transform: 'translateY(-10px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { delay: 225, duration: 520, easing: EASE_ENTER, fill: 'both' }
    );
    window.setTimeout(() => {
      setIsPre(true);
    }, 300);
  }, [clearAuto, jump]);

  // Intro load sequence
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    const st = stateRef.current;
    const intro = introRef.current;
    const scene = heroSceneRef.current;
    const reduced = prefersReducedMotion();
    let autoRevealTimer: number | null = null;

    const endIntro = () => {
      if (st.introEnded) return;
      st.introEnded = true;
      document.body.classList.remove('locked');

      if (reduced) {
        intro?.classList.add('gone');
        wordRefs.current.forEach((s) => {
          if (s) s.style.opacity = '1';
        });
        if (taglineRef.current) taglineRef.current.style.opacity = '0.92';
        window.setTimeout(() => reveal(), 600);
        return;
      }

      intro?.classList.add('out');
      scene?.animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], {
        duration: 1100,
        easing: 'cubic-bezier(.22,.8,.3,1)',
        fill: 'both',
      });
      intro?.animate(
        [
          { opacity: 1 },
          { opacity: 1, offset: 0.15 },
          { opacity: 0 },
        ],
        { duration: 680, easing: 'ease-out', fill: 'both' }
      );
      window.setTimeout(() => intro?.classList.add('gone'), 720);

      wordRefs.current.forEach((span, i) => {
        span?.animate(
          [
            { opacity: 0, transform: 'translateY(.18em)', filter: 'blur(8px)' },
            { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
          ],
          { delay: 650 + i * 70, duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }
        );
      });

      taglineRef.current?.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 0.92, transform: 'translateY(0)' },
        ],
        { delay: 1350, duration: 800, easing: 'ease-out', fill: 'both' }
      );

      autoRevealTimer = window.setTimeout(() => {
        if (!st.heroGone) reveal();
      }, 3100);
    };

    if (reduced) {
      endIntro();
      return;
    }

    document.body.classList.add('locked');
    const t = window.setTimeout(endIntro, 2400);
    return () => {
      window.clearTimeout(t);
      if (autoRevealTimer !== null) window.clearTimeout(autoRevealTimer);
      document.body.classList.remove('locked');
    };
  }, [reveal]);

  // Reveal Observer for #lab and #menu .rv elements
  useEffect(() => {
    const nodes = document.querySelectorAll('.rv');
    if (prefersReducedMotion()) {
      nodes.forEach((n) => n.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            const idx = Number(el.dataset.rvIdx ?? '0');
            window.setTimeout(() => el.classList.add('in'), (idx % 2) * 140);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.12 }
    );
    nodes.forEach((n, idx) => {
      (n as HTMLElement).dataset.rvIdx = String(idx);
      io.observe(n);
    });
    return () => io.disconnect();
  }, []);

  // Resize listener for thumbnail underline
  useEffect(() => {
    const onResize = () => moveThumbLine(stateRef.current.idx);
    window.addEventListener('resize', onResize);
    moveThumbLine(0);
    return () => window.removeEventListener('resize', onResize);
  }, [moveThumbLine]);

  // Keyboard shortcuts (Ctrl+K palette, Arrow keys for slider)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (stateRef.current.modalOpen) return;

      const slider = sliderRef.current;
      const top = slider ? slider.getBoundingClientRect().top : 0;
      if (!stateRef.current.heroGone) {
        if (['ArrowRight', 'ArrowDown', ' '].includes(e.key)) {
          e.preventDefault();
          reveal();
        }
        return;
      }
      if (Math.abs(top) < window.innerHeight * 0.4) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          step(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          step(-1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reveal, step]);

  // Non-passive wheel routing matching Chaverse impulse / sustained detection
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const st = stateRef.current;
      if (st.modalOpen) return; // Allow normal scroll inside drawers/palette
      if (document.body.classList.contains('locked') || st.snapping) {
        e.preventDefault();
        return;
      }

      const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const mult = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1;
      const d = raw * mult;
      const a = Math.abs(d);
      if (a < 1) return;

      const now = performance.now();
      if (now - st.wheelLastTs > 180) {
        st.wheelHistory = [];
        st.wheelArmed = true;
      }
      st.wheelLastTs = now;

      const prev = st.wheelHistory.slice(-4);
      const avg = prev.length ? prev.reduce((s, v) => s + v, 0) / prev.length : 0;
      const last = prev.length ? prev[prev.length - 1]! : 0;
      if (prev.length && a < last * 0.97) st.wheelArmed = true;

      const isImpulse = st.wheelArmed && (!prev.length || a > avg * 1.35 + 2);
      if (isImpulse) st.wheelArmed = false;

      const isSustained =
        prev.length >= 2 && a >= avg * 0.98 && a >= 8 && now - st.lastStepAt >= 1100;

      st.wheelHistory = [...st.wheelHistory.slice(-7), a];

      const slider = sliderRef.current;
      const labEl = document.querySelector<HTMLElement>('#lab');
      const menu = menuRef.current;
      const top = slider ? slider.getBoundingClientRect().top : 0;

      if (!st.heroGone) {
        e.preventDefault();
        if (isImpulse || isSustained) reveal();
        return;
      }

      if (top > 2) {
        if (d > 0) {
          e.preventDefault();
          animScroll(window.scrollY + top, 950);
        }
        return;
      }

      if (top < -2) {
        if (d < 0 && Math.abs(top) <= window.innerHeight * 1.05) {
          e.preventDefault();
          animScroll(0, 950);
        }
        return;
      }

      e.preventDefault();
      if (!isImpulse && !isSustained) return;
      if (d > 0 && st.idx === SIGNATURES.length - 1) {
        if (isImpulse && (labEl || menu)) animScroll((labEl ?? menu)!.offsetTop, 1050);
      } else if (d < 0 && st.idx === 0) {
        if (isImpulse) backToHero();
      } else {
        step(d > 0 ? 1 : -1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [animScroll, backToHero, reveal, step]);

  // Pointer drag/swipe on slider
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    const st = stateRef.current;
    st.dragging = true;
    st.dragFired = false;
    st.dragStartX = e.clientX;
    st.dragStartY = e.clientY;
    if (e.pointerType === 'mouse') sliderRef.current?.classList.add('drag');
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const st = stateRef.current;
    if (!st.dragging || st.dragFired) return;
    const dx = e.clientX - st.dragStartX;
    const dy = e.clientY - st.dragStartY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
      st.dragFired = true;
      if (!st.heroGone) {
        reveal();
      } else {
        step(dx < 0 ? 1 : -1);
      }
    }
  };

  const endDrag = () => {
    stateRef.current.dragging = false;
    sliderRef.current?.classList.remove('drag');
  };

  const openDrawerTab = (tab: DrawerTabId) => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const handleSelectSlideFromExternal = (idx: number) => {
    window.scrollTo(0, 0);
    if (!stateRef.current.heroGone) {
      reveal();
      window.setTimeout(() => jump(idx), 450);
    } else {
      jump(idx);
    }
  };

  const currentItem = catalog[currentIdx] ?? catalog[0]!;

  return (
    <>
      {/* 1. Intro walk-in overlay */}
      <div className="k-intro" ref={introRef} aria-hidden="true">
        <img className="k-intro-img" src={HERO_MEDIA.introUrl} alt="" />
      </div>

      {/* 2 & 3. Hero layered OVER Slider */}
      <div className="k-stage-wrap" id="top">
        <section
          className="k-hero"
          ref={heroRef}
          onClick={reveal}
          aria-label="Kora Roastery & Bakehouse Hero"
        >
          <div className="k-hero-scene" ref={heroSceneRef}>
            <img className="k-hero-bg" src={HERO_MEDIA.heroUrl} alt="Kora Roastery lacquer-red stage" />
            <div className="k-hero-item-wrap">
              <img
                className="k-hero-item"
                src={HERO_MEDIA.heroItemUrl}
                alt="Single-origin pour-over carafe and tasting cup"
              />
            </div>
          </div>

          <PetalsCanvas countDesktop={22} countMobile={12} />

          <div className="k-hero-mark" ref={heroMarkRef}>
            <h1 className="k-word">
              {WORDMARK.split('').map((ch, i) => (
                <span key={i} ref={(el) => { wordRefs.current[i] = el; }}>
                  {ch}
                </span>
              ))}
            </h1>
            <p className="k-tagline" ref={taglineRef}>
              <span className="k-gu-hero">સ્વાગત</span> · INDIAN SINGLE-ESTATE COFFEE &amp; BAKEHOUSE · AHMEDABAD
            </p>
            <span className="k-hero-cta">SCROLL OR TAP TO ENTER</span>
          </div>
        </section>

        <section
          id="teas"
          className={`k-slider ${isPre ? 'pre' : ''} ${currentItem.theme === 'dark' ? 'dark' : ''}`}
          ref={sliderRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Signature coffees and bakehouse slider"
        >
          <div className="k-layers">
            {catalog.map((item, idx) => (
              <div
                key={item.id}
                ref={(el) => { layerRefs.current[idx] = el; }}
                className={`k-layer ${item.theme === 'dark' ? 'dark' : ''} ${idx === currentIdx ? 'current' : ''}`}
              >
                <div className="k-mover">
                  <div className="k-clip">
                    <div className="k-inner">
                      <img className="k-plate" src={item.plateUrl} alt="" />

                      <div className="k-head">
                        <div className="k-eyebrow">
                          <span>No. {item.number}</span>
                          <i />
                          <span>{item.region}</span>
                        </div>
                        <div className="k-sub">{item.subtitle}</div>
                        <h2 className="k-title">
                          {item.title.split(' ').map((word, wIdx) => (
                            <b className="w" key={wIdx}>
                              {word.split('').map((letter, lIdx) => (
                                <span key={lIdx}>{letter}</span>
                              ))}
                            </b>
                          ))}
                        </h2>
                        <div className="k-tag">{item.tagline}</div>
                      </div>

                      <div className="k-ings" aria-label="Tasting notes">
                        {item.notes.map((note, nIdx) => (
                          <div className="k-ing" key={note}>
                            <div className="k-ing-disc">0{nIdx + 1}</div>
                            <span>{note}</span>
                          </div>
                        ))}
                      </div>

                      <div className="k-wmk" aria-hidden="true">
                        {item.watermark}
                      </div>

                      <div className="k-bowl">
                        <div className="k-rings" aria-hidden="true">
                          <i />
                          <i />
                        </div>
                        <img src={item.itemUrl} alt={item.title} />
                      </div>

                      <div className="k-side">
                        <p>{item.description}</p>
                        <div className="k-price">
                          ₹{item.priceInr}
                          {item.soldOut ? <span className="k-soldout-pill">SOLD OUT</span> : null}
                        </div>
                        <div className="k-side-btns">
                          <button
                            type="button"
                            className="k-btn"
                            onClick={() => openDrawerTab(item.ctaTab)}
                          >
                            <span>{item.ctaLabel}</span>
                            <svg width="7" height="8" viewBox="0 0 7 8" aria-hidden="true">
                              <path d="M0 0L7 4L0 8Z" fill="currentColor" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="k-btn k-btn-ghost"
                            disabled={item.soldOut}
                            onClick={() => addToBag(item)}
                          >
                            <span>{item.soldOut ? 'SOLD OUT' : '+ BAG'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <img className="k-smear" src={HERO_MEDIA.smearUrl} alt="" aria-hidden="true" />
                </div>
              </div>
            ))}
          </div>

          <div className="k-stripes l" aria-hidden="true" />
          <div className="k-stripes r" aria-hidden="true" />

          <nav className="k-nav" aria-label="Primary">
            <button type="button" className="k-logo" onClick={backToHero}>
              KORA
            </button>

            <div className="k-links">
              <button type="button" onClick={backToHero}>HOME</button>
              <a href="#about" className="hide-sm">ABOUT</a>
              <a href="#lab" className="hide-sm">LAB</a>
              <a href="#origins" className="hide-sm">ORIGINS</a>
              <a href="#menu" className="hide-sm">MENU</a>
              <a href="#contact" className="hide-sm">CONTACT</a>
              <button type="button" onClick={() => openDrawerTab('bookings')}>RESERVE</button>
              <button type="button" onClick={() => openDrawerTab('studio')}>DESK</button>
            </div>

            <div className="k-nav-right">
              <button
                type="button"
                className="k-live-pill"
                onClick={() => openDrawerTab('live-floor')}
                title="Open Live Floor & Batch Countdowns"
              >
                <span className={`k-live-dot ${floor.occupancy}`} />
                <span style={{ textTransform: 'uppercase' }}>
                  {floor.occupancy} · {floor.seatedGuests}/{floor.maxCapacity}
                </span>
              </button>
              <button
                type="button"
                className="k-live-pill"
                onClick={() => setBagOpen(true)}
                title="Open Counter Pickup Bag"
              >
                BAG ({bagCount})
              </button>
              <button
                type="button"
                className="k-live-pill"
                onClick={() => setPaletteOpen(true)}
                title="Quick Jump (Ctrl+K)"
              >
                ⌘K
              </button>
            </div>
          </nav>

          <div className="k-bar">
            <div className="k-count">
              <b>{currentItem.number}</b>
              <i />
              <small>0{SIGNATURES.length}</small>
            </div>

            <div className="k-rail">
              <button
                type="button"
                className="k-arrow"
                aria-label="Previous signature item"
                onClick={() => step(-1)}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M9 2L4 7L9 12" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              </button>

              <div className="k-thumbwrap">
                <div className="k-thumbs">
                  {SIGNATURES.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      ref={(el) => { thumbRefs.current[idx] = el; }}
                      className={`k-thumb ${idx === currentIdx ? 'on' : ''}`}
                      aria-label={`View ${item.title}`}
                      onClick={() => jump(idx)}
                    >
                      <img src={item.itemUrl} alt="" />
                    </button>
                  ))}
                </div>
                <div className="k-tl" ref={tlRef} aria-hidden="true" />
              </div>

              <button
                type="button"
                className="k-arrow"
                aria-label="Next signature item"
                onClick={() => step(1)}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M5 2L10 7L5 12" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              </button>
            </div>

            <div className="k-hint">
              <svg width="40" height="8" viewBox="0 0 40 8" aria-hidden="true">
                <path d="M40 4H2M6 1L2 4L6 7" fill="none" stroke="currentColor" strokeWidth="1" />
              </svg>
              <span>DRAG TO EXPLORE</span>
            </div>
          </div>

          <PetalsCanvas countDesktop={8} countMobile={5} className="k-petals-slider" />
        </section>
      </div>

      {cms.bannerEnabled && cms.bannerText.trim() && !bannerDismissed ? (
        <div className="k-top-banner" role="region" aria-label="Roastery announcement">
          <span>{cms.bannerText}</span>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => setBannerDismissed(true)}
          >
            ×
          </button>
        </div>
      ) : null}

      {/* 4. Discovery Lab: Flavor Matchmaker, Roast Curve & Live Crowd */}
      <RoasteryLabSection
        onJumpToSlide={handleSelectSlideFromExternal}
        onAddToBag={addToBag}
        onOpenDrawer={openDrawerTab}
      />

      {/* 5. Indian Single-Estate Origins & Weekend Courtyard Calendar */}
      <IndianHeritageSection
        onJumpToSlide={handleSelectSlideFromExternal}
        onOpenDrawer={openDrawerTab}
      />

      {/* 6. Editorial Menu Section */}
      <section id="menu" className="k-menu" ref={menuRef}>
        <div className="k-grain" aria-hidden="true" />
        <div
          className="k-corner l"
          style={{ backgroundImage: `url(${HERO_MEDIA.branchCornerUrl})` }}
          aria-hidden="true"
        />
        <div
          className="k-corner r"
          style={{ backgroundImage: `url(${HERO_MEDIA.branchCornerUrl})` }}
          aria-hidden="true"
        />

        <div className="k-mhead">
          <div>
            <div className="k-meyebrow rv">
              <span>OUR MENU</span>
              <i />
              <span>SINDHU BHAVAN ROAD</span>
            </div>
            <h2 className="rv">
              SIX POURS.
              <em>SIX RITUALS.</em>
            </h2>
          </div>
          <p className="rv">
            Single-origin Indian coffee roasted in small batches, paired with naturally leavened
            sourdough loaves, cardamom tarts, and slow-baked patisserie from our deck ovens in
            Bodakdev, Ahmedabad.
          </p>
        </div>

        <div className="k-cards">
          {catalog.map((item) => {
            const diet = SIGNATURE_DIETARY[item.id];
            return (
              <article className="k-card rv" key={item.id}>
                <div className="k-cimg">
                  <img src={item.itemUrl} alt={item.title} />
                </div>
                {diet ? (
                  <div className="k-card-diet">
                    <span className={`k-veg-dot ${diet.eggless ? 'eggless' : 'vegan'}`} aria-hidden="true" />
                    <span>{diet.badge}</span>
                    {diet.jainFriendly ? <span>· JAIN OK</span> : null}
                  </div>
                ) : null}
                <h3>
                  {item.shortTitle}
                  {item.soldOut ? <span className="k-soldout-pill">SOLD OUT</span> : null}
                </h3>
                <p>
                  {item.menuLine1}
                  <br />
                  {item.menuLine2}
                </p>
                <div className="k-card-actions-row">
                  <button
                    type="button"
                    className="k-card-action"
                    disabled={item.soldOut}
                    onClick={() => addToBag(item)}
                  >
                    {item.soldOut ? 'SOLD OUT TODAY' : `₹${item.priceInr} · + ADD TO BAG`}
                  </button>
                  <button
                    type="button"
                    className="k-card-action subtle"
                    onClick={() => openDrawerTab(item.ctaTab)}
                  >
                    {item.ctaLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 7. About & Contact Sections */}
      <AboutAndContactSection onOpenDrawer={openDrawerTab} />

      {/* 8. Indian House Specials, Guest Notes, Visit SBR & Trust/Policies */}
      <VisitAndTrustSection onOpenDrawer={openDrawerTab} />

      <PickupBagDrawer
        open={bagOpen}
        items={bagItems}
        catalog={catalog}
        onClose={() => setBagOpen(false)}
        onUpdateQty={updateBagQty}
        onAddSuggested={(item) => addToBag(item)}
        onOrderComplete={handleOrderComplete}
        onClear={() => setBagItems([])}
      />

      <RoasteryDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        cms={cms}
        onUpdateCms={updateCms}
        onResetCms={resetCms}
        onSelectTab={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectSlide={handleSelectSlideFromExternal}
        onOpenDrawer={openDrawerTab}
        onJumpMenu={() => menuRef.current?.scrollIntoView({ behavior: 'smooth' })}
      />
    </>
  );
}
