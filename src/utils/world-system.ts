import CONTENT from '@/data/content';
import { ParcoursEntry } from '@/data/parcours';
import { Link } from '@/data/parse-content';

export interface Galaxy {
  id: string;
  label: string;
  position: [number, number, number];
  radius: number;
}

// everything the ship can aim at: a star names its galaxy, a planet holds one
// element of the content, a link is a body you can shoot to open its url
export interface Body {
  id: string;
  kind: 'star' | 'planet' | 'link';
  eyebrow: string;
  label: string;
  description: string;
  details: string[];
  url: string;
  position: [number, number, number];
  radius: number;
}

interface Element {
  eyebrow: string;
  label: string;
  description: string;
  details: string[];
  url: string;
  links: Link[];
}

// three cannot parse oklch, so each token is read off a hidden probe and handed to
// the canvas, which gives it back as plain sRGB hex. index.css stays the only place
// a colour is written down. The probe is pinned to the dark theme because the flight
// is a night instrument view — the page can go light, space does not.
const CONTEXT = document.createElement('canvas').getContext('2d')!;

const PROBE = document.createElement('div');
PROBE.dataset.theme = 'dark';
PROBE.style.display = 'none';
document.body.appendChild(PROBE);

const readToken = (token: string) => {
  CONTEXT.fillStyle = getComputedStyle(PROBE).getPropertyValue(token);
  return CONTEXT.fillStyle as string;
};

export const COLORS = {
  canvas: readToken('--color-canvas'),
  surface: readToken('--color-surface'),
  ink: readToken('--color-ink'),
  muted: readToken('--color-muted'),
  faint: readToken('--color-faint'),
  rule: readToken('--color-rule'),
  primary: readToken('--color-primary'),
  primaryDim: readToken('--color-primary-dim'),
};

PROBE.remove();

const GALAXY_DISTANCE = 85;
const PLANET_RADIUS = 2.4;
const LINK_RADIUS = 1.1;
const LINK_DISTANCE = 5.5;

export const FLIGHT_BOUNDS = 150;

// the presentation sits alone at the centre, and the four galaxies sit on the
// diagonals around it, each one a ring of planets with its links orbiting outside
export const buildSystem = (lang: 'fr' | 'en', parcours: ParcoursEntry[], labels: Record<string, string>) => {
  const { name, role, intro, sections } = CONTENT[lang];

  const groups: { id: string; label: string; elements: Element[] }[] = [
    {
      id: 'pro',
      label: labels.pro,
      elements: sections.projects.entries.map(entry => ({ eyebrow: entry.subtitle, label: entry.title, description: entry.description, details: [], url: '', links: entry.links })),
    },
    {
      id: 'perso',
      label: labels.perso,
      elements: sections['side-projects'].entries.map(entry => ({
        eyebrow: entry.subtitle,
        label: entry.title,
        description: entry.description,
        details: [],
        url: '',
        links: entry.links,
      })),
    },
    {
      id: 'parcours',
      label: labels.parcours,
      elements: parcours.map(entry => ({
        eyebrow: `${entry.period} · ${entry.city}`,
        label: entry.title,
        description: entry.subtitle,
        details: entry.details,
        url: '',
        links: [],
      })),
    },
    {
      id: 'contact',
      label: labels.contact,
      elements: sections.contact.links.map(link => ({ eyebrow: link.label, label: link.text, description: '', details: [], url: link.url, links: [] })),
    },
  ];

  const galaxies: Galaxy[] = [];
  const bodies: Body[] = [{ id: 'intro', kind: 'planet', eyebrow: role, label: name, description: intro, details: [], url: '', position: [0, 0, 0], radius: 4 }];

  groups.forEach((group, groupIndex) => {
    const angle = Math.PI / 4 + (groupIndex * Math.PI) / 2;
    const centreX = Math.cos(angle) * GALAXY_DISTANCE;
    const centreZ = Math.sin(angle) * GALAXY_DISTANCE;
    const orbit = 8 + group.elements.length * 2.2;
    galaxies.push({ id: group.id, label: group.label, position: [centreX, 0, centreZ], radius: orbit + LINK_DISTANCE + 4 });
    bodies.push({
      id: `${group.id}-star`,
      kind: 'star',
      eyebrow: labels.galaxy,
      label: group.label,
      description: '',
      details: [],
      url: '',
      position: [centreX, 0, centreZ],
      radius: 1.8,
    });

    group.elements.forEach((element, index) => {
      const elementAngle = angle + (index / group.elements.length) * Math.PI * 2;
      const x = centreX + Math.cos(elementAngle) * orbit;
      const z = centreZ + Math.sin(elementAngle) * orbit;
      const id = `${group.id}-${index}`;
      const { links, ...fields } = element;
      bodies.push({ id, kind: element.url ? 'link' : 'planet', ...fields, position: [x, 0, z], radius: element.url ? 2 : PLANET_RADIUS });

      links.forEach((link, linkIndex) => {
        const linkAngle = elementAngle + (linkIndex - (links.length - 1) / 2) * 0.6;
        bodies.push({
          id: `${id}-link-${linkIndex}`,
          kind: 'link',
          eyebrow: element.label,
          label: link.text,
          description: '',
          details: [],
          url: link.url,
          position: [x + Math.cos(linkAngle) * LINK_DISTANCE, 0, z + Math.sin(linkAngle) * LINK_DISTANCE],
          radius: LINK_RADIUS,
        });
      });
    });
  });

  return { galaxies, bodies };
};

// written by the ship every frame and read by the HUD on its own animation frame —
// piloting readouts change too fast to run through React state
export interface Telemetry {
  speed: number;
  zoneId: string | null;
  targetId: string | null;
  targetDistance: number;
  // clockwise-positive, measured from straight ahead: the HUD needle rotates by
  // this directly, so it is stored in screen terms rather than world terms
  targetBearing: number;
  outOfRange: boolean;
}
