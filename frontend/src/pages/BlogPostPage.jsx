import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getEmbeddedPost, loadPost, PostNotFoundError } from '../services/publicBlog';
import { Helmet } from 'react-helmet';
import PageLayout from '../components/PageLayout';
import ShareButton from '../components/ShareButton';
import PostContent from '../components/PostContent';
import LoadError from '../components/LoadError';

const normalizeCoverImage = (coverImage) => {
  if (!coverImage || typeof coverImage !== 'string') return '';
  const trimmed = coverImage.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('//')) return trimmed;
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

const normalizePost = (data) => ({
  _id: String(data._id || ''),
  slug: String(data.slug || data._id || ''),
  author: String(data.author || 'Cedrick Carter'),
  updatedAt: data.updatedAt || data.date,
  title: String(data.title || ''),
  content: typeof data.content === 'string' ? data.content :
    typeof data.content === 'object' ? JSON.stringify(data.content) : '',
  excerpt: String(data.excerpt || ''),
  cedsTake: String(data.cedsTake || ''),
  date: data.date || new Date().toISOString(),
  tags: Array.isArray(data.tags) ? data.tags.map((tag) => String(tag)) : [],
  coverImage: normalizeCoverImage(data.coverImage)
});

const initialState = (slug) => {
  const embedded = getEmbeddedPost(slug);
  return embedded
    ? { slug, status: 'ready', post: normalizePost(embedded) }
    : { slug, status: 'loading', post: null };
};

