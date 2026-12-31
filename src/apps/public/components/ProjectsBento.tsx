import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { HiArrowRight, HiShieldCheck, HiLocationMarker } from 'react-icons/hi';
import { FaTree, FaCheck } from 'react-icons/fa';
import { getPublicProjects, type B2CProject } from '../../b2c/services/b2cApi';
import { formatCLPPerTon } from '../../../utils/currency';
import { gsap, useGsapReveal, reveal, sectionTimeline } from '../hooks/useGsapReveal';
import { horizontalRail } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import { scrollToY } from '../hooks/smoothScroll';
import ClampText from './landing/ClampText';
import './ProjectsBento.css';

export interface ProjectData {
  id: string;
  title: string;
  location: string;
  category: string;
  badge: string;
  sdgs: string[];
  priceLabel: string;
  metricLabel: string;
  metricValue: string;
  description: string;
  imageUrl: string | null;
  href: string;
  ctaLabel: string;
}

const TYPE_LABELS: Record<string, string> = {
  reforestation: 'Reforestación',
  conservation: 'Conservación',
  clean_water: 'Agua limpia',
  water_security: 'Seguridad hídrica',
  circular_economy: 'Economía circular',
  waste_management: 'Gestión de residuos',
  energy_efficiency: 'Eficiencia energética',
  social_housing: 'Vivienda social',
  community_development: 'Desarrollo comunitario',
  renewable_energy: 'Energía renovable',
  biodiversity: 'Biodiversidad',
};

// Respaldo cuando la API no responde o aún no hay proyectos publicados. Son
// ejemplos del tipo de proyecto que evaluamos, no proyectos cargados en la
// plataforma: por eso no llevan sello de Veritas AI y su CTA lleva a la
// calculadora en vez de a compensar en un proyecto que no existe.
const REFERENCE_PROJECTS: ProjectData[] = [
  {
    id: 'ref-patagonia',
    title: 'Reforestación de ecosistemas nativos',
    location: 'Aysén, Chile',
    category: 'Soluciones basadas en la naturaleza',
    badge: 'Proyecto de referencia',
    sdgs: ['ODS 13: Acción Climática', 'ODS 15: Vida Terrestre'],
    priceLabel: 'Según proyecto',
    metricLabel: 'Tipo de impacto',
    metricValue: 'Captura de carbono',
    description: 'Restauración ecológica con especies nativas (lenga, coihue y ñirre) en cuencas degradadas, protegiendo biodiversidad y capturando carbono de largo plazo.',
    imageUrl: '/images/projects/ref-patagonia.webp',
    href: '/calculadora',
    ctaLabel: 'Simular impacto',
  },
  {
    id: 'ref-atacama',
    title: 'Energía solar fotovoltaica',
    location: 'Desierto de Atacama, Chile',
    category: 'Transición energética',
    badge: 'Proyecto de referencia',
    sdgs: [],
    priceLabel: 'Según proyecto',
    metricLabel: 'Tipo de impacto',
    metricValue: 'Emisiones evitadas',
    description: 'Generación solar de alta radiación que reemplaza generación térmica a carbón en la red eléctrica.',
    imageUrl: '/images/projects/ref-atacama.webp',
    href: '/calculadora',
    ctaLabel: 'Simular impacto',
  },
  {
    // Antes "Turberas de Magallanes" con una foto de una higuera tropical:
    // la imagen no correspondía al proyecto.
    id: 'ref-bosque-nativo',
    title: 'Conservación de bosque nativo',
    location: 'Sur de Chile',
    category: 'Conservación',
    badge: 'Proyecto de referencia',
    sdgs: [],
    priceLabel: 'Según proyecto',
    metricLabel: 'Tipo de impacto',
    metricValue: 'Carbono conservado',
    description: 'Protección de bosque nativo frente a la tala y los incendios, manteniendo el carbono almacenado y el hábitat de especies endémicas.',
    imageUrl: '/images/projects/ref-bosque-nativo.webp',
    href: '/calculadora',
    ctaLabel: 'Simular impacto',
  },
];

// coBenefits llega como string[] o como { beneficio: true } (ver B2CProjectsPage).
const coBenefitChips = (raw: unknown): string[] => {
  if (Array.isArray(raw)) return raw.map(String);
  if (raw && typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>).filter(([, v]) => v).map(([k]) => k);
  }
  return [];
};

