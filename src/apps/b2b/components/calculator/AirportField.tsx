import React, { useEffect, useId, useRef, useState } from 'react';
import airportService, { type Airport } from '../../services/airportService';
import { cx, inputCls, labelCls } from '../../ui';

const MIN_CHARS = 2;
const nameOf = (a: Airport) => a.label || `${a.city} (${a.code})`;

/** Buscador de aeropuertos por ciudad o código, usable con teclado. */
const AirportField: React.FC<{
  label: string;
  value: Airport | null;
  onChange: (airport: Airport | null) => void;
}> = ({ label, value, onChange }) => {
  const id = useId();
  const [text, setText] = useState(value ? nameOf(value) : '');
  const [options, setOptions] = useState<Airport[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle');
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (value || text.trim().length < MIN_CHARS) {
      setOptions([]);
      setStatus('idle');
      return;
    }
    let alive = true;
    setStatus('loading');
    const timer = window.setTimeout(() => {
      airportService.searchAirports(text, 8).then((found) => {
        if (!alive) return;
        setOptions(found);
        setActive(0);
        setStatus('done');
      });
    }, 300);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [text, value]);

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (airport: Airport) => {
    setText(nameOf(airport));
    setOpen(false);
    onChange(airport);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return setOpen(false);
    if (!options.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      pick(options[active]);
    }
  };

  const showList = open && options.length > 0;
  const message = status === 'loading' ? 'Buscando aeropuertos' : status === 'done' && options.length === 0 ? 'No encontramos ese aeropuerto. Prueba con la ciudad o su código.' : '';

  return (
    <div className="relative">
      <label htmlFor={id} className={labelCls}>{label}</label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${id}-${active}` : undefined}
        aria-describedby={`${id}-msg`}
        autoComplete="off"
        spellCheck={false}
        placeholder="Ciudad o código, como SCL"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          if (value) onChange(null);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={inputCls}
      />
      <p id={`${id}-msg`} role="status" className={cx('m-0 text-sm text-gray-600', message && 'mt-1.5')}>{message}</p>
      {showList && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 m-0 mt-1 max-h-72 list-none overflow-y-auto overscroll-contain rounded-lg border border-gray-300 bg-white p-1 shadow-lg"
        >
          {options.map((a, i) => (
            <li
              key={a.id || a.code}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown: el blur del campo cerraría la lista antes del clic.
              onMouseDown={(e) => { e.preventDefault(); pick(a); }}
              onMouseMove={() => setActive(i)}
              className={cx('flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 py-2', i === active && 'bg-gray-100')}
            >
              <span className="w-10 flex-shrink-0 text-sm font-semibold text-brand-900">{a.code}</span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-gray-900">{a.city}, {a.country}</span>
                <span className="block truncate text-sm text-gray-600">{a.name}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AirportField;
