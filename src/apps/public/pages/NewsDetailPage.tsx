import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  fetchNewsBySlug,
  fetchNewsCategories,
  formatNewsDate,
  type NewsArticleDetail,
  type NewsCategory,
} from '../services/newsService';
import NewsletterSignup from '../components/NewsletterSignup';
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
          <section className="blog-article" aria-busy="true">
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

  return (
    <div className="blog-page">
      <Header />
      <main>
        <article className="blog-article">
          <Link to="/blog" className="ctv-enlace blog-article__volver">Todas las noticias</Link>

          <h1 className="blog-article__title">{article.title}</h1>

          <p className="blog-meta">
            <span className="blog-meta__fuente">{article.source.name ?? 'Fuente sin nombre'}</span>
            {article.publishedAt && <time dateTime={article.publishedAt}>{formatNewsDate(article.publishedAt)}</time>}
          </p>

          {article.image && (
            <figure className="blog-article__figure">
              <img src={article.image.url} alt="" width={1200} height={675} fetchPriority="high" className="blog-article__image" />
              {article.image.aiGenerated && (
                <figcaption className="blog-article__caption">Imagen hecha con IA</figcaption>
              )}
            </figure>
          )}

          {article.summary && <p className="blog-article__summary">{article.summary}</p>}

          {article.keyPoints.length > 0 && (
            <ul className="blog-article__points">
              {article.keyPoints.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}

          {article.whyItMatters && (
            <aside className="blog-article__why">
              <h2>Por qué importa</h2>
              <p>{article.whyItMatters}</p>
            </aside>
          )}

          {article.categories.length > 0 && (
            <p className="blog-article__temas">Temas: {article.categories.map(categoryLabel).join(', ')}</p>
          )}
          <p className="blog-article__source">
            Lee la nota original en{' '}
            <a href={article.source.url} className="ctv-enlace" target="_blank" rel="nofollow noopener noreferrer">
              {article.source.name ?? article.source.url}
            </a>.
          </p>
        </article>

        {article.related.length > 0 && (
          <section className="blog-list">
            <h2 className="blog-related__title">Sobre el mismo tema</h2>
            {article.related.map((r) => (
              <article key={r.slug} className="blog-card blog-nota">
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
