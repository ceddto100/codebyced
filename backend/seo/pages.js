// Metadata for every public, indexable page. The server uses this to send real
// <title>, description and canonical tags to crawlers (Googlebot, the AdSense
// crawler, social previews) before React loads, and to build sitemap.xml.
// Keep it in sync with the <Route>s in frontend/src/App.js.

const DEFAULT_DESCRIPTION = 'CodeByCed is the blog and portfolio of developer Cedrick Carter: practical guides on AI tools, no-code automation, and web development for creators and small businesses.';

const pages = {
  '/': {
    title: 'CodeByCed | AI Tools, No-Code Automation & Web Development',
    description: DEFAULT_DESCRIPTION,
    changefreq: 'weekly',
    priority: 1.0
  },
  '/blog': {
    title: 'Blog | CodeByCed - AI, Automation & Development Guides',
    description: 'Guides and insights on business automation, API integration, AI tools, and web development by Cedrick Carter.',
    changefreq: 'daily',
    priority: 0.9
  },
  '/about': {
    title: 'About | CodeByCed',
    description: 'Learn who is behind CodeByCed, what the site covers, and how Cedrick Carter researches and writes every guide.',
    changefreq: 'yearly',
    priority: 0.5
  },
  '/contact': {
    title: 'Contact | CodeByCed',
    description: 'Get in touch with Cedrick Carter at CodeByCed for questions, feedback, corrections, or project inquiries.',
    changefreq: 'yearly',
    priority: 0.5
  },
  '/privacy-policy': {
    title: 'Privacy Policy | CodeByCed',
    description: 'How CodeByCed collects, uses, and protects information, including cookies and Google AdSense advertising.',
    changefreq: 'yearly',
    priority: 0.3
  },
  '/terms': {
    title: 'Terms of Use | CodeByCed',
    description: 'The terms and conditions for using the CodeByCed website and its content.',
    changefreq: 'yearly',
    priority: 0.3
  },
  '/disclaimer': {
    title: 'Disclaimer | CodeByCed',
    description: 'Disclaimers about the information, advertising, and affiliate links on CodeByCed.',
    changefreq: 'yearly',
    priority: 0.3
  },
  '/resume': {
    title: 'Resume | Cedrick Carter - Software Developer & Automation Specialist',
    description: "Cedrick Carter's professional resume: business automation, API integration, AI solutions, and low-code development.",
    changefreq: 'monthly',
    priority: 0.6
  },
  '/ideas': {
    title: 'Ideas & Concepts | CodeByCed',
    description: 'A collection of ideas and concepts in software development, business automation, and technology.',
    changefreq: 'monthly',
    priority: 0.5
  },
  '/projects': {
    title: 'Projects | Cedrick Carter - Software Development Portfolio',
    description: 'Portfolio of software projects including web applications, mobile apps, and automation solutions.',
    changefreq: 'monthly',
    priority: 0.7
  },
  '/tools': {
    title: 'AI Tools & Automation | CodeByCed',
    description: 'AI tools and automation resources curated and built by CodeByCed to improve productivity.',
    changefreq: 'monthly',
    priority: 0.6
  },
  '/mentions': {
    title: 'Honorable Mentions | CodeByCed',
    description: 'Professional recognition, awards, and acknowledgments in software development and technology.',
    changefreq: 'monthly',
    priority: 0.4
  },
  '/automations': {
    title: 'AI Agent Employees | CodeByCed',
    description: 'AI agents that handle entire workflows end-to-end, from content creation to customer operations.',
    changefreq: 'monthly',
    priority: 0.6
  },
  '/services/web-development-maintenance': {
    title: 'Web Development & Maintenance | CodeByCed',
    description: 'Custom React/Node/Tailwind sites, bug fixes, performance optimization, redesigns, and ongoing maintenance plans with clear pricing.',
    changefreq: 'monthly',
    priority: 0.6
  },
  '/services/workflow-automation': {
    title: 'Workflow & Automation | CodeByCed',
    description: 'Affordable business process automation, custom APIs, web scraping, data pipelines, and CRM integrations. Make.com, Zapier, n8n, Python.',
    changefreq: 'monthly',
    priority: 0.6
  },
  '/services/ai-conversational-tools': {
    title: 'AI & Conversational Tools | CodeByCed',
    description: 'Affordable chatbots, voice assistants, AI content, RAG knowledge bots with citations, and lightweight predictive models.',
    changefreq: 'monthly',
    priority: 0.6
  },
  '/services/app-development': {
    title: 'App & Software Development | CodeByCed',
    description: 'Affordable MVP builds, React Native prototypes, and custom internal tools with auth, reports, and solid deployments.',
    changefreq: 'monthly',
    priority: 0.6
  },
  '/services/technical-consulting': {
    title: 'Technical Consulting | CodeByCed',
    description: 'Code reviews, architecture and scalability guidance, DevOps (Git, Docker, CI/CD), and cloud deployments.',
    changefreq: 'monthly',
    priority: 0.6
  },
  '/services/seo-boost': {
    title: 'SEO Boost | CodeByCed',
    description: 'Technical SEO audits, on-page optimization, Core Web Vitals tuning, and Schema.org structured data.',
    changefreq: 'monthly',
    priority: 0.6
  }
};

// Old/alias URLs that should permanently redirect to their canonical page.
const redirects = {
  '/services/ai': '/services/ai-conversational-tools',
  '/services/apps': '/services/app-development',
  '/honorable-mentions': '/mentions',
  '/privacy': '/privacy-policy',
  '/terms-of-service': '/terms',
  '/terms-and-conditions': '/terms'
};

module.exports = { pages, redirects, DEFAULT_DESCRIPTION };
