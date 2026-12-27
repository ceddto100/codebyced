import React from 'react';
import { Link } from 'react-router-dom';
import StaticPage from '../../components/StaticPage';
import pageMeta from '../../config/pageMeta.json';

const UPDATED = 'December 9, 2026';

const TermsPage = () => (
  <StaticPage
    title="Terms of Use | CodeByCed"
    description={pageMeta['/terms'].description}
    path="/terms"
    heading="Terms of Use"
    updated={UPDATED}
  >
    <p>
      These Terms of Use govern your use of <a href="https://codebyced.com">codebyced.com</a> (the “Site”), operated by
      Cedrick Carter (“CodeByCed”, “we”, “us”). By accessing the Site you agree to these terms. If you do not agree,
      please do not use the Site.
    </p>

    <h2>Use of the Site</h2>
    <p>
      You may read, share links to, and quote brief excerpts of our content with attribution and a link back to the
      original page. You agree not to copy or republish entire articles, scrape the Site in a way that harms its
      performance, attempt to access restricted areas, or use the Site for any unlawful purpose.
    </p>

    <h2>Intellectual property</h2>
    <p>
      Unless stated otherwise, the text, graphics, logos, and code examples on the Site are owned by CodeByCed or its
      licensors. Code snippets in tutorials may be used in your own projects at your own risk.
    </p>

    <h2>Services and purchases</h2>
    <p>
      Paid services and products offered on the Site are described on their own pages. Payments are processed by
      Stripe. Any project work is governed by the separate agreement or quote you accept at the time of purchase.
    </p>

    <h2>Third-party links and advertising</h2>
    <p>
      The Site contains links to third-party websites and displays ads served by third parties such as Google. We are
      not responsible for the content, products, or practices of those third parties.
    </p>

    <h2>No warranty</h2>
    <p>
      Content is provided “as is” for general information. See our <Link to="/disclaimer">Disclaimer</Link> for more.
      To the fullest extent permitted by law, CodeByCed disclaims all warranties, express or implied.
    </p>

    <h2>Limitation of liability</h2>
    <p>
      To the fullest extent permitted by law, CodeByCed will not be liable for any indirect, incidental, or
      consequential damages arising from your use of the Site or reliance on its content.
    </p>

    <h2>Changes</h2>
    <p>
      We may update these terms at any time. Continued use of the Site after changes means you accept the updated
      terms.
    </p>

    <h2>Contact</h2>
    <p>
      Questions? Visit the <Link to="/contact">contact page</Link>. Our handling of personal data is described in the{' '}
      <Link to="/privacy-policy">Privacy Policy</Link>.
    </p>
  </StaticPage>
);

export default TermsPage;
