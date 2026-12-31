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
import { useSeo } from '../../../shared/utils/useSeo';
import '../components/landing/boton.css';
import './BlogPage.css';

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
}) => (
  <div className={`blog-media blog-media--${variant}`}>
    <img
      src={getArticleImageUrl(article, index)}
      alt=""
      width={1200}
      height={675}
      loading={variant === 'feature' ? 'eager' : 'lazy'}
      fetchPriority={variant === 'feature' ? 'high' : undefined}
      className="blog-media__img"
    />
    {article.image?.aiGenerated && variant !== 'rail' && (
      <span className="blog-media__ai-tag">Imagen hecha con IA</span>
    )}
  </div>
);

const ArticleMeta = ({ article }: { article: NewsArticle }) => (
  <p className="blog-meta">
    <span className="blog-meta__fuente">{article.source?.name ?? 'Fuente sin nombre'}</span>
    {article.publishedAt && <time dateTime={article.publishedAt}>{formatNewsDate(article.publishedAt)}</time>}
  </p>
);

// Fuera de PUBLIC_SEO a propósito: el build escribiría blog/index.html y taparía el HTML que arma el backend.
const SEO = {
  title: 'Noticias de emisiones, regulación y transporte',
  description: 'Resúmenes de noticias sobre regulación, emisiones y logística, hechos con IA y revisados por una persona antes de publicarse.',
  path: '/blog',
};

const BlogPage = () => {
  useSeo(SEO);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [categories, setCategories] = useState<NewsCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      setStatus('loading');
      const [{ articles: data, failed }, cats] = await Promise.all([
        fetchNews({ category: activeCategory ?? undefined, limit: 13 }),
        categories.length ? Promise.resolve(categories) : fetchNewsCategories(),
      ]);
      if (!alive) return;
      setArticles(data);
      if (!categories.length) setCategories(cats);
      setStatus(failed ? 'failed' : 'ready');
    };

    load();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory, attempt]);

  // Solo se ofrecen las categorías que de verdad tienen artículos.
  const usedCategories = categories.filter((c) =>
    activeCategory ? true : articles.some((a) => a.categories.includes(c.slug))
  );

  const [featured, ...others] = articles;
  const railArticles = others.slice(0, 3);
  const gridArticles = others.slice(3);

  return (
    <div className="blog-page">
      <Header />
      <main>
        <section className="blog-masthead">
          <h1 className="blog-masthead__title">Noticias que cambian cómo se viaja y se transporta</h1>
          <p className="blog-masthead__lead">
            Regulación, emisiones y logística en resúmenes breves. Los redactamos con IA y una persona los revisa
            antes de publicarlos. También puedes seguirlos por <a href="/blog/feed.xml" className="ctv-enlace">RSS</a>.
          </p>

          {usedCategories.length > 0 && (
            <div className="blog-filters" role="group" aria-label="Filtrar por tema">
              {[{ slug: null, label: 'Todas' }, ...usedCategories].map((c) => (
                <button
                  key={c.slug ?? 'todas'}
                  type="button"
                  aria-pressed={activeCategory === c.slug}
                  onClick={() => setActiveCategory(c.slug)}
                  className="blog-filter"
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </section>

        {status === 'loading' ? (
          <section className="blog-lead" aria-busy="true">
            <p className="blog-cargando" role="status">Cargando noticias…</p>
            <div className="blog-skel blog-skel--feature" />
            <div className="blog-rail">
              <div className="blog-skel blog-skel--rail" />
              <div className="blog-skel blog-skel--rail" />
              <div className="blog-skel blog-skel--rail" />
            </div>
          </section>
        ) : featured ? (
          <>
            <section className="blog-lead" aria-label="Lo más reciente">
              <article className={`blog-feature blog-nota ${railArticles.length === 0 ? 'blog-feature--solo' : ''}`}>
                <ArticleMedia article={featured} index={0} variant="feature" />
                <ArticleMeta article={featured} />
                <h2 className="blog-feature__title">
                  <Link to={`/blog/${featured.slug}`} className="blog-nota__link">{featured.title}</Link>
                </h2>
                <p className="blog-feature__summary">{featured.summary}</p>
                {featured.whyItMatters && (
                  <p className="blog-feature__importa"><strong>Por qué importa:</strong> {featured.whyItMatters}</p>
                )}
              </article>

              {railArticles.length > 0 && (
                <div className="blog-rail">
                  {railArticles.map((article, idx) => (
                    <article key={article.slug} className="blog-rail__item blog-nota">
                      <div>
                        <ArticleMeta article={article} />
                        <h2 className="blog-rail__title">
                          <Link to={`/blog/${article.slug}`} className="blog-nota__link">{article.title}</Link>
                        </h2>
                      </div>
                      <ArticleMedia article={article} index={idx + 1} variant="rail" />
                    </article>
                  ))}
                </div>
              )}
            </section>

            {gridArticles.length > 0 && (
              <section className="blog-archive">
                <h2 className="blog-archive__heading">Notas anteriores</h2>
                <div className="blog-list blog-list--compact">
                  {gridArticles.map((article, idx) => (
                    <article key={article.slug} className="blog-card blog-nota">
                      <ArticleMedia article={article} index={idx + 4} variant="card" />
                      <ArticleMeta article={article} />
                      <h3 className="blog-card__title">
                        <Link to={`/blog/${article.slug}`} className="blog-nota__link">{article.title}</Link>
                      </h3>
                      <p className="blog-card__description">{article.summary}</p>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : status === 'failed' ? (
          <div className="blog-empty" role="alert">
            <p>No pudimos cargar las noticias. Revisa tu conexión y prueba otra vez.</p>
            <button type="button" className="ctv-boton" onClick={() => setAttempt((n) => n + 1)}>Cargar de nuevo</button>
          </div>
        ) : (
          <div className="blog-empty">
            {activeCategory ? (
              <>
                <p>Todavía no hay noticias de este tema.</p>
                <button type="button" className="ctv-boton" onClick={() => setActiveCategory(null)}>Ver todas las noticias</button>
              </>
            ) : (
              <p>Todavía no hay noticias publicadas.</p>
            )}
          </div>
        )}

        <NewsletterSignup />
      </main>
      <Footer />
    </div>
  );
};

export default BlogPage;
