import { AD_SCRIPTS, CONTENT_ROUTES, isAdRoute } from './adScripts';

test('no ad script is ever allowed on the home page', () => {
  ['/', '', '//'].forEach((path) => {
    AD_SCRIPTS.forEach(({ routes }) => expect(isAdRoute(path, routes)).toBe(false));
    expect(isAdRoute(path, ['/', '/*'])).toBe(false);
  });
});

test('content routes cover the blog, tools and apps only', () => {
  ['/blog', '/blog/', '/blog/a-post', '/tools', '/apps', '/apps/qr-code-generator', '/apps/roi-calculator']
    .forEach((path) => expect(isAdRoute(path, CONTENT_ROUTES)).toBe(true));
  ['/about', '/contact', '/projects', '/services/seo-boost', '/admin/blog', '/admin/tools', '/blogging']
    .forEach((path) => expect(isAdRoute(path, CONTENT_ROUTES)).toBe(false));
});