// impact_unit llega como texto libre desde el admin (p. ej. "tree"): se
// traducen las unidades conocidas, con singular y plural.
const UNIT_LABELS: Record<string, [string, string]> = {
  tree: ['árbol', 'árboles'],
  trees: ['árbol', 'árboles'],
  arbol: ['árbol', 'árboles'],
  árbol: ['árbol', 'árboles'],
  árboles: ['árbol', 'árboles'],
  panel: ['panel', 'paneles'],
  panels: ['panel', 'paneles'],
  paneles: ['panel', 'paneles'],
  hectare: ['ha', 'ha'],
  hectares: ['ha', 'ha'],
  ha: ['ha', 'ha'],
  m2: ['m²', 'm²'],
  m3: ['m³', 'm³'],
  ton: ['t', 't'],
  tons: ['t', 't'],
  t: ['t', 't'],
};

const formatUnits = (n: number, unit: string | null): string => {
  const [one, many] = UNIT_LABELS[(unit ?? '').trim().toLowerCase()] ?? [unit || 'unidad', unit || 'unidades'];
  return `${n.toLocaleString('es-CL')} ${n === 1 ? one : many}`;
};

const toProjectData = (p: B2CProject): ProjectData => ({
  id: p.id,
  title: p.name,
  location: [p.region, p.country].filter(Boolean).join(', '),
  category: TYPE_LABELS[p.projectType] ?? p.projectType,
  badge: p.veritasAI ? 'Verificado · Veritas AI' : 'Proyecto aprobado',
  sdgs: coBenefitChips(p.coBenefits).slice(0, 2),
  priceLabel: formatCLPPerTon(p.pricePerTonCLP),
  metricLabel: p.isSoldOut ? 'Disponibilidad' : 'Disponible este mes',
  metricValue: p.isSoldOut
    ? 'Agotado este mes'
    : formatUnits(p.availableUnits, p.impact_unit),
  description: p.description ?? '',
  imageUrl: p.photos?.[0]?.thumbnailUrl ?? p.photos?.[0]?.url ?? null,
  href: `/b2c/calculator?projectId=${encodeURIComponent(p.id)}`,
  ctaLabel: 'Compensar en este proyecto',
});

const ProjectImage: React.FC<{ src: string | null; alt: string; className: string }> = ({ src, alt, className }) =>
  src ? (
    <img src={src} alt={alt} className={className} loading="lazy" />
  ) : (
    <div className={`${className} pb-media-placeholder`} aria-hidden="true">
      <FaTree />
    </div>
  );

type CardProps = { project: ProjectData; isReference: boolean };

const FeaturedCard: React.FC<CardProps> = ({ project, isReference }) => (
  <article className="pb-card pb-card--featured" data-spotlight="card">
    <div className="pb-card-media">
      <ProjectImage src={project.imageUrl} alt={project.title} className="pb-card-img" />
      <div className="pb-card-overlay" />
      <div className="pb-card-badges">
        <span className={`pb-badge ${isReference ? 'pb-badge--reference' : 'pb-badge--standard'}`}>
          {!isReference && <HiShieldCheck aria-hidden="true" />}
          {project.badge}
        </span>
      </div>
    </div>

    <div className="pb-card-body">
      <div className="pb-meta-top">
        {project.location && (
          <span className="pb-location">
            <HiLocationMarker aria-hidden="true" />
            {project.location}
          </span>
        )}
        <span className="pb-category">{project.category}</span>
      </div>

      <h3 className="pb-card-title">{project.title}</h3>
      <p className="pb-card-desc">{project.description}</p>

      {/* Tags ODS / co-beneficios */}
      {project.sdgs.length > 0 && (
        <div className="pb-sdgs">
          {project.sdgs.map((sdg) => (
            <span key={sdg} className="pb-sdg-tag">
              <FaCheck aria-hidden="true" />
              {sdg}
            </span>
          ))}
        </div>
      )}

      {/* Métricas y Acción */}
      <div className="pb-card-footer">
        <div className="pb-metric-block">
          <span className="pb-metric-label">{project.metricLabel}</span>
          <span className="pb-metric-value">{project.metricValue}</span>
        </div>

        <div className="pb-price-block">
          <span className="pb-price-label">Precio por tonelada</span>
          <span className="pb-price-value">{project.priceLabel}</span>
        </div>

        <Link to={project.href} className="pb-action-btn">
          <FaTree aria-hidden="true" />
          <span>{project.ctaLabel}</span>
          <HiArrowRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  </article>
);

const SideCard: React.FC<CardProps> = ({ project, isReference }) => (
  <article className="pb-card pb-card--side" data-spotlight="card">
    <div className="pb-side-media">
      <ProjectImage src={project.imageUrl} alt={project.title} className="pb-side-img" />
      <div className="pb-side-badges">
        <span className={`pb-badge ${isReference ? 'pb-badge--reference' : 'pb-badge--standard'}`}>
          {!isReference && <HiShieldCheck aria-hidden="true" />}
          {project.badge}
        </span>
      </div>
    </div>

    <div className="pb-side-content">
      {project.location && (
        <div className="pb-meta-top">
          <span className="pb-location">
            <HiLocationMarker aria-hidden="true" />
            {project.location}
          </span>
        </div>
      )}

      <h3 className="pb-side-title">{project.title}</h3>
      <p className="pb-side-desc">{project.description}</p>

      <div className="pb-side-footer">
        <div className="pb-side-metric">
          <span className="pb-metric-label">{project.metricLabel}</span>
          <span className="pb-metric-val-sm">{project.metricValue}</span>
        </div>

        <div className="pb-side-price">
          <span className="pb-side-price-tag">{project.priceLabel}</span>
          <Link to={project.href} className="pb-side-link">
            <span>{isReference ? 'Simular impacto' : 'Elegir proyecto'}</span>
            <HiArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  </article>
);

