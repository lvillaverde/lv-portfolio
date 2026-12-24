import seo from './data/seo.json';

// scripts/prerender.js and the sitemap are driven by seo.json, so keep it sane.
test('every page in seo.json has a unique path, title and description', () => {
  const unique = (key) => new Set(seo.pages.map((p) => p[key])).size;
  expect(seo.pages.length).toBeGreaterThan(0);
  ['path', 'title', 'description'].forEach((key) => {
    expect(unique(key)).toBe(seo.pages.length);
  });
  seo.pages.forEach((p) => {
    expect(p.path.startsWith('/')).toBe(true);
    expect(p.description.length).toBeLessThanOrEqual(160);
  });
});
