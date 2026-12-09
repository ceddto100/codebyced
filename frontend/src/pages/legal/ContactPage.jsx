import React from 'react';
import { Link } from 'react-router-dom';
import StaticPage from '../../components/StaticPage';

const CONTACT_EMAIL = 'cartercedrick35@gmail.com';

const ContactPage = () => (
  <StaticPage
    title="Contact | CodeByCed"
    description="Get in touch with Cedrick Carter at CodeByCed for questions, feedback, corrections, or project inquiries."
    path="/contact"
    heading="Contact"
  >
    <p>
      Questions about an article, a correction, a partnership, or a project? I read every message and usually
      reply within two business days.
    </p>

    <h2>Email</h2>
    <p>
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
    </p>

    <h2>Book a call</h2>
    <p>
      For project inquiries you can schedule a free consultation at{' '}
      <a href="https://cal.com/cedrick-carter-ndeqh2" target="_blank" rel="noopener noreferrer">cal.com/cedrick-carter-ndeqh2</a>.
    </p>

    <h2>Elsewhere</h2>
    <ul>
      <li>
        <a href="https://www.linkedin.com/in/cedrick-carter-5b41b4315/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
      </li>
      <li>
        <a href="https://github.com/ceddto100" target="_blank" rel="noopener noreferrer">GitHub</a>
      </li>
    </ul>

    <p>
      Learn more <Link to="/about">about CodeByCed</Link>, or read how your information is handled in the{' '}
      <Link to="/privacy-policy">Privacy Policy</Link>.
    </p>
  </StaticPage>
);

export default ContactPage;
