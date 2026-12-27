import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import PageLayout from '../components/PageLayout';
import { getEmbeddedPosts, loadPosts } from '../services/publicBlog';
import ShareButton from '../components/ShareButton';
import { CardSkeletonGrid } from '../components/Skeleton';
import LoadError from '../components/LoadError';
import pageMeta from '../config/pageMeta.json';

const newestFirst = (posts) => posts
  .filter((post) => post.published === true)
  .sort((a, b) => new Date(b.date) - new Date(a.date));

const BlogPage = () => {
  const [posts, setPosts] = useState(() => newestFirst(getEmbeddedPosts() || []));
  const [isLoading, setIsLoading] = useState(posts.length === 0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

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
    if (getEmbeddedPosts()?.length) return undefined;
    let active = true;
    setIsLoading(true);
    setFailed(false);
    loadPosts()
      .then((data) => active && setPosts(newestFirst(data)))
      .catch((err) => {
        console.error('Error fetching blog posts:', err);
        if (active) setFailed(true);
      })
      .finally(() => active && setIsLoading(false));
    return () => { active = false; };
  }, [attempt]);

  // Format date to a more readable format
  const formatDate = (dateString) => {
    try {
      const options = { year: 'numeric', month: 'long', day: 'numeric' };
      return new Date(dateString).toLocaleDateString(undefined, options);
    } catch (e) {
      console.error('Error formatting date:', e);
      return 'Invalid date';
    }
  };

  // Structured data for blog page
  const blogStructuredData = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "name": "CodeByCed Blog",
    "description": "Thoughts, ideas, and insights on technology and development, focusing on business automation, API integration, and AI solutions.",
    "url": "https://codebyced.com/blog",
    "author": {
      "@type": "Person",
      "name": "Cedrick Carter",
      "jobTitle": "Software Developer",
      "worksFor": {
        "@type": "Organization",
        "name": "ChazzTalk Conversational AI"
      }
    },
    "blogPost": posts.map(post => ({
      "@type": "BlogPosting",
      "headline": post.title,
      "description": post.excerpt,
      "datePublished": post.date,
      "dateModified": post.date,
      "image": post.coverImage || undefined,
      "author": {
        "@type": "Person",
        "name": "Cedrick Carter"
      },
      "keywords": post.tags || [],
      "url": `https://codebyced.com/blog/${post.slug || post._id}`
    }))
  };

  return (
    <PageLayout>
      <Helmet>
        <title>Blog | CodeByCed - AI, Automation & Development Guides</title>
        <meta name="description" content={pageMeta['/blog'].description} />
        <meta name="keywords" content="technology blog, development insights, business automation, API integration, AI solutions, low-code development, workflow optimization, digital transformation, conversational AI" />
        
        {/* Open Graph Meta Tags */}
        <meta property="og:title" content="Blog | Cedrick Carter - Technology & Development Insights" />
        <meta property="og:description" content="Explore insights on technology and development, focusing on business automation, API integration, and AI solutions." />
        <meta property="og:type" content="blog" />
        <meta property="og:url" content="https://codebyced.com/blog" />
        <meta property="og:image" content="https://codebyced.com/automation_header.png" />
        
        {/* Twitter Card Meta Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Blog | Cedrick Carter - Technology & Development Insights" />
        <meta name="twitter:description" content="Explore insights on technology and development, focusing on business automation, API integration, and AI solutions." />
        <meta name="twitter:image" content="https://codebyced.com/automation_header.png" />
        
        {/* Canonical URL */}
        <link rel="canonical" href="https://codebyced.com/blog" />
        
        {/* Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify(blogStructuredData)}
        </script>
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Scroll Progress Bar */}
        <div className="fixed top-0 left-0 w-full h-1 z-50">
          <div 
            className="h-full bg-blue-600 transition-all duration-200"
            style={{ width: `${scrollProgress}%` }}
          ></div>
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-100">Blog</h1>
          <p className="text-xl text-gray-100 text-improved">Exploring ideas, sharing insights, and documenting my journey.</p>
        </div>

        {/* Blog Posts Grid */}
        {isLoading ? (
          <CardSkeletonGrid count={6} />
        ) : failed ? (
          <LoadError onRetry={() => setAttempt((n) => n + 1)}>
            We couldn’t load the blog right now. Please try again in a moment.
          </LoadError>
        ) : posts.length === 0 ? (
          <div className="backdrop-blur-sm bg-gray-900/80 border border-gray-800 text-yellow-400 p-4 rounded-xl">
            No blog posts found. Check back soon for new content!
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-8">
            {posts.map(post => (
              <article
                key={post._id}
                className="clickable-card backdrop-blur-sm bg-gray-900/80 rounded-xl shadow-md hover:shadow-xl hover:shadow-cyan-900/20 transition-all duration-300 overflow-hidden border border-gray-800 relative group"
              >
                {/* Share Button */}
                <div className="absolute top-2 right-2 z-10">
                  <ShareButton
                    url={`https://codebyced.com/share/blog/${post.slug || post._id}`}
                    title={post.title}
                    description={post.excerpt}
                    image={post.coverImage}
                  />
                </div>
                <Link to={`/blog/${post.slug || post._id}`} className="block">
                {post.coverImage && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      loading="lazy"
                      className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}
                <div className="p-6">
                  <p className="text-sm text-gray-400 mb-2">{formatDate(post.date)}</p>
                  <h2 className="text-xl font-semibold mb-2 text-gray-100 group-hover:text-blue-400 transition-colors duration-200">{post.title}</h2>
                  <p className="text-gray-100 mb-4 text-improved">{post.excerpt}</p>
                  <span className="text-blue-400 font-medium inline-flex items-center">
                    Read more
                    <span className="ml-1 transform group-hover:translate-x-1 transition-transform duration-200">→</span>
                  </span>
                </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default BlogPage;