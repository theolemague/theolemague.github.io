import { useFrame, useThree } from '@react-three/fiber';
import { RefObject, useEffect, useRef } from 'react';
import { Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, Plane, PointLight, Raycaster, Vector2, Vector3 } from 'three';

import { Body, COLORS, FLIGHT_BOUNDS, Galaxy, Telemetry } from '../../utils/world-system';

const MAX_SPEED = 26;
const ACCELERATION = 34;
const TURN_RATE = 2.1;
const DRAG = 1.1;
const BRAKE_DRAG = 3.6;
const MAX_BANK = 0.55;
const CAMERA_BACK = 13;
const CAMERA_HEIGHT = 5.4;
const CAMERA_LOOKAHEAD = 7;
const PROJECTILE_SPEED = 80;
const PROJECTILE_LIFE = 1.2;
const FIRE_COOLDOWN = 0.2;
const PROJECTILE_POOL = 12;
// as far as a shot travels, so whatever the sight says it is on, a shot can reach
const AIM_RANGE = PROJECTILE_SPEED * PROJECTILE_LIFE;
const RETICLE_REST = 30;
// the vertical field of view on a landscape screen. A phone held upright would see a
// sliver of space at the same angle, so there the view widens to keep roughly this
// much across, up to a limit past which the edges start to stretch
const FIELD_OF_VIEW = 62;
const MAX_FIELD_OF_VIEW = 88;

const LEFT_KEYS = ['a', 'q', 'arrowleft'];
const RIGHT_KEYS = ['d', 'arrowright'];
const THRUST_KEYS = ['w', 'z', 'arrowup'];
const BRAKE_KEYS = ['s', 'arrowdown'];
const FIRE_KEY = ' ';

// heading 0 points down +Z, and grows clockwise seen from above. The flight
// starts just off the presentation, facing it.
const createFlight = () => {
  const position = new Vector3(-6, 0, 32);
  return {
    position,
    heading: Math.atan2(-position.x, -position.z),
    velocity: new Vector3(),
    roll: 0,
    throttle: 0,
    hasFlown: false,
  };
};

interface ShipProps {
  galaxies: Galaxy[];
  bodies: Body[];
  telemetry: RefObject<Telemetry>;
  fireRequest: RefObject<boolean>;
  onAim: (id: string | null) => void;
  onHit: (body: Body) => void;
  onFirstFlight: () => void;
}

