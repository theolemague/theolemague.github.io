import { Grid, Html } from '@react-three/drei';
import { RefObject, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { Body, COLORS, Galaxy, Telemetry } from '../../utils/world-system';
import Planet from './planet';
import Ship from './ship';

const STAR_COUNT = 900;

const Starfield = () => {
  const positions = useMemo(() => {
    const array = new Float32Array(STAR_COUNT * 3);
    for (let index = 0; index < STAR_COUNT; index++) {
      // a flattened shell well outside the system, so no star ever ends up
      // sitting between the ship and a planet
      const radius = 200 + Math.random() * 180;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      array[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      array[index * 3 + 1] = radius * Math.cos(phi) * 0.5;
      array[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    return array;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      {/* muted rather than white, and out of the fog, so the stars stay warm */}
      <pointsMaterial color={COLORS.muted} size={1.1} sizeAttenuation transparent opacity={0.7} depthWrite={false} fog={false} />
    </points>
  );
};

interface SceneProps {
  galaxies: Galaxy[];
  bodies: Body[];
  revealed: boolean;
  telemetry: RefObject<Telemetry>;
  fireRequest: RefObject<boolean>;
  aimedId: string | null;
  onAim: (id: string | null) => void;
  onHit: (body: Body) => void;
  onFirstFlight: () => void;
}

const Scene = ({ galaxies, bodies, revealed, telemetry, fireRequest, aimedId, onAim, onHit, onFirstFlight }: SceneProps) => {
  const { t } = useTranslation();

  return (
    <>
      <color attach="background" args={[COLORS.canvas]} />
      <fog attach="fog" args={[COLORS.canvas, 80, 320]} />

      <ambientLight intensity={0.4} />
      <directionalLight position={[40, 60, 20]} intensity={1.2} color={COLORS.ink} />

      <Starfield />

      {/* the navigation plane, sunk below the flight path so speed has something to
        read against — empty space on its own gives no sense of moving at all */}
      <Grid
        position={[0, -7, 0]}
        cellSize={5}
        cellThickness={0.5}
        cellColor="#241f1c"
        sectionSize={25}
        sectionThickness={0.8}
        sectionColor={COLORS.rule}
        fadeDistance={190}
        fadeStrength={1.2}
        infiniteGrid
      />

      {/* each galaxy is a hairline boundary on the flight plane with its name over it */}
      {galaxies.map(galaxy => (
        <group key={galaxy.id} position={galaxy.position}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[galaxy.radius, 0.06, 6, 128]} />
            <meshBasicMaterial color={COLORS.rule} />
          </mesh>
          <Html center distanceFactor={60} position={[0, 10, 0]} zIndexRange={[10, 0]} pointerEvents="none">
            <span className="display whitespace-nowrap text-4xl text-ink/70">{galaxy.label}</span>
          </Html>
        </group>
      ))}

      {/* the onboarding: until the presentation is shot, it asks to be */}
      {!revealed && (
        <Html center distanceFactor={26} position={[0, 8.5, 0]} zIndexRange={[20, 0]} pointerEvents="none">
          <div className="flex flex-col items-center gap-3 whitespace-nowrap">
            <span className="display animate-pulse text-3xl text-primary">{t('fun.shoot-me')}</span>
            {/* the key on a keyboard, the on-screen button under a thumb */}
            <kbd className="label rounded-[2px] border border-primary px-4 py-1.5 text-primary pointer-coarse:hidden">{t('fun.space')}</kbd>
            <span className="label hidden text-primary pointer-coarse:inline">↘ {t('fun.fire')}</span>
          </div>
        </Html>
      )}

      {/* during the onboarding the presentation's card would sit on top of "Shoot me", so
          it waits for the first hit */}
      {bodies.map(body => (
        <Planet key={body.id} body={body} aimed={revealed && aimedId === body.id} />
      ))}

      <Ship galaxies={galaxies} bodies={bodies} telemetry={telemetry} fireRequest={fireRequest} onAim={onAim} onHit={onHit} onFirstFlight={onFirstFlight} />
    </>
  );
};

export default Scene;
