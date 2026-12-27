import React from 'react';
import { Link } from 'react-router-dom';
import StaticPage from '../../components/StaticPage';

const UPDATED = 'December 27, 2026';
const CONTACT_EMAIL = 'cartercedrick35@gmail.com';

const PrivacyPolicyPage = () => (
  <StaticPage
    title="Privacy Policy | CodeByCed"
    description="How CodeByCed collects, uses, and protects information, including cookies and advertising."
    path="/privacy-policy"
    heading="Privacy Policy"
    updated={UPDATED}
  >
    <p>
      This Privacy Policy explains how CodeByCed (“we”, “us”, or “our”), operated by Cedrick Carter at{' '}
      <a href="https://codebyced.com">https://codebyced.com</a> (the “Site”), collects, uses, and shares information
      when you visit the Site. By using the Site you agree to this policy.
    </p>

    <h2>Information we collect</h2>
    <ul>
      <li>
        <strong>Information you give us.</strong> If you email us, book a call, purchase a service, or use the on-site
        voice/chat assistant, we receive the details you choose to share, such as your name, email address, and message.
      </li>
      <li>
        <strong>Information collected automatically.</strong> Like most websites, our servers and third-party services
        may record your IP address, browser type, device information, referring pages, pages visited, and the date and
        time of your visit.
      </li>
      <li>
        <strong>Cookies and similar technologies.</strong> Cookies are small files stored on your device. We and our
        partners use them to keep the Site working, understand usage, and show advertising.
      </li>
    </ul>

    <h2>How we use information</h2>
    <ul>
      <li>To operate, maintain, and improve the Site and its content.</li>
      <li>To respond to messages and provide services you request.</li>
      <li>To measure traffic and understand which content is useful.</li>
      <li>To display advertising that helps keep the Site free.</li>
      <li>To protect the Site against fraud, abuse, and security issues, and to comply with the law.</li>
    </ul>
    <p>We do not sell your personal information for money.</p>

    <h2>Advertising</h2>
    <h3>Google AdSense</h3>
    <p>
      We use Google AdSense to display ads on the Site. Third-party vendors, including Google, use cookies to serve
      ads based on your prior visits to this Site and other websites. Google’s use of advertising cookies enables it
      and its partners to serve ads to you based on your visits to this Site and/or other sites on the Internet.
    </p>
    <ul>
      <li>
        You may opt out of personalized advertising by visiting{' '}
        <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.
      </li>
      <li>
        You can also opt out of some third-party vendors’ use of cookies for personalized advertising at{' '}
        <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">www.aboutads.info</a>{' '}
        (US) or <a href="https://www.youronlinechoices.eu/" target="_blank" rel="noopener noreferrer">www.youronlinechoices.eu</a>{' '}
        (EU).
      </li>
      <li>
        Learn more about{' '}
        <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
          how Google uses information from sites or apps that use its services
        </a>{' '}
        and about{' '}
        <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
          Google’s advertising cookies
        </a>.
      </li>
    </ul>
    <p>
      For visitors in the European Economic Area, the United Kingdom, and Switzerland, Google shows a consent
      message on our behalf. It is Google’s own consent management platform (set up in Google AdSense under
      Privacy &amp; messaging), which is certified under the IAB Transparency &amp; Consent Framework, and it asks for
      your consent before cookies or other local storage are used for personalized ads. If you do not consent,
      Google may show non-personalized or limited ads, which use cookies or identifiers only where the law allows,
      such as for frequency capping, aggregated reporting, and fraud prevention. You can change your choice at any
      time with the “Privacy and cookie settings” link that the consent message adds to the Site.
    </p>

    <h3>Other advertising networks</h3>
    <p>
      We also work with another third-party advertising network. Its ads appear on our blog, tools, and app pages, and
      may include full-screen ads, notification-style ads, and links labeled “Sponsored”. We do not load its ad scripts
      on our home page.
    </p>
    <p>
      We do not show this network’s ads to visitors who appear to be in the European Economic Area, the United Kingdom,
      or Switzerland. We work this out from the approximate country of your IP address, which our hosting provider
      supplies, and we do not store it for this purpose.
    </p>
    <ul>
      <li>
        When you visit a page with these ads, the network and its advertisers may collect information such as your IP
        address, browser and device type, approximate location, the pages you view, and how you interact with ads. They
        may use cookies, local storage, and similar technologies to choose, limit, and measure ads.
      </li>
      <li>
        If you allow browser notifications when an ad asks, you may receive ads as notifications, even when you are not
        on the Site. You can turn them off at any time in your browser’s notification settings.
      </li>
      <li>
        Clicking an ad or sponsored link takes you to a website we do not control, which has its own privacy policy.
      </li>
      <li>
        The Google settings described above may not apply to this network. You can limit its tracking by blocking
        or deleting cookies and site data in your browser.
      </li>
    </ul>

    <h2>Other third-party services</h2>
    <p>The Site relies on trusted providers that may process limited data on our behalf:</p>
    <ul>
      <li><strong>Cloudinary</strong>, for image hosting and delivery.</li>
      <li><strong>Cal.com</strong>, for booking calls.</li>
      <li><strong>Stripe</strong>, for processing payments. We never see or store your full card details.</li>
      <li><strong>ElevenLabs</strong>, for the optional voice/chat assistant.</li>
      <li><strong>Render</strong> and <strong>MongoDB Atlas</strong>, for hosting the Site and its content.</li>
    </ul>
    <p>Each provider handles data under its own privacy policy.</p>

    <h2>Your choices and rights</h2>
    <p>
      You can block or delete cookies in your browser settings; some features may not work without them. Depending
      on where you live (for example under the GDPR in Europe or the CCPA/CPRA in California), you may have the right
      to access, correct, delete, or port your personal information, to object to or restrict certain processing, and
      to opt out of the “sale” or “sharing” of personal information for targeted advertising. To make a request, email{' '}
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We will not discriminate against you for exercising
      your rights.
    </p>

    <h2>Data retention and security</h2>
    <p>
      We keep information only as long as needed for the purposes above or as required by law, and we use reasonable
      safeguards to protect it. No method of transmission or storage is completely secure.
    </p>

    <h2>Children’s privacy</h2>
    <p>
      The Site is not directed to children under 13 (or under 16 in the EEA), and we do not knowingly collect their
      personal information. If you believe a child has provided us information, contact us and we will delete it.
    </p>

    <h2>Links to other websites</h2>
    <p>
      The Site links to external websites we do not control. Their privacy practices are their own; please review
      their policies.
    </p>

    <h2>Changes to this policy</h2>
    <p>
      We may update this policy from time to time. The “Last updated” date above shows when it last changed.
    </p>

    <h2>Contact</h2>
    <p>
      Questions about this policy? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or visit the{' '}
      <Link to="/contact">contact page</Link>.
    </p>
  </StaticPage>
);

export default PrivacyPolicyPage;