const Ship = ({ galaxies, bodies, telemetry, fireRequest, onAim, onHit, onFirstFlight }: ShipProps) => {
  const { camera, gl, size } = useThree();

  const shipRef = useRef<Group>(null);
  const rollRef = useRef<Group>(null);
  const glowRef = useRef<Mesh>(null);
  const plumeRef = useRef<Mesh>(null);
  const engineLightRef = useRef<PointLight>(null);

  const projectileRefs = useRef<(Mesh | null)[]>([]);
  const reticleRef = useRef<Mesh>(null);

  const flight = useRef(createFlight());
  const keys = useRef(new Set<string>());
  // the one finger that steers: a second one on the fire button must not move the ship
  const steeringPointer = useRef<number | null>(null);
  const pointerNdc = useRef(new Vector2());

  const raycaster = useRef(new Raycaster());
  const flightPlane = useRef(new Plane(new Vector3(0, 1, 0), 0));
  const steerTarget = useRef(new Vector3());
  const forward = useRef(new Vector3());
  const cameraGoal = useRef(new Vector3());
  const lookGoal = useRef(new Vector3());
  const homeward = useRef(new Vector3());
  const projectiles = useRef(Array.from({ length: PROJECTILE_POOL }, () => ({ active: false, position: new Vector3(), velocity: new Vector3(), life: 0 })));
  const cooldown = useRef(0);
  const aimedId = useRef<string | null>(null);
  const reticleGoal = useRef(new Vector3());

  useEffect(() => {
    const { position, heading } = flight.current;
    camera.position.set(position.x - Math.sin(heading) * CAMERA_BACK, CAMERA_HEIGHT, position.z - Math.cos(heading) * CAMERA_BACK);
  }, [camera]);

  useEffect(() => {
    const perspective = camera as PerspectiveCamera;
    const aspect = size.width / size.height;
    const halfHeight = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)) * Math.max(1, 1.4 / aspect);
    perspective.fov = aspect >= 1 ? FIELD_OF_VIEW : Math.min(MathUtils.radToDeg(Math.atan(halfHeight)) * 2, MAX_FIELD_OF_VIEW);
    perspective.updateProjectionMatrix();
  }, [camera, size]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      keys.current.add(event.key.toLowerCase());
      // the arrows and space would otherwise scroll the page under the canvas
      if (event.key.startsWith('Arrow') || event.key === FIRE_KEY) event.preventDefault();
    };
    const handleKeyUp = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    // a key held while the tab loses focus never reports its release
    const handleBlur = () => keys.current.clear();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  useEffect(() => {
    const canvas = gl.domElement;

    const readPointer = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      pointerNdc.current.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    };
    const handleDown = (event: PointerEvent) => {
      if (steeringPointer.current !== null) return;
      steeringPointer.current = event.pointerId;
      readPointer(event);
      canvas.setPointerCapture(event.pointerId);
    };
    const handleMove = (event: PointerEvent) => {
      if (event.pointerId !== steeringPointer.current) return;
      readPointer(event);
    };
    const handleUp = (event: PointerEvent) => {
      if (event.pointerId !== steeringPointer.current) return;
      steeringPointer.current = null;
    };

    canvas.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      canvas.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    if (!shipRef.current || !rollRef.current || !plumeRef.current || !glowRef.current || !engineLightRef.current) return;

    // a backgrounded tab returns one enormous delta, which would teleport the ship
    const delta = Math.min(rawDelta, 0.05);
    const ship = flight.current;
    const pressed = keys.current;

    let turn = 0;
    if (LEFT_KEYS.some(key => pressed.has(key))) turn += 1;
    if (RIGHT_KEYS.some(key => pressed.has(key))) turn -= 1;
    let thrust = THRUST_KEYS.some(key => pressed.has(key)) ? 1 : 0;
    const braking = BRAKE_KEYS.some(key => pressed.has(key));

    // holding the pointer steers toward wherever it lands on the flight plane,
    // which is the same gesture on a mouse and under a thumb
    if (steeringPointer.current !== null) {
      raycaster.current.setFromCamera(pointerNdc.current, camera);
      if (raycaster.current.ray.intersectPlane(flightPlane.current, steerTarget.current)) {
        const desired = Math.atan2(steerTarget.current.x - ship.position.x, steerTarget.current.z - ship.position.z);
        const difference = desired - ship.heading;
        turn = MathUtils.clamp(Math.atan2(Math.sin(difference), Math.cos(difference)) * 2.2, -1, 1);
        thrust = 1;
      }
    }

    if (!ship.hasFlown && (thrust > 0 || turn !== 0)) {
      ship.hasFlown = true;
      onFirstFlight();
    }

    ship.heading += turn * TURN_RATE * delta;
    forward.current.set(Math.sin(ship.heading), 0, Math.cos(ship.heading));
    ship.velocity.addScaledVector(forward.current, thrust * ACCELERATION * delta);
    ship.velocity.multiplyScalar(Math.exp(-(braking ? BRAKE_DRAG : DRAG) * delta));
    if (ship.velocity.length() > MAX_SPEED) ship.velocity.setLength(MAX_SPEED);

    const distanceFromCentre = Math.hypot(ship.position.x, ship.position.z);
    const outOfRange = distanceFromCentre > FLIGHT_BOUNDS;
    // the edge of the system is a tow home, not a wall — you can always fly out
    // a little, you just cannot get lost out there
    if (outOfRange) {
      homeward.current.set(ship.position.x, 0, ship.position.z).normalize();
      ship.velocity.addScaledVector(homeward.current, -(distanceFromCentre - FLIGHT_BOUNDS) * 1.6 * delta);
    }

    ship.position.addScaledVector(ship.velocity, delta);

    shipRef.current.position.copy(ship.position);
    shipRef.current.rotation.y = ship.heading;
    ship.roll = MathUtils.damp(ship.roll, -turn * MAX_BANK, 6, delta);
    rollRef.current.rotation.z = ship.roll;

    ship.throttle = MathUtils.damp(ship.throttle, thrust, 8, delta);
    plumeRef.current.scale.set(1, 0.15 + ship.throttle * 1.35, 1);
    (plumeRef.current.material as MeshBasicMaterial).opacity = ship.throttle * 0.3;
    glowRef.current.scale.setScalar(0.75 + ship.throttle * 0.5);
    engineLightRef.current.intensity = 1.2 + ship.throttle * 2.5;

    cameraGoal.current.copy(ship.position).addScaledVector(forward.current, -CAMERA_BACK);
    cameraGoal.current.y = CAMERA_HEIGHT;
    camera.position.lerp(cameraGoal.current, 1 - Math.exp(-4 * delta));
    lookGoal.current.copy(ship.position).addScaledVector(forward.current, CAMERA_LOOKAHEAD);
    camera.lookAt(lookGoal.current);

    // a shot leaves the nose and keeps the ship's own speed, so firing while flying
    // fast does not leave the bolt behind
    cooldown.current -= delta;
    if ((pressed.has(FIRE_KEY) || fireRequest.current) && cooldown.current <= 0) {
      const projectile = projectiles.current.find(item => !item.active);
      if (projectile) {
        projectile.active = true;
        projectile.life = PROJECTILE_LIFE;
        projectile.position.copy(ship.position).addScaledVector(forward.current, 1.6);
        projectile.velocity.copy(forward.current).multiplyScalar(PROJECTILE_SPEED).add(ship.velocity);
        cooldown.current = FIRE_COOLDOWN;
      }
    }

    projectiles.current.forEach((projectile, index) => {
      const mesh = projectileRefs.current[index];
      if (!mesh) return;
      if (!projectile.active) {
        mesh.visible = false;
        return;
      }

      projectile.life -= delta;
      projectile.position.addScaledVector(projectile.velocity, delta);

      // any body but a star stops a shot; the page decides what a hit means
      const hit = bodies.find(body => body.kind !== 'star' && Math.hypot(projectile.position.x - body.position[0], projectile.position.z - body.position[2]) < body.radius + 1);
      if (hit || projectile.life <= 0) projectile.active = false;
      if (hit) onHit(hit);

      mesh.visible = projectile.active;
      mesh.position.copy(projectile.position);
      mesh.rotation.y = Math.atan2(projectile.velocity.x, projectile.velocity.z);
    });

    // the sight follows the line of fire: the nearest body that line crosses is the
    // one aimed at, and the reticle settles around it; with nothing on the line it
    // rests a fixed distance ahead
    let aimed: Body | null = null;
    let aimedAlong = AIM_RANGE;
    for (const body of bodies) {
      const offsetX = body.position[0] - ship.position.x;
      const offsetZ = body.position[2] - ship.position.z;
      const along = offsetX * forward.current.x + offsetZ * forward.current.z;
      const across = Math.abs(offsetX * forward.current.z - offsetZ * forward.current.x);
      // a star only marks the centre of its galaxy, it is not something to read
      if (body.kind === 'star' || along <= 0 || along >= aimedAlong || across > body.radius + 1) continue;
      aimed = body;
      aimedAlong = along;
    }

    const nextAimedId = aimed ? aimed.id : null;
    if (aimedId.current !== nextAimedId) {
      aimedId.current = nextAimedId;
      onAim(nextAimedId);
    }

    if (reticleRef.current) {
      if (aimed) reticleGoal.current.set(aimed.position[0], 0, aimed.position[2]);
      else reticleGoal.current.copy(ship.position).addScaledVector(forward.current, RETICLE_REST);
      reticleRef.current.position.lerp(reticleGoal.current, 1 - Math.exp(-18 * delta));
      reticleRef.current.scale.setScalar(MathUtils.damp(reticleRef.current.scale.x, aimed ? aimed.radius + 1.4 : 1, 12, delta));
      reticleRef.current.quaternion.copy(camera.quaternion);
      (reticleRef.current.material as MeshBasicMaterial).opacity = aimed ? 0.95 : 0.5;
    }

    // the zone is the galaxy the ship is flying through; the needle always points at
    // the nearest other one, so it answers "where next" rather than "where am I"
    let zone: Galaxy | null = null;
    let target: Galaxy | null = null;
    let targetDistance = Infinity;
    for (const galaxy of galaxies) {
      const distance = Math.hypot(ship.position.x - galaxy.position[0], ship.position.z - galaxy.position[2]);
      if (distance < galaxy.radius) {
        zone = galaxy;
        continue;
      }
      if (distance >= targetDistance) continue;
      target = galaxy;
      targetDistance = distance;
    }

    telemetry.current.zoneId = zone ? zone.id : null;
    telemetry.current.targetId = target ? target.id : null;
    if (target) {
      const bearing = Math.atan2(target.position[0] - ship.position.x, target.position[2] - ship.position.z) - ship.heading;
      telemetry.current.targetDistance = targetDistance;
      telemetry.current.targetBearing = -Math.atan2(Math.sin(bearing), Math.cos(bearing));
    }

    telemetry.current.speed = ship.velocity.length();
    telemetry.current.outOfRange = outOfRange;
  });

  return (
    <>
      {/* the sight: always on the line of fire, so it is where a shot will go */}
      <mesh ref={reticleRef} renderOrder={10}>
        <ringGeometry args={[0.85, 1, 48]} />
        <meshBasicMaterial color={COLORS.primary} transparent opacity={0.5} depthTest={false} depthWrite={false} fog={false} />
      </mesh>

      {projectiles.current.map((_, index) => (
        <mesh
          key={index}
          ref={mesh => {
            projectileRefs.current[index] = mesh;
          }}
          visible={false}>
          <boxGeometry args={[0.14, 0.14, 1.4]} />
          <meshBasicMaterial color={COLORS.primary} />
        </mesh>
      ))}

      <group ref={shipRef}>
        <group ref={rollRef}>
          {/* a three-sided hull, so its own wireframe reads as the hairline edges
            the rest of the system is drawn with */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.62, 2.4, 3]} />
            <meshStandardMaterial color={COLORS.surface} flatShading roughness={0.6} metalness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={1.02}>
            <coneGeometry args={[0.62, 2.4, 3]} />
            <meshBasicMaterial color={COLORS.primaryDim} wireframe transparent opacity={0.6} />
          </mesh>

          <mesh position={[0, -0.14, -0.5]}>
            <boxGeometry args={[2.5, 0.1, 0.9]} />
            <meshStandardMaterial color={COLORS.surface} flatShading roughness={0.6} metalness={0.2} />
          </mesh>
          <mesh position={[0, -0.14, -0.5]} scale={1.02}>
            <boxGeometry args={[2.5, 0.1, 0.9]} />
            <meshBasicMaterial color={COLORS.primaryDim} wireframe transparent opacity={0.45} />
          </mesh>

          <mesh ref={glowRef} position={[0, 0, -1.28]}>
            <sphereGeometry args={[0.2, 12, 12]} />
            <meshBasicMaterial color={COLORS.primary} transparent opacity={0.95} />
          </mesh>
          <mesh ref={plumeRef} position={[0, 0, -2.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.26, 2.2, 8, 1, true]} />
            <meshBasicMaterial color={COLORS.primary} transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* short reach on purpose: this is the engine lighting its own hull, not a
            lamp that floods whatever planet the ship is parked against */}
          <pointLight ref={engineLightRef} position={[0, 0, -1.6]} color={COLORS.primary} distance={3.2} intensity={1.2} />
        </group>
      </group>
    </>
  );
};

export default Ship;
