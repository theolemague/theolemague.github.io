import { AnimatePresence, motion } from 'framer-motion';
import { RefObject, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Body, Galaxy, Telemetry } from '../../utils/world-system';

const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;

interface ReadoutsProps {
  telemetry: RefObject<Telemetry>;
  galaxies: Galaxy[];
}

// the instrument block: speed, the galaxy you are in, and a needle to the nearest
// other one. Written straight to the DOM because these change sixty times a second
// and none of it belongs in React state.
const Readouts = ({ telemetry, galaxies }: ReadoutsProps) => {
  const { t } = useTranslation();
  const speedRef = useRef<HTMLSpanElement>(null);
  const zoneRef = useRef<HTMLSpanElement>(null);
  const needleRef = useRef<HTMLSpanElement>(null);
  const targetRef = useRef<HTMLSpanElement>(null);
  const distanceRef = useRef<HTMLSpanElement>(null);
  const warningRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      const { speed, zoneId, targetId, targetDistance, targetBearing, outOfRange } = telemetry.current;
      const zone = galaxies.find(galaxy => galaxy.id === zoneId);
      const target = galaxies.find(galaxy => galaxy.id === targetId);

      if (speedRef.current) speedRef.current.textContent = String(Math.round(speed)).padStart(2, '0');
      if (zoneRef.current) zoneRef.current.textContent = zone ? zone.label : '—';
      if (needleRef.current) needleRef.current.style.transform = `rotate(${targetBearing}rad)`;
      if (targetRef.current) targetRef.current.textContent = target ? target.label : '—';
      if (distanceRef.current) distanceRef.current.textContent = String(Math.round(targetDistance)).padStart(3, '0');
      if (warningRef.current) warningRef.current.hidden = !outOfRange;

      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [telemetry, galaxies]);

  return (
    <div className="flex flex-col gap-2">
      <p ref={warningRef} hidden className="label text-primary">
        {t('fun.out-of-range')}
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-rule pt-3">
        <span className="label flex items-baseline gap-2 text-faint">
          {t('fun.speed')}
          <span ref={speedRef} className="text-ink">
            00
          </span>
        </span>
        <span className="label flex items-baseline gap-2 text-faint">
          {t('fun.zone')}
          <span ref={zoneRef} className="text-ink" />
        </span>
        <span className="label flex items-baseline gap-2 text-faint">
          {t('fun.target')}
          <span ref={needleRef} aria-hidden="true" className="inline-block text-primary">
            ↑
          </span>
          <span ref={targetRef} className="text-ink" />
          <span ref={distanceRef} className="text-faint" />
        </span>
      </div>
    </div>
  );
};

export interface OpenedLink {
  body: Body;
  blocked: boolean;
}

interface HudProps {
  telemetry: RefObject<Telemetry>;
  galaxies: Galaxy[];
  fireRequest: RefObject<boolean>;
  openedLink: OpenedLink | null;
  hasFlown: boolean;
}

const Hud = ({ telemetry, galaxies, fireRequest, openedLink, hasFlown }: HudProps) => {
  const { t } = useTranslation();

  return (
    <>
      {/* the overlay itself never takes the pointer, so a drag anywhere still flies */}
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-end px-6 pt-20 pb-24 md:px-12 md:pb-8">
        <footer className="flex items-end justify-between gap-6">
          <Readouts telemetry={telemetry} galaxies={galaxies} />
          <AnimatePresence>
            {!hasFlown && !IS_TOUCH && (
              <motion.p exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="label hidden max-w-[18rem] text-right text-muted md:block">
                {t('fun.hint')}
              </motion.p>
            )}
          </AnimatePresence>
          {/* no space bar under a thumb */}
          <button
            type="button"
            onPointerDown={() => {
              fireRequest.current = true;
            }}
            onPointerUp={() => {
              fireRequest.current = false;
            }}
            onPointerLeave={() => {
              fireRequest.current = false;
            }}
            className="label pointer-events-auto hidden size-16 shrink-0 items-center justify-center rounded-[2px] border border-primary text-primary select-none touch-none active:bg-primary/20 pointer-coarse:flex">
            {t('fun.fire')}
          </button>
        </footer>
      </div>

      {/* under a thumb the footer has no room, so the touch hint sits at the top */}
      <AnimatePresence>
        {!hasFlown && IS_TOUCH && (
          <motion.p exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="label pointer-events-none fixed inset-x-0 top-8 z-30 px-6 text-center text-muted">
            {t('fun.hint-touch')}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {openedLink && (
          <motion.div
            key={`${openedLink.body.id}-${openedLink.blocked}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-x-0 top-28 z-40 flex justify-center px-6">
            {openedLink.blocked ? (
              <p className="label flex items-center gap-3 border-b border-primary pb-2 text-faint">
                {t('fun.blocked')}
                <a href={openedLink.body.url} target="_blank" rel="noreferrer" className="pointer-events-auto text-primary">
                  {openedLink.body.label} ↗
                </a>
              </p>
            ) : (
              <p className="label border-b border-primary pb-2 text-primary">
                {t('fun.opening')} · {openedLink.body.label} ↗
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Hud;
