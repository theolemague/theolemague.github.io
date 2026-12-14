import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Color, Group, MathUtils, Mesh, MeshBasicMaterial } from 'three';

import { Body, COLORS } from '../../utils/world-system';

const RULE = new Color(COLORS.rule);
const PRIMARY_DIM = new Color(COLORS.primaryDim);
const PRIMARY = new Color(COLORS.primary);

const REVEAL_SECONDS = 1.2;

interface PlanetProps {
  body: Body;
  aimed: boolean;
}

const Planet = ({ body, aimed }: PlanetProps) => {
  const { t } = useTranslation();

  const groupRef = useRef<Group>(null);
  const coreRef = useRef<Mesh>(null);
  const shellRef = useRef<Mesh>(null);
  const lit = useRef(0);
  // a body is not rendered until its galaxy is revealed, so mounting is the reveal:
  // it swells into place once, easing out so it settles rather than snapping
  const reveal = useRef(0);

  const isLink = body.kind === 'link';
  const isStar = body.kind === 'star';

  useFrame((_, delta) => {
    if (!groupRef.current || !coreRef.current || !shellRef.current) return;

    reveal.current = Math.min(reveal.current + delta / REVEAL_SECONDS, 1);
    groupRef.current.scale.setScalar(1 - Math.pow(1 - reveal.current, 3));

    coreRef.current.rotation.y += delta * (isLink ? 0.4 : 0.07);
    lit.current = MathUtils.damp(lit.current, aimed ? 1 : 0, 8, delta);

    // a link is always faintly amber, so you can tell what is worth shooting at a
    // glance; aiming at anything warms it the rest of the way
    const shell = shellRef.current.material as MeshBasicMaterial;
    shell.color.lerpColors(isLink ? PRIMARY_DIM : RULE, PRIMARY, lit.current);
    shell.opacity = isStar ? 0.18 + lit.current * 0.3 : 0.55 + lit.current * 0.35;
  });

  // above the body and clear of the reticle ring around it, so the sight stays visible
  const tooltip = aimed && (
    <Html position={[0, body.radius + 2.6, 0]} zIndexRange={[40, 30]} pointerEvents="none">
      <div className="w-72 max-w-[78vw] -translate-x-1/2 -translate-y-full border-l border-primary bg-canvas/92 p-4 backdrop-blur-sm">
        {body.eyebrow && <p className="label text-faint">{body.eyebrow}</p>}
        <p className="mt-1 text-[0.9375rem] text-ink" style={{ fontStretch: '105%', letterSpacing: '-0.012em' }}>
          {body.label}
        </p>
        {body.description && <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">{body.description}</p>}
        {body.details.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1.5">
            {body.details.map(detail => (
              <li key={detail} className="flex gap-2.5 text-[0.8125rem] text-muted">
                <span aria-hidden="true" className="mt-[0.45rem] h-1 w-1 shrink-0 bg-primary" />
                {detail}
              </li>
            ))}
          </ul>
        )}
        {isLink && <p className="label mt-3 text-primary">{t('fun.shoot-to-open')}</p>}
      </div>
    </Html>
  );

  // a star is light rather than rock: a bright core in a soft halo, no shell. It
  // carries no label of its own, the galaxy name already floats above it
  if (isStar) {
    return (
      <group ref={groupRef} position={body.position}>
        <mesh ref={coreRef}>
          <sphereGeometry args={[body.radius, 24, 24]} />
          <meshBasicMaterial color={COLORS.ink} />
        </mesh>
        <mesh ref={shellRef} scale={1.9}>
          <sphereGeometry args={[body.radius, 24, 24]} />
          <meshBasicMaterial transparent color={COLORS.rule} opacity={0.25} depthWrite={false} />
        </mesh>
        {tooltip}
      </group>
    );
  }

  return (
    <group ref={groupRef} position={body.position}>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[body.radius, isLink ? 0 : 1]} />
        <meshStandardMaterial color={COLORS.surface} flatShading roughness={0.85} metalness={0.05} />
      </mesh>

      <mesh ref={shellRef} scale={1.08}>
        <icosahedronGeometry args={[body.radius, isLink ? 0 : 1]} />
        <meshBasicMaterial wireframe transparent color={isLink ? COLORS.primaryDim : COLORS.rule} opacity={0.55} />
      </mesh>

      {/* the card takes the label's place while aimed at */}
      {!aimed && (
        <Html center distanceFactor={26} position={[0, body.radius + 1.8, 0]} zIndexRange={[20, 0]} pointerEvents="none">
          <span className={`label whitespace-nowrap ${isLink ? 'text-primary-dim' : 'text-faint'}`}>
            {body.label}
            {isLink && ' ↗'}
          </span>
        </Html>
      )}

      {tooltip}
    </group>
  );
};

export default Planet;
