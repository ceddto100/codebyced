import { AD_SCRIPTS, CONTENT_ROUTES, READING_ROUTES, isAdRoute, isAdminPath } from './adScripts';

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

test('full-screen ads stay off the apps', () => {
  ['/blog', '/blog/a-post', '/tools'].forEach((path) => expect(isAdRoute(path, READING_ROUTES)).toBe(true));
  ['/apps', '/apps/roi-calculator'].forEach((path) => expect(isAdRoute(path, READING_ROUTES)).toBe(false));
});

test('admin paths are recognised', () => {
  ['/admin', '/admin/', '/admin/login', '/Admin/blog'].forEach((path) => expect(isAdminPath(path)).toBe(true));
  ['/', '/blog', '/administration'].forEach((path) => expect(isAdminPath(path)).toBe(false));
});
