import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchNews,
  fetchNewsCategories,
  formatNewsDate,
  type NewsArticle,
  type NewsCategory,
} from '../services/newsService';
import NewsletterSignup from '../components/NewsletterSignup';
import Header from '../components/Header';
import Footer from '../components/Footer';
import './BlogPage.css';

/**
 * Portada editorial de noticias.
 *
 * Estructura:
 *   1. Cabecera compacta con filtros y accesos discretos (Inicio / RSS).
 *   2. Bloque principal asimétrico: destacada (izquierda) + 3 recientes (derecha).
 *   3. Grilla de 3 columnas con zoom suave y reveal de "Por qué importa" al hover.
 *   4. Franja compacta de criterio editorial antes del alta al boletín.
 */
const FALLBACK_IMAGES = [
  '/images/blog/regulation.webp',
  '/images/blog/logistics.webp',
  '/images/blog/maritime.webp',
  '/images/blog/forest.webp',
];

const CATEGORY_FALLBACK_IMAGE: Record<string, string> = {
  regulacion: '/images/blog/regulation.webp',
  'esg-reporting': '/images/blog/regulation.webp',
  financiamiento: '/images/blog/regulation.webp',
  'transporte-sostenible': '/images/blog/logistics.webp',
  electromovilidad: '/images/blog/logistics.webp',
  tecnologia: '/images/blog/logistics.webp',
  combustibles: '/images/blog/maritime.webp',
  industria: '/images/blog/maritime.webp',
  emisiones: '/images/blog/maritime.webp',
  'mercados-carbono': '/images/blog/forest.webp',
  'huella-carbono': '/images/blog/forest.webp',
  descarbonizacion: '/images/blog/forest.webp',
};

const getArticleImageUrl = (article: NewsArticle, index: number): string => {
  if (article.image?.url) return article.image.url;
  const matched = article.categories.find((slug) => CATEGORY_FALLBACK_IMAGE[slug]);
  if (matched) return CATEGORY_FALLBACK_IMAGE[matched];
  return FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
};

const ArticleMedia = ({
  article,
  index,
  variant = 'card',
}: {
  article: NewsArticle;
  index: number;
  variant?: 'feature' | 'rail' | 'card';
}) => {
  const showReveal = variant !== 'rail' && Boolean(article.whyItMatters);
  const src = getArticleImageUrl(article, index);

  return (
    <div className={`blog-media blog-media--${variant}`}>
      <img
        src={src}
        alt=""
        loading={variant === 'feature' ? 'eager' : 'lazy'}
        className="blog-media__img"
      />

      {showReveal && (
        <div className="blog-media__reveal" aria-hidden="true">
          <span className="blog-media__reveal-label">Por qué importa</span>
          <p className="blog-media__reveal-text">{article.whyItMatters}</p>
        </div>
      )}

      {article.image?.aiGenerated && variant !== 'rail' && (
        <span className="blog-media__ai-tag">Imagen IA</span>
      )}
    </div>
  );
};

