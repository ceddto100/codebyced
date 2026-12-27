import React from 'react';
import { Link } from 'react-router-dom';
import StaticPage from '../../components/StaticPage';
import pageMeta from '../../config/pageMeta.json';

const UPDATED = 'December 9, 2026';

const DisclaimerPage = () => (
  <StaticPage
    title="Disclaimer | CodeByCed"
    description={pageMeta['/disclaimer'].description}
    path="/disclaimer"
    heading="Disclaimer"
    updated={UPDATED}
  >
    <h2>General information</h2>
    <p>
      The articles, tutorials, and tools on CodeByCed are published for general educational purposes. They reflect
      the author’s experience and research at the time of writing. Software, pricing, and features change often, so
      always verify details with the official documentation before relying on them. Nothing on this Site is legal,
      financial, or professional advice.
    </p>

    <h2>Use at your own risk</h2>
    <p>
      Code samples and automation workflows are provided as-is. Test them in a safe environment and back up your data
      before applying them to production systems.
    </p>

    <h2>Advertising</h2>
    <p>
      This Site displays ads, including ads served by Google AdSense. Advertisers do not influence our editorial
      content, and the appearance of an ad is not an endorsement of the product or service advertised.
    </p>

    <h2>Affiliate links</h2>
    <p>
      Some posts may contain affiliate links. If you buy something through one, we may earn a small commission at no
      extra cost to you. We only recommend tools we have used or believe are genuinely useful, and affiliate links are
      disclosed in the posts where they appear.
    </p>

    <h2>External links</h2>
    <p>
      We link to third-party websites for reference. We are not responsible for their content or availability.
    </p>

    <p>
      Questions about this disclaimer? <Link to="/contact">Contact us</Link>.
    </p>
  </StaticPage>
);

export default DisclaimerPage;
