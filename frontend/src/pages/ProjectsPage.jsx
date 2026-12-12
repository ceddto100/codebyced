import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet';
import { getProjects } from '../services/projectsService';
import PageLayout from '../components/PageLayout';
import { Link } from 'react-router-dom';
import { CardSkeletonGrid } from '../components/Skeleton';
import AppCard from '../components/apps/AppCard';
import { APPS, APP_HUB, appPath } from '../config/apps';

const STATIC_PROJECTS = [
  {
    _id: 'static-exotic-rentals',
    title: 'Exotic Rentals',
    description: 'A premium car rental platform for browsing and booking exotic vehicles with real-time availability and seamless reservations. Designed to deliver a luxury experience from first click to keys in hand.',
    category: 'Web App',
    technologies: ['React', 'Vercel', 'JavaScript', 'CSS'],
    image: '/images/exotic_rentals.png',
    demoLink: 'https://exoticrentals-eta.vercel.app/',
    featured: true,
  },
];

const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [categories, setCategories] = useState([]);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.body.offsetHeight - window.innerHeight;
      const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      setScrollProgress(scrollPercent);
    };

    window.addEventListener('scroll', handleScroll);

    const fetchProjects = async () => {
      setIsLoading(true);
      try {
        const response = await getProjects(1, 100);
        if (!response?.success) throw new Error(response?.error || 'Failed to fetch projects');
        if (!Array.isArray(response?.data)) throw new Error('Invalid response format from API');

        const merged = [...STATIC_PROJECTS, ...response.data].sort(
          (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0)
        );
        setProjects(merged);

        const uniqueCategories = Array.from(
          new Set(merged.filter(p => p.category).map(p => p.category))
        );
        setCategories(uniqueCategories);
        setError(null);
      } catch (err) {
        setError(err.message || 'Failed to load projects. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProjects();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const filteredProjects = useMemo(
    () => (filter === 'all' ? projects : projects.filter(p => p.category === filter)),
    [projects, filter]
  );

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
  };

  const cardVariants = {
    hidden: { y: 50, opacity: 0 },
    visible: {
      y: 0, opacity: 1,
      transition: { type: 'spring', damping: 12, stiffness: 100 }
    }
  };

  // Structured data
  const projectsStructuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": "CodeByCed Projects",
    "description": "A collection of web development, mobile apps, and technology projects showcasing expertise in business automation, API integration, and AI solutions.",
    "url": "https://codebyced.com/projects",
    "author": {
      "@type": "Person",
      "name": "Cedrick Carter",
      "jobTitle": "Software Developer",
      "worksFor": { "@type": "Organization", "name": "ChazzTalk Conversational AI" }
    },
    "about": {
      "@type": "Thing",
      "name": "Software Development Projects",
      "description": "Portfolio of technology projects including web applications, mobile apps, and automation solutions."
    },
    "mainEntity": {
      "@type": "ItemList",
      "itemListElement": projects.map((project, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": {
          "@type": "SoftwareApplication",
          "name": project.title,
          "description": project.description,
          "applicationCategory": project.category,
          "operatingSystem": "Web",
          "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
          "image": project.image,
          "url": /betting|smart.*sport/i.test(project.title) ? 'https://betgistics.com/' : /loose threads/i.test(project.title) ? 'https://ceddto100.github.io/kloosethreads3/' : (project.demoLink || project.githubLink)
        }
      }))
    },
    "hasPart": APPS.map((app) => ({
      "@type": "WebApplication",
      "name": app.name,
      "url": `https://codebyced.com${appPath(app.slug)}`,
      "applicationCategory": app.category === 'Utility' ? 'UtilitiesApplication' : 'FinanceApplication',
      "operatingSystem": "Web"
    }))
  };

  return (
    <PageLayout>
      <Helmet>
        <title>Projects | Cedrick Carter - Software Development Portfolio</title>
        <meta
          name="description"
          content="Explore my portfolio of software development projects, including web applications, mobile apps, and automation solutions. Specializing in business automation, API integration, and AI."
        />
        <meta
          name="keywords"
          content="software projects, web development, mobile apps, business automation, API integration, AI solutions, low-code development, workflow optimization, digital transformation, conversational AI"
        />
        {/* Open Graph */}
        <meta property="og:title" content="Projects | Cedrick Carter - Software Development Portfolio" />
        <meta property="og:description" content="Explore my portfolio of software development projects, including web applications, mobile apps, and automation solutions." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://codebyced.com/projects" />
        <meta property="og:image" content="https://codebyced.com/images/projects-header.jpg" />
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Projects | Cedrick Carter - Software Development Portfolio" />
        <meta name="twitter:description" content="Explore my portfolio of software development projects, including web applications, mobile apps, and automation solutions." />
        <meta name="twitter:image" content="https://codebyced.com/images/projects-header.jpg" />
        {/* Canonical */}
        <link rel="canonical" href="https://codebyced.com/projects" />
        {/* JSON-LD */}
        <script type="application/ld+json">{JSON.stringify(projectsStructuredData)}</script>
      </Helmet>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Scroll Progress Bar */}
        <div className="fixed top-0 left-0 w-full h-1 z-50">
          <div
            className="h-full bg-blue-600 transition-all duration-200"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-100">Projects</h1>
          <p className="text-xl text-gray-100 text-improved">Exploring innovation through code and creativity.</p>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-2 mb-8 justify-center">
          <button
            onClick={() => setFilter('all')}
            className={`px-5 py-2.5 rounded-xl font-medium transition-all duration-300 ${
              filter === 'all'
                ? 'bg-brand-primary text-white shadow-lg shadow-blue-500/30'
                : 'bg-gray-900/80 text-gray-100 hover:bg-gray-800/80 border border-gray-700'
            }`}
          >
            All Projects
          </button>
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setFilter(category)}
              className={`px-5 py-2.5 rounded-xl font-medium transition-all duration-300 ${
                filter === category
                  ? 'bg-brand-primary text-white shadow-lg shadow-blue-500/30'
                  : 'bg-gray-900/80 text-gray-100 hover:bg-gray-800/80 border border-gray-700'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Projects Grid */}
        {isLoading ? (
          <CardSkeletonGrid count={6} type="project" />
        ) : error ? (
          <div className="backdrop-blur-sm bg-gray-900/80 border border-gray-800 text-red-400 p-4 rounded-xl">
            {error}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="backdrop-blur-sm bg-gray-900/80 border border-gray-800 text-yellow-400 p-4 rounded-xl">
            No projects found in this category.
          </div>
        ) : (
          <motion.div
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {filteredProjects.map(project => (
              <motion.div
                key={project._id}
                variants={cardVariants}
                onClick={() => {
                  const urlOverrides = {
                    betting: 'https://betgistics.com/',
                    'loose threads': 'https://ceddto100.github.io/kloosethreads3/',
                    'exotic rentals': 'https://exoticrentals-eta.vercel.app/',
                  };
                  const key = Object.keys(urlOverrides).find(k => new RegExp(k, 'i').test(project.title));
                  const url = key ? urlOverrides[key] : (project.demoLink || project.githubLink);
                  if (url) window.open(url, '_blank');
                }}
                className="clickable-card backdrop-blur-sm bg-gray-900/80 rounded-xl shadow-md hover:shadow-xl hover:shadow-cyan-900/20 transition-all duration-300 overflow-hidden border border-gray-800 group"
              >
                {project.image && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={project.image}
                      alt={project.title}
                      className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                )}
                <div className="p-6">
                  <h3 className="text-xl font-semibold mb-2 text-gray-100 group-hover:text-blue-400 transition-colors">{project.title}</h3>
                  <p className="text-gray-100 mb-4 text-improved line-clamp-3">{project.description}</p>

                  {/* Technologies */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {(project.technologies || []).map((tech, index) => (
                      <span
                        key={`${project._id}-tech-${index}`}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-900/70 text-indigo-300 border border-indigo-700"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  {/* Links - visual only, click handled by card */}
                  <div className="flex gap-4 mt-4">
                    {project.demoLink && (
                      <span className="text-blue-400 font-medium inline-flex items-center">
                        Live Demo
                        <span className="ml-1 transform group-hover:translate-x-1 transition-transform duration-200">→</span>
                      </span>
                    )}
                    {project.githubLink && (
                      <span className="text-blue-400 font-medium inline-flex items-center">
                        GitHub
                        <span className="ml-1 transform group-hover:translate-x-1 transition-transform duration-200">→</span>
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* ===== App Hub (cards come from src/config/apps.js) ===== */}
        <section className="mt-16" aria-labelledby="app-hub-heading">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-6">
            <div>
              <h2 id="app-hub-heading" className="text-3xl font-bold text-gray-100">App Hub</h2>
              <p className="text-gray-400 mt-1">Free tools that run right in your browser.</p>
            </div>
            <Link to={APP_HUB.path} className="text-cyan-400 hover:text-cyan-300 font-medium">
              View all apps →
            </Link>
          </div>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {APPS.map((app) => (
              <li key={app.slug}>
                <AppCard app={app} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </section>
        {/* ===== /App Hub ===== */}
      </div>
    </PageLayout>
  );
};

export default ProjectsPage;