const BlogPostPage = () => {
  const { slug: slugParam } = useParams();
  const navigate = useNavigate();
  // status: 'loading' | 'retrying' | 'ready' | 'notFound' | 'failed'
  const [state, setState] = useState(() => initialState(slugParam));
  const [attempt, setAttempt] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Moving to another post: never show the previous one under the new URL.
  const { status, post } = state.slug === slugParam ? state : initialState(slugParam);

  useEffect(() => {
    // Add scroll progress tracking
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.body.offsetHeight - window.innerHeight;
      const scrollPercent = (scrollTop / docHeight) * 100;
      setScrollProgress(scrollPercent);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const update = (next) => active && setState({ slug: slugParam, post: null, ...next });

    const start = initialState(slugParam);
    setState(start);
    window.scrollTo(0, 0);
    if (start.post) return undefined;

    loadPost(slugParam, () => update({ status: 'retrying' }))
      .then((data) => {
        if (!active) return;
        const loaded = normalizePost(data);
        update({ status: 'ready', post: loaded });
        // Old links used the database id; swap the address bar to the readable slug.
        if (loaded.slug && loaded.slug !== slugParam) {
          navigate(`/blog/${loaded.slug}`, { replace: true });
        }
      })
      .catch((err) => {
        console.error('Error fetching blog post:', err);
        update({ status: err instanceof PostNotFoundError ? 'notFound' : 'failed' });
      });

    return () => { active = false; };
  }, [slugParam, navigate, attempt]);

  // Format date to a more readable format
  const formatDate = (dateString) => {
    try {
      const options = { year: 'numeric', month: 'long', day: 'numeric' };
      return new Date(dateString).toLocaleDateString(undefined, options);
    } catch (e) {
      console.error('Date formatting error:', e);
      return 'Unknown date';
    }
  };

  const urlKey = post?.slug || slugParam;
  const postUrl = `https://codebyced.com/blog/${urlKey}`;
  const shareUrl = `https://codebyced.com/share/blog/${urlKey}`;
  const ogImage = post?.coverImage
    ? post.coverImage.startsWith('http')
      ? post.coverImage
      : `https://codebyced.com${post.coverImage}`
    : 'https://codebyced.com/automation_header.png';

  const articleStructuredData = post && {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: ogImage,
    datePublished: new Date(post.date).toISOString(),
    dateModified: new Date(post.updatedAt || post.date).toISOString(),
    author: { '@type': 'Person', name: post.author, url: 'https://codebyced.com/about' },
    publisher: { '@type': 'Organization', name: 'CodeByCed', url: 'https://codebyced.com' },
    mainEntityOfPage: postUrl,
    keywords: post.tags.join(', ')
  };

  return (
    <PageLayout>
      <Helmet>
        {/* Primary meta */}
        <title>{post ? `${post.title} | CodeByCed` : 'Blog | CodeByCed'}</title>
        {/* Only for a real 404. A timeout or server error must never deindex a post. */}
        {status === 'notFound' && <meta name="robots" content="noindex" />}
        <meta name="description" content={post?.excerpt || 'Read the latest posts on CodeByCed.'} />
        <link rel="canonical" href={postUrl} />
        {post && <meta name="author" content={post.author} />}

        {/* Open Graph */}
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="CodeByCed" />
        <meta property="og:url" content={postUrl} />
        <meta property="og:title" content={post?.title || 'CodeByCed Blog'} />
        <meta property="og:description" content={post?.excerpt || 'Read the latest posts on CodeByCed.'} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        {post?.date && <meta property="article:published_time" content={new Date(post.date).toISOString()} />}
        {post?.tags && post.tags.map((tag) => (
          <meta key={tag} property="article:tag" content={tag} />
        ))}

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="@codebyced" />
        <meta name="twitter:url" content={postUrl} />
        <meta name="twitter:title" content={post?.title || 'CodeByCed Blog'} />
        <meta name="twitter:description" content={post?.excerpt || 'Read the latest posts on CodeByCed.'} />
        <meta name="twitter:image" content={ogImage} />

        {articleStructuredData && (
          <script type="application/ld+json">{JSON.stringify(articleStructuredData)}</script>
        )}
      </Helmet>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <nav aria-label="Breadcrumb" className="text-sm text-gray-400 mb-6">
          <Link to="/" className="hover:text-white">Home</Link>
          <span className="mx-2">›</span>
          <Link to="/blog" className="hover:text-white">Blog</Link>
        </nav>
        {/* Scroll Progress Bar */}
        <div className="fixed top-0 left-0 w-full h-1 z-50">
          <div 
            className="h-full bg-blue-600 transition-all duration-200"
            style={{ width: `${scrollProgress}%` }}
          ></div>
        </div>

        {status === 'loading' || status === 'retrying' ? (
          <div className="flex flex-col items-center py-12" role="status">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            <p className={status === 'retrying' ? 'mt-4 text-gray-300' : 'sr-only'}>
              {status === 'retrying' ? 'This is taking longer than usual. Still trying…' : 'Loading…'}
            </p>
          </div>
        ) : status === 'failed' ? (
          <LoadError onRetry={() => setAttempt((n) => n + 1)}>
            We couldn’t load this article right now. The article is still here, so please try again in a moment.
          </LoadError>
        ) : status === 'notFound' ? (
          <div className="backdrop-blur-sm bg-gray-900/80 border border-gray-800 text-yellow-400 p-4 rounded-lg">
            Sorry, this article could not be found. It may have been moved or removed.
          </div>
        ) : (
          <article className="animate-fade-in">
            {post.coverImage && (
              <div className="relative h-96 -mx-4 mb-8 overflow-hidden rounded-lg">
                <img 
                  src={post.coverImage} 
                  alt={post.title}
                  fetchpriority="high"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
              </div>
            )}

            <header className="mb-8">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-100">{post.title}</h1>
                  <div className="flex flex-wrap items-center text-gray-400">
                    <span className="mr-2">
                      By <Link to="/about" className="text-blue-400 hover:text-blue-300">{post.author}</Link>
                    </span>
                    <span className="mx-2">•</span>
                    <time className="mr-4" dateTime={new Date(post.date).toISOString()}>{formatDate(post.date)}</time>
                    {post.readTime && (
                      <>
                        <span className="mx-2">•</span>
                        <span>{post.readTime} min read</span>
                      </>
                    )}
                  </div>
                </div>
                <ShareButton
                  url={shareUrl}
                  title={post.title}
                  description={post.excerpt}
                  image={ogImage}
                />
              </div>
            </header>

            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {post.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-900/70 text-indigo-300 border border-indigo-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="prose prose-lg prose-invert max-w-none">
              <PostContent post={post} />
            </div>

            <div className="mt-12 pt-8 border-t border-gray-800 flex flex-wrap justify-between gap-4">
              <Link to="/blog" className="text-blue-400 hover:text-blue-300">← More articles</Link>
              <Link to="/contact" className="text-blue-400 hover:text-blue-300">Questions or corrections? Contact us</Link>
            </div>

            {post.references && post.references.length > 0 && (
              <div className="mt-12 pt-8 border-t border-gray-800">
                <h2 className="text-2xl font-bold mb-4 text-gray-100">References</h2>
                <ul className="space-y-2">
                  {post.references.map((ref, index) => (
                    <li key={index}>
                      <a 
                        href={ref.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 transition-colors duration-200"
                      >
                        {ref.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        )}
      </div>
    </PageLayout>
  );
};

export default BlogPostPage;
