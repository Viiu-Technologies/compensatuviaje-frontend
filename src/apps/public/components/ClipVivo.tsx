import { useEffect, useRef, useState } from 'react';
import './ClipVivo.css';

export type Clip = 'calculadora' | 'proyectos' | 'empresas' | 'metodologia' | 'blog' | 'aliados' | 'contacto' | 'pagos' | 'soporte' | 'login';

interface ClipVivoProps {
  nombre: Clip;
  className?: string;
  alt?: string;
  /** Portada de la página: su foto se descarga primero. */
  portada?: boolean;
  /** Una sola pasada y sin botón de pausa, para las vistas previas del menú. */
  unaVez?: boolean;
}

/** Con movimiento reducido o ahorro de datos se queda la foto. */
const quiereVideo = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** Foto que cobra vida: el video se descarga y corre solo mientras está en pantalla. */
const ClipVivo = ({ nombre, className = '', alt = '', portada = false, unaVez = false }: ClipVivoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  // El del login es vertical, porque ocupa media pantalla de alto.
  const [ancho, alto] = nombre === 'login' ? [720, 1280] : [1280, 720];
  const [conVideo] = useState(quiereVideo);
  const [listo, setListo] = useState(false);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || pausado || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([aviso]) => {
      // El navegador puede negar la reproducción (modo de bajo consumo): queda la foto.
      if (aviso.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => {
      io.disconnect();
      video.pause();
    };
  }, [pausado]);

  return (
    <div className={`clip ${className}`}>
      <img
        src={`/clips/${nombre}.webp`}
        alt={alt}
        width={ancho}
        height={alto}
        loading={portada ? 'eager' : 'lazy'}
        fetchPriority={portada ? 'high' : 'auto'}
      />
      {conVideo && (
        <>
          <video
            ref={videoRef}
            className={listo ? 'clip__video clip__video--listo' : 'clip__video'}
            src={`/clips/${nombre}.mp4`}
            width={ancho}
            height={alto}
            muted
            playsInline
            loop={!unaVez}
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setListo(true)}
          />
          {!unaVez && listo && (
            <button type="button" className="clip__pausa" onClick={() => setPausado((p) => !p)}>
              {pausado ? 'Reproducir video' : 'Pausar video'}
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default ClipVivo;