const BlogPage = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [categories, setCategories] = useState<NewsCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      setLoading(true);
      const [{ articles: data }, cats] = await Promise.all([
        fetchNews({ category: activeCategory ?? undefined, limit: 13 }),
        categories.length ? Promise.resolve(categories) : fetchNewsCategories(),
      ]);
      if (!alive) return;
      setArticles(data);
      if (!categories.length) setCategories(cats);
      setLoading(false);
    };

    load();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory]);

  // Solo se ofrecen las categorías que de verdad tienen artículos.
  const usedCategories = categories.filter((c) =>
    activeCategory ? true : articles.some((a) => a.categories.includes(c.slug))
  );

  const featured = articles[0] ?? null;
  const railArticles = articles.slice(1, 4);
  const gridArticles = articles.slice(4);

  return (
    <div className="blog-page">
      <Header />
      <main>
        <section className="blog-masthead">
          <div className="blog-masthead__top">
            <div className="blog-masthead__intro">
              <span className="blog-masthead__eyebrow">Noticias del sector</span>
              <h1 className="blog-masthead__title">
                Regulación, emisiones y logística en Chile
              </h1>
              <p className="blog-masthead__lead">
                Resúmenes propios con el impacto real para el transporte y las empresas.
              </p>
            </div>

            <nav className="blog-masthead__links" aria-label="Accesos rápidos del blog">
              <Link to="/" className="blog-quiet-link">
                <span aria-hidden="true">←</span> Volver al inicio
              </Link>
              <a
                href="/blog/feed.xml"
                target="_blank"
                rel="noreferrer"
                className="blog-quiet-link blog-quiet-link--rss"
              >
                <span className="blog-rss-dot" aria-hidden="true" />
                RSS
              </a>
            </nav>
          </div>

          <div className="blog-masthead__bar">
            {usedCategories.length > 0 ? (
              <div className="blog-filters" role="tablist" aria-label="Filtrar por categoría">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === null}
                  onClick={() => setActiveCategory(null)}
                  className={`blog-filter ${activeCategory === null ? 'blog-filter--active' : ''}`}
                >
                  Todas
                </button>
                {usedCategories.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === c.slug}
                    onClick={() => setActiveCategory(c.slug)}
                    className={`blog-filter ${activeCategory === c.slug ? 'blog-filter--active' : ''}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            ) : (
              <span />
            )}

            {!loading && articles.length > 0 && (
              <span className="blog-masthead__count">
                {articles.length} {articles.length === 1 ? 'publicación' : 'publicaciones'}
              </span>
            )}
          </div>
        </section>

        {loading ? (
          <section className="blog-skeleton-wrap" aria-busy="true" aria-label="Cargando noticias">
            <div className="blog-lead">
              <div className="blog-skel blog-skel--feature" />
              <div className="blog-rail">
                <div className="blog-skel blog-skel--rail" />
                <div className="blog-skel blog-skel--rail" />
                <div className="blog-skel blog-skel--rail" />
              </div>
            </div>
            <div className="blog-list blog-list--compact">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="blog-skel blog-skel--card" />
              ))}
            </div>
          </section>
        ) : articles.length > 0 ? (
          <>
            {featured && (
              <section className="blog-lead" aria-label="Noticias destacadas">
                <article
                  className={`blog-feature ${railArticles.length === 0 ? 'blog-feature--solo' : ''}`}
                >
                  <Link to={`/blog/${featured.slug}`} className="blog-feature__media-link">
                    <ArticleMedia article={featured} index={0} variant="feature" />
                  </Link>
                  <div className="blog-feature__body">
                    <div className="blog-card__meta">
                      <span className="blog-card__badge">
                        {featured.source?.name ?? 'Fuente'}
                      </span>
                      <span className="blog-card__date">
                        {formatNewsDate(featured.publishedAt) || 'Reciente'}
                      </span>
                    </div>
                    <h2 className="blog-feature__title">
                      <Link to={`/blog/${featured.slug}`}>{featured.title}</Link>
                    </h2>
                    <p className="blog-feature__summary">{featured.summary}</p>
                    <Link to={`/blog/${featured.slug}`} className="blog-card__link">
                      Leer la ficha <span className="blog-arrow" aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>

                {railArticles.length > 0 && (
                  <div className="blog-rail">
                    <p className="blog-rail__label">Últimas publicaciones</p>
                    {railArticles.map((article, idx) => (
                      <article
                        key={article.slug}
                        className="blog-rail__item"
                        style={{ animationDelay: `${(idx + 1) * 70}ms` }}
                      >
                        <div className="blog-rail__content">
                          <div className="blog-rail__meta">
                            <span className="blog-rail__source">
                              {article.source?.name ?? 'Fuente'}
                            </span>
                            <span className="blog-rail__dot" aria-hidden="true">·</span>
                            <span className="blog-card__date">
                              {formatNewsDate(article.publishedAt) || 'Reciente'}
                            </span>
                          </div>
                          <h3 className="blog-rail__title">
                            <Link to={`/blog/${article.slug}`}>{article.title}</Link>
                          </h3>
                          <Link to={`/blog/${article.slug}`} className="blog-rail__link">
                            Leer <span className="blog-arrow" aria-hidden="true">→</span>
                          </Link>
                        </div>
                        <Link
                          to={`/blog/${article.slug}`}
                          className="blog-rail__thumb"
                          aria-label={article.title}
                        >
                          <ArticleMedia article={article} index={idx + 1} variant="rail" />
                        </Link>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {gridArticles.length > 0 && (
              <section className="blog-archive" aria-label="Más noticias">
                <div className="blog-archive__header">
                  <h2 className="blog-archive__heading">Más en el archivo</h2>
                </div>
                <div className="blog-list blog-list--compact">
                  {gridArticles.map((article, idx) => (
                    <article
                      key={article.slug}
                      className="blog-card"
                      style={{ animationDelay: `${Math.min(idx, 5) * 60}ms` }}
                    >
                      <Link to={`/blog/${article.slug}`} className="blog-card__media-link">
                        <ArticleMedia article={article} index={idx + 4} variant="card" />
                      </Link>
                      <div className="blog-card__body">
                        <div className="blog-card__meta">
                          <span className="blog-card__badge">
                            {article.source?.name ?? 'Fuente'}
                          </span>
                          <span className="blog-card__date">
                            {formatNewsDate(article.publishedAt) || 'Reciente'}
                          </span>
                        </div>
                        <h3 className="blog-card__title">
                          <Link to={`/blog/${article.slug}`}>{article.title}</Link>
                        </h3>
                        <p className="blog-card__description">{article.summary}</p>
                        <Link to={`/blog/${article.slug}`} className="blog-card__link">
                          Leer la ficha <span className="blog-arrow" aria-hidden="true">→</span>
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="blog-empty">
            <p>
              {activeCategory
                ? 'No hay noticias publicadas en esta categoría todavía.'
                : 'No hay noticias publicadas en este momento. Vuelve a intentarlo en unos minutos.'}
            </p>
          </div>
        )}

        <section className="blog-trust" aria-label="Criterio editorial">
          <div className="blog-trust__item">
            <span className="blog-trust__label">Revisado antes de publicar</span>
            <p className="blog-trust__text">
              Nada sale en automático: cada ficha pasa por revisión humana antes de aparecer aquí.
            </p>
          </div>
          <div className="blog-trust__item">
            <span className="blog-trust__label">Por qué importa</span>
            <p className="blog-trust__text">
              Además del resumen, explicamos la consecuencia práctica para transporte y logística.
            </p>
          </div>
        </section>

        <NewsletterSignup />
      </main>
      <Footer />
    </div>
  );
};

export default BlogPage;
