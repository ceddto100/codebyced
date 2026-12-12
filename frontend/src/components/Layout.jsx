// components/Layout.jsx
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import VoiceAgentWidget from './VoiceAgentWidget';
import AdSense from './AdSense';
import { APP_HUB } from '../config/apps';

const Layout = ({ children }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  // React Router doesn't scroll to #anchors (e.g. the "Services" link to /#services),
  // so scroll once the target section has rendered.
  useEffect(() => {
    if (!location.hash) return undefined;
    const id = decodeURIComponent(location.hash.slice(1));
    let tries = 0;
    let timer;
    let correction;
    const scroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.style.scrollMarginTop = '80px'; // clear the fixed 64px navbar
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Content above the anchor (e.g. API-loaded cards) can change height after
        // the first scroll, so line up again once the page has settled.
        correction = setTimeout(() => {
          const top = el.getBoundingClientRect().top;
          if (Math.abs(top - 80) > 24) el.scrollIntoView({ block: 'start' });
        }, 1500);
      } else if (tries++ < 20) {
        timer = setTimeout(scroll, 100);
      }
    };
    scroll();
    return () => {
      clearTimeout(timer);
      clearTimeout(correction);
    };
  }, [location.pathname, location.hash, location.key]);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const isActive = (path) => {
    if (path === APP_HUB.path) return location.pathname === path || location.pathname.startsWith(`${path}/`);
    return location.pathname === path;
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/#services', label: 'Services' },
    { to: '/blog', label: 'Blog' },
    { to: '/projects', label: 'Projects' },
    { to: APP_HUB.path, label: APP_HUB.navLabel },
    { to: '/automations', label: 'Automations' },
    { to: '/tools', label: 'Tools' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' }
  ];

  // Default canonical/og:url for every page; individual pages can override it.
  const canonicalPath = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, '') : '/';
  const canonicalUrl = `https://codebyced.com${canonicalPath}`;

  return (
    <div className="min-h-screen">
      <Helmet>
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:site_name" content="CodeByCed" />
      </Helmet>
      {/* Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900/90 backdrop-blur-md border-b border-gray-800/50 text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            <Link to={localStorage.getItem('admin_token') ? '/admin/dashboard' : '/'} className="flex-shrink-0 font-bold text-xl hover:text-blue-400 transition-colors">
              CodeByCed
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:block">
              <div className="ml-6 flex items-center space-x-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`
                      px-3 py-2 rounded-lg text-sm font-medium
                      transition-all duration-300
                      ${isActive(link.to)
                        ? 'bg-brand-primary text-white shadow-lg shadow-blue-500/30'
                        : 'text-gray-300 hover:text-white hover:bg-gray-800/60'
                      }
                    `}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Mobile menu button */}
            <div className="lg:hidden">
              <button
                onClick={toggleMenu}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none"
                aria-expanded={isMenuOpen}
                aria-controls="mobile-menu"
              >
                <span className="sr-only">Open main menu</span>
                {/* Hamburger Icon */}
                <svg
                  className={`${isMenuOpen ? 'hidden' : 'block'} h-6 w-6`}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
                {/* Close Icon */}
                <svg
                  className={`${isMenuOpen ? 'block' : 'hidden'} h-6 w-6`}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        <div id="mobile-menu" className={`
          ${isMenuOpen ? 'block animate-slide-in' : 'hidden'}
          lg:hidden absolute w-full max-h-[calc(100vh-4rem)] overflow-y-auto
          bg-gray-900/95 backdrop-blur-md border-b border-gray-800/50
        `}>
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`
                  block px-4 py-3 rounded-lg text-base font-medium
                  transition-all duration-300
                  ${isActive(link.to)
                    ? 'bg-brand-primary text-white shadow-lg shadow-blue-500/30'
                    : 'text-gray-300 hover:text-white hover:bg-gray-800/60'
                  }
                `}
                onClick={() => setIsMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content with padding for fixed navbar */}
      <main className="pt-16">
        {children}
      </main>

      {/* Google AdSense loader (skipped on /admin) */}
      <AdSense />

      {/* ElevenLabs voice agent: allowlisted routes only, loaded lazily */}
      <VoiceAgentWidget />
    </div>
  );
};

export default Layout;