/**
 * Cuándo el portafolio se recorre de lado: pantallas anchas y con alto para que
 * una tarjeta entera quepa fija en pantalla. En móvil, pantallas bajas o con
 * prefers-reduced-motion queda el bento normal.
 */
const RAIL_QUERY = '(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)';

const subscribeRail = (notify: () => void) => {
  const mq = window.matchMedia(RAIL_QUERY);
  mq.addEventListener('change', notify);
  return () => mq.removeEventListener('change', notify);
};
const useRailLayout = () =>
  useSyncExternalStore(subscribeRail, () => window.matchMedia(RAIL_QUERY).matches, () => false);

const pad2 = (n: number) => String(n).padStart(2, '0');

export const ProjectsBento: React.FC = () => {
  // null = cargando
  const [projects, setProjects] = useState<ProjectData[] | null>(null);
  const [isReference, setIsReference] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPublicProjects()
      .then((list) => {
        if (cancelled) return;
        // Primero los que tienen stock disponible este mes.
        const sorted = [...list].sort((a, b) => Number(a.isSoldOut) - Number(b.isSoldOut));
        if (sorted.length > 0) {
          setProjects(sorted.slice(0, 3).map(toProjectData));
        } else {
          setProjects(REFERENCE_PROJECTS);
          setIsReference(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setProjects(REFERENCE_PROJECTS);
        setIsReference(true);
      });
    return () => { cancelled = true; };
  }, []);

  // Solo la cabecera: las tarjetas llegan después, cuando responde la API.
  const scopeRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root)
      .add(tituloVivo(root, '.pb-title'), 0.05)
      .add(reveal(root, '.pb-lede', 'text'), 0.35);
  }, []);

  const featured = projects?.[0];
  const sideProjects = projects?.slice(1) ?? [];
  const count = projects?.length ?? 0;

  // Con una sola tarjeta no hay nada que recorrer.
  const rail = useRailLayout() && (projects === null || count >= 2);
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const railCount = projects?.length ?? 3;

  // Sin recorrido horizontal: cada foto se abre como la ventanilla del comienzo
  // y el texto de la tarjeta llega desde el lado.
  useLayoutEffect(() => {
    const section = scopeRef.current;
    if (rail || !projects || !section) return;
    const mm = gsap.matchMedia(section);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray<HTMLElement>('.pb-card').forEach((card) => {
        const media = card.querySelector('.pb-card-media, .pb-side-media');
        const trigger = { trigger: card, start: 'top 95%', end: 'top 25%', scrub: 0.5 };
        if (media) {
          gsap.fromTo(
            media,
            { clipPath: 'inset(16% 34% 16% 34% round 240px)' },
            { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power1.inOut', scrollTrigger: trigger },
          );
          gsap.fromTo(
            media.querySelector('img'),
            { objectPosition: '50% 0%' },
            { objectPosition: '50% 100%', ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } },
          );
        }
        gsap.fromTo(
          card.querySelectorAll('.pb-card-body > *, .pb-side-content > *'),
          { x: 90, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, ease: 'power2.out', stagger: 0.12, scrollTrigger: { ...trigger, end: 'top 35%' } },
        );
      });
    });
    return () => mm.revert();
  }, [rail, projects, scopeRef]);

  // El scroll vertical desliza las tarjetas de lado y mueve el indicador.
  useLayoutEffect(() => {
    const section = scopeRef.current;
    const railEl = railRef.current;
    const track = trackRef.current;
    if (!rail || !section || !railEl || !track) return;
    return horizontalRail(
      section,
      railEl,
      track,
      (progress) => {
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${progress})`;
        if (counterRef.current) counterRef.current.textContent = pad2(Math.round(progress * (railCount - 1)) + 1);
      },
      // La foto de cada tarjeta se descubre de izquierda a derecha mientras la
      // tarjeta entra por el borde de la pantalla. Se recorta el marco de la
      // foto y no la imagen, que ya tiene su zoom al pasar el mouse.
      (containerAnimation) => {
        const frames = [...track.querySelectorAll<HTMLElement>('.pb-card-media')];
        const wipes = frames.map((frame) =>
          gsap.fromTo(
            frame,
            { clipPath: 'inset(0% 100% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              ease: 'none',
              scrollTrigger: { containerAnimation, trigger: frame, start: 'left 100%', end: 'left 82%', scrub: true },
            },
          ),
        );
        return () => {
          wipes.forEach((wipe) => {
            wipe.scrollTrigger?.kill();
            wipe.kill();
          });
          gsap.set(frames, { clearProps: 'clipPath' });
        };
      },
    );
    // `projects`: al llegar de la API, las tarjetas reemplazan a los esqueletos.
  }, [rail, railCount, projects, scopeRef]);

  // Con el teclado, el foco puede caer en una tarjeta que aún no pasó: se lleva
  // el scroll hasta el punto del recorrido donde esa tarjeta queda a la vista.
  const revealFocused = (e: React.FocusEvent<HTMLDivElement>) => {
    const section = scopeRef.current;
    const railEl = railRef.current;
    const track = trackRef.current;
    const card = (e.target as HTMLElement).closest<HTMLElement>('.pb-card');
    if (!section || !railEl || !track || !card) return;
    // El navegador intenta mostrarla desplazando la ventana recortada.
    railEl.scrollLeft = 0;
    const travel = Math.max(1, track.offsetWidth - railEl.clientWidth);
    const offset = Math.min(travel, Math.max(0, card.offsetLeft - 40));
    const shown = -Number(gsap.getProperty(track, 'x'));
    if (Math.abs(offset - shown) < 8) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    scrollToY(sectionTop + offset);
  };

  const header = (
    <header className="pb-header">
      <div className="pb-title-row">
        <h2 className="pb-title">
          Proyectos concretos, evaluados antes de recibir tu compensación.
        </h2>
        {/* La nota va fuera del párrafo: la animación divide el párrafo en
            palabras, y React no puede insertar después un hijo dentro de él. */}
        <div>
          <ClampText className="pb-lede" lines={2}>
            Cada proyecto pasa por Veritas AI, nuestra certificación agéntica que evalúa su
            evidencia documental, y por una revisión humana antes de poder recibir compensaciones.
          </ClampText>
          {isReference && (
            <p className="pb-reference-note">
              Los proyectos de abajo son ejemplos de referencia del tipo de iniciativa que evaluamos.
            </p>
          )}
        </div>
      </div>
      {rail && (
        <div className="pb-rail-progress" aria-hidden="true">
          <span ref={counterRef}>01</span>
          <span className="pb-rail-progress__bar">
            <span ref={fillRef} className="pb-rail-progress__fill" />
          </span>
          <span>{pad2(railCount)}</span>
        </div>
      )}
    </header>
  );

  if (rail) {
    return (
      <section ref={scopeRef} className="pb-section pb-section--rail" id="proyectos" aria-label="Portafolio de proyectos de compensación">
        <div className="pb-pin">
          <div className="pb-rail-layout">
            {header}
            <div ref={railRef} className="pb-rail">
              <div
                ref={trackRef}
                className="pb-track"
                onFocus={revealFocused}
                aria-busy={projects ? undefined : true}
              >
                {projects
                  ? projects.map((proj) => <FeaturedCard key={proj.id} project={proj} isReference={isReference} />)
                  : [0, 1, 2].map((i) => <div key={i} className="pb-skeleton pb-skeleton--featured" />)}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={scopeRef} className="pb-section" id="proyectos" aria-label="Portafolio de proyectos de compensación">
      <div className="pb-container">
        {header}

        {!featured ? (
          <div className="pb-grid pb-grid--loading" aria-busy="true" aria-label="Cargando proyectos">
            <div className="pb-skeleton pb-skeleton--featured" />
            <div className="pb-side-column">
              <div className="pb-skeleton" />
              <div className="pb-skeleton" />
            </div>
          </div>
        ) : (
        /* Layout según la cantidad de proyectos: el bento (1 destacado + 2
           laterales) solo con 3. Con 2, una tarjeta lateral sola se estiraba
           hasta la altura de la destacada y quedaba un hueco; ahora van dos
           tarjetas iguales. Con 1, una sola tarjeta centrada. */
        count >= 3 ? (
          <div className="pb-grid">
            <FeaturedCard project={featured} isReference={isReference} />
            <div className="pb-side-column">
              {sideProjects.map((proj) => (
                <SideCard key={proj.id} project={proj} isReference={isReference} />
              ))}
            </div>
          </div>
        ) : (
          <div className={`pb-grid ${count === 2 ? 'pb-grid--pair' : 'pb-grid--solo'}`}>
            {projects?.map((proj) => (
              <FeaturedCard key={proj.id} project={proj} isReference={isReference} />
            ))}
          </div>
        )
        )}
      </div>
    </section>
  );
};

export default ProjectsBento;
