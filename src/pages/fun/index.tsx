import { Canvas } from '@react-three/fiber';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';

import { buildParcours } from '@/data/parcours';
import { getTheme } from '@/utils/theme';
import Hud, { OpenedLink } from '../../components/fun/hud';
import Scene from '../../components/fun/scene';
import { Body, buildSystem, Telemetry } from '../../utils/world-system';

// DESIGN.md: no WebGL, or a stated preference for less motion, falls back to the
// serious version entirely rather than to a degraded flight
const isFlightSupported = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
};

const Fun = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const [flightSupported] = useState(isFlightSupported);
  const [hasFlown, setHasFlown] = useState(false);
  const [aimedId, setAimedId] = useState<string | null>(null);
  // the galaxies only appear once the presentation has been shot: the first thing
  // the flight teaches is that you can fire
  const [revealed, setRevealed] = useState(false);
  const [openedLink, setOpenedLink] = useState<OpenedLink | null>(null);
  const telemetry = useRef<Telemetry>({ speed: 0, zoneId: null, targetId: null, targetDistance: 0, targetBearing: 0, outOfRange: false });
  const fireRequest = useRef(false);
  const lastOpened = useRef({ url: '', time: 0 });

  // space is dark whatever the rest of the site is doing. Not stored, so the choice
  // made on the serious version comes back untouched on the way out.
  useEffect(() => {
    if (!flightSupported) return;
    const previousTheme = getTheme();
    document.documentElement.dataset.theme = 'dark';
    return () => {
      document.documentElement.dataset.theme = previousTheme;
    };
  }, [flightSupported]);

  // a blocked link stays up long enough to be clicked by hand instead
  useEffect(() => {
    if (!openedLink) return;
    const timer = setTimeout(() => setOpenedLink(null), openedLink.blocked ? 8000 : 3000);
    return () => clearTimeout(timer);
  }, [openedLink]);

  const parcours = buildParcours(lang, t('ui.present'));
  const { galaxies, bodies } = buildSystem(lang, parcours, {
    pro: t('fun.galaxies.pro'),
    perso: t('fun.galaxies.perso'),
    parcours: t('fun.galaxies.parcours'),
    contact: t('fun.galaxies.contact'),
  });

  // runs inside the frame loop, close enough to the key press that the browser still
  // counts it as the visitor's own action — when it does not, the HUD offers the link
  const handleHit = (body: Body) => {
    if (body.id === 'intro') setRevealed(true);
    if (!body.url) return;

    const now = performance.now();
    // a burst of shots on one link opens it once
    if (lastOpened.current.url === body.url && now - lastOpened.current.time < 2000) return;
    lastOpened.current = { url: body.url, time: now };

    if (body.url.startsWith('mailto:')) {
      window.location.href = body.url;
      setOpenedLink({ body, blocked: false });
      return;
    }

    const opened = window.open(body.url, '_blank');
    if (opened) opened.opener = null;
    setOpenedLink({ body, blocked: !opened });
  };

  if (!flightSupported) return <Navigate to="/serious" replace />;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="px-6 md:px-12 fixed inset-0 touch-none">
      {/* flat keeps tone mapping off, so the amber lands on screen as the exact
          value DESIGN.md specifies rather than a filmic approximation of it */}
      <Canvas flat dpr={[1, window.innerWidth < 768 ? 1.25 : 2]} camera={{ fov: 62, near: 0.1, far: 700 }}>
        <Scene
          galaxies={revealed ? galaxies : []}
          bodies={revealed ? bodies : bodies.filter(body => body.id === 'intro')}
          revealed={revealed}
          telemetry={telemetry}
          fireRequest={fireRequest}
          aimedId={aimedId}
          onAim={setAimedId}
          onHit={handleHit}
          onFirstFlight={() => setHasFlown(true)}
        />
      </Canvas>
      <Hud telemetry={telemetry} galaxies={revealed ? galaxies : []} fireRequest={fireRequest} openedLink={openedLink} hasFlown={hasFlown} />
    </motion.div>
  );
};

export default Fun;
