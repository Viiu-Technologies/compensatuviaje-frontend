import React, { useEffect, useRef, useState } from 'react';
import { Card, cx } from '../ui';

export interface IndexedSection {
  id: string;
  label: string;
  title: string;
  text?: React.ReactNode;
  aside?: React.ReactNode;
  content: React.ReactNode;
}

/** La sección que se está leyendo: la última cuyo inicio pasó el 40 % de la pantalla. */
const useActiveSection = (ids: string[]) => {
  const [active, setActive] = useState(ids[0]);
  // Mientras dura un salto del índice manda la sección elegida, aunque no alcance a llegar arriba.
  const jump = useRef<number | undefined>(undefined);
  const holdJump = (ms: number) => {
    window.clearTimeout(jump.current);
    jump.current = window.setTimeout(() => { jump.current = undefined; }, ms);
  };
  const key = ids.join(' ');

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      if (jump.current !== undefined) return holdJump(200);
      const list = key.split(' ');
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const passed = list.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.4);
      setActive(atEnd ? list[list.length - 1] : passed[passed.length - 1] ?? list[0]);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      window.clearTimeout(jump.current);
    };
  }, [key]);

  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    holdJump(600);
    setActive(id);
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };
  return { active, goTo };
};

/** Página de secciones con un índice que marca la que se está leyendo. */
const SectionIndex: React.FC<{ label: string; sections: IndexedSection[] }> = ({ label, sections }) => {
  const { active, goTo } = useActiveSection(sections.map((s) => s.id));
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const box = nav.current;
    if (link && box && box.scrollWidth > box.clientWidth) box.scrollTo({ left: link.offsetLeft - 16 });
  }, [active]);

  return (
    <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <nav
        ref={nav}
        aria-label={label}
        className="sticky top-16 z-20 -mx-4 flex gap-1 overflow-x-auto border-b border-gray-200 px-4 max-lg:bg-white sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:border-0 lg:px-0"
      >
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            aria-current={active === s.id ? 'true' : undefined}
            onClick={(e) => { e.preventDefault(); goTo(s.id); }}
            className={cx(
              'flex min-h-11 flex-shrink-0 items-center border-0 px-3 text-sm no-underline transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700',
              active === s.id
                ? 'font-semibold text-gray-900 shadow-[inset_0_-2px_0_#073d3d] lg:shadow-[inset_2px_0_0_#073d3d]'
                : 'text-gray-600 hover:text-gray-900 lg:shadow-[inset_1px_0_0_#ccd8d7]',
            )}
          >
            {s.label}
          </a>
        ))}
      </nav>
      <div className="flex min-w-0 flex-col gap-5">
        {sections.map((s) => (
          <section key={s.id} id={s.id} tabIndex={-1} aria-labelledby={`${s.id}-t`} className="scroll-mt-32 outline-none! lg:scroll-mt-24">
            <Card className="p-5 sm:p-8" as="div">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id={`${s.id}-t`} className="m-0 text-xl font-semibold leading-snug text-gray-900">{s.title}</h2>
                  {s.text && <p className="m-0 mt-1 max-w-[60ch] text-sm text-gray-600">{s.text}</p>}
                </div>
                {s.aside}
              </div>
              {s.content}
            </Card>
          </section>
        ))}
      </div>
    </div>
  );
};

export default SectionIndex;
