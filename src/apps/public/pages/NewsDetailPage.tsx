import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  fetchNewsBySlug,
  fetchNewsCategories,
  formatNewsDate,
  getArticleImageUrl,
  type NewsArticleDetail,
  type NewsCategory,
} from '../services/newsService';
import NewsletterSignup from '../components/NewsletterSignup';
import { gsap, sectionTimeline, useGsapReveal } from '../hooks/useGsapReveal';
import { scrubThrough } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import Header from '../components/Header';
import Footer from '../components/Footer';
import '../components/landing/boton.css';
import './BlogPage.css';

/** Ficha de una noticia. El texto del medio original nunca se reproduce: solo se enlaza, con nofollow. */
const NewsDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<NewsArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<NewsCategory[]>([]);

  useEffect(() => {
    let alive = true;
    fetchNewsCategories().then((data) => alive && setCategories(data));
    return () => {
      alive = false;
    };
  }, []);

  const categoryLabel = (slug: string) =>
    categories.find((c) => c.slug === slug)?.label ?? slug.replace(/-/g, ' ');

  useEffect(() => {
    let alive = true;

    const load = async () => {
      if (!slug) return;
      setLoading(true);
      const data = await fetchNewsBySlug(slug);
      if (!alive) return;
      setArticle(data);
      setLoading(false);

      // Los buscadores ven el HTML que arma Express; esto es para quien ya navega.
      if (data) {
        document.title = `${data.title} | CompensaTuViaje`;
        const desc = document.querySelector('meta[name="description"]');
        if (desc && data.summary) desc.setAttribute('content', data.summary.slice(0, 155));
      }
    };

    load();
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="blog-page">
        <Header />
        <main>
          <section className="blog-ficha__cabeza" aria-busy="true">
            <p className="blog-cargando" role="status">Cargando la noticia…</p>
            <div className="blog-card__placeholder-block blog-card__placeholder-block--title" />
            <div className="blog-card__placeholder-block" />
            <div className="blog-card__placeholder-block" />
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="blog-page">
        <Header />
        <main>
          <section className="blog-empty">
            <h1>Noticia no encontrada</h1>
            <p>Puede que la hayamos archivado o que el enlace esté mal escrito.</p>
            <Link to="/blog" className="ctv-boton">
              Ver todas las noticias
            </Link>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  return <Ficha article={article} temas={article.categories.map(categoryLabel).join(', ')} />;
};

const Ficha = ({ article, temas }: { article: NewsArticleDetail; temas: string }) => {
  const fuente = article.source.name ?? 'Fuente sin nombre';
  const fichaRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.05 })
      .add(tituloVivo(root, '.blog-ficha__title'), 0);
    const figura = root.querySelector('.blog-ficha__figure');
    if (figura) {
      gsap.from(figura, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'power3.inOut', delay: 0.15, clearProps: 'clipPath' });
      scrubThrough('.blog-ficha__image', figura, { yPercent: -5 }, { yPercent: 5 });
    }
    gsap.utils.toArray<HTMLElement>('.blog-ficha__puntos li').forEach((li) => {
      gsap.from(li, { x: 80, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 90%' } });
    });
  }, [article.slug]);

  return (
    <div className="blog-page">
      <Header />
      <main>
        <article ref={fichaRef} className="blog-ficha">
          <header className="blog-ficha__cabeza">
            <Link to="/blog" className="ctv-enlace blog-ficha__volver">Todas las noticias</Link>
            <h1 key={article.slug} className="blog-ficha__title">{article.title}</h1>
          </header>

          {/* Las que no son de IA son tarjetas con el mismo titular: aquí lo repetirían. */}
          {article.image?.aiGenerated && (
            <figure className="blog-ficha__figure">
              <img src={article.image.url} alt="" width={1200} height={675} fetchPriority="high" className="blog-ficha__image" />
              <figcaption className="blog-media__ai-tag">Imagen hecha con IA</figcaption>
            </figure>
          )}

          <div className="blog-ficha__cuerpo">
            <div className="blog-ficha__lado">
              <dl className="blog-ficha__datos">
                <div><dt>Fuente</dt><dd>{fuente}</dd></div>
                {article.publishedAt && (
                  <div><dt>Publicada</dt><dd><time dateTime={article.publishedAt}>{formatNewsDate(article.publishedAt)}</time></dd></div>
                )}
                {temas && <div><dt>Temas</dt><dd>{temas}</dd></div>}
              </dl>
              <a href={article.source.url} className="ctv-boton" target="_blank" rel="nofollow noopener noreferrer">
                Leer la nota original
              </a>
            </div>
            <div>
              {article.summary && <p className="blog-ficha__summary">{article.summary}</p>}
              {article.keyPoints.length > 0 && (
                <ul className="blog-ficha__puntos">
                  {article.keyPoints.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {article.whyItMatters && (
            <section className="blog-ficha__importa">
              <div>
                <h2>Por qué importa</h2>
                <p>{article.whyItMatters}</p>
              </div>
            </section>
          )}
        </article>

        {article.related.length > 0 && (
          <section className="blog-list blog-relacionadas">
            <h2 className="blog-related__title">Sobre el mismo tema</h2>
            {article.related.slice(0, 3).map((r, i) => (
              <article key={r.slug} className="blog-card blog-nota">
                <div className="blog-media">
                  <img src={getArticleImageUrl(r, i)} alt="" width={600} height={338} loading="lazy" className="blog-media__img" />
                  {r.image?.aiGenerated && <span className="blog-media__ai-tag">Imagen hecha con IA</span>}
                </div>
                <p className="blog-meta">
                  <span className="blog-meta__fuente">{r.source.name ?? 'Fuente sin nombre'}</span>
                  {r.publishedAt && <time dateTime={r.publishedAt}>{formatNewsDate(r.publishedAt)}</time>}
                </p>
                <h3 className="blog-card__title">
                  <Link to={`/blog/${r.slug}`} className="blog-nota__link">{r.title}</Link>
                </h3>
                <p className="blog-card__description">{r.summary}</p>
              </article>
            ))}
          </section>
        )}

        <NewsletterSignup />
      </main>
      <Footer />
    </div>
  );
};

export default NewsDetailPage;
