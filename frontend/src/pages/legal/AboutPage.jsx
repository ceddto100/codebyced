import React from 'react';
import { Link } from 'react-router-dom';
import StaticPage from '../../components/StaticPage';
import Button from '../../components/Button';

const AboutPage = () => (
  <StaticPage
    title="About | CodeByCed"
    description="Learn who is behind CodeByCed, what the site covers, and how Cedrick Carter researches and writes every guide."
    path="/about"
    heading="About CodeByCed"
  >
    <p>
      CodeByCed is an independent blog and portfolio run by <strong>Cedrick Carter</strong>, a software
      developer focused on AI tools, business automation, API integrations, and modern web development.
      The goal of the site is simple: explain practical technology in plain language so creators, freelancers,
      and small businesses can work smarter without a large engineering team.
    </p>

    <h2>Who writes here</h2>
    <p>
      Every article is written by Cedrick, who builds real products with the tools he covers, including
      conversational AI assistants, workflow automations with Make.com, Zapier and n8n, and full-stack
      React and Node.js applications. You can see examples of his work on the{' '}
      <Link to="/projects">projects page</Link>.
    </p>

    <h2>Background</h2>
    <ul>
      <li>B.S. in Computer Science, University of Phoenix (expected 2026).</li>
      <li>Developer at ChazzTalk Conversational AI, building an AI-powered customer service chatbot with API and automation integrations.</li>
      <li>Built and maintains Make.com and Zapier integrations that automate operations for K-LooseThreads Embroidery.</li>
    </ul>

    <div className="not-prose mt-6">
      <Button
        href="/resume/Cedrick-Carter-Resume.pdf"
        download="Cedrick-Carter-Resume.pdf"
        target="_self"
        variant="primary"
      >
        Download Résumé
      </Button>
    </div>

    <h2>What you will find</h2>
    <ul>
      <li><Link to="/blog">Blog</Link>: step-by-step guides, tutorials, and lessons learned from real builds.</li>
      <li><Link to="/tools">Tools</Link>: AI and automation tools that are worth your time.</li>
      <li><Link to="/ideas">Ideas</Link>: concepts and experiments in software and automation.</li>
      <li><Link to="/automations">Automations</Link>: ready-made AI agents that handle complete workflows.</li>
    </ul>

    <h2>Editorial standards</h2>
    <p>
      Guides are based on hands-on experience and official documentation. When a post is updated or corrected,
      the change is made in place so the article stays accurate. If you spot a mistake or something out of date,
      please <Link to="/contact">let us know</Link>.
    </p>

    <h2>Advertising</h2>
    <p>
      CodeByCed may display advertising, including ads served by Google AdSense, to help keep the content free.
      Ads are clearly separated from editorial content and never influence what is written. See the{' '}
      <Link to="/privacy-policy">Privacy Policy</Link> and <Link to="/disclaimer">Disclaimer</Link> for details.
    </p>
  </StaticPage>
);

export default AboutPage;
