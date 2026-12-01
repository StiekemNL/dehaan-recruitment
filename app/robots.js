
export default function robots() {
  const live = process.env.PUBLIC_INDEXING === 'true';

  return live
    ? {
        rules: {
          userAgent: '*',
          allow: '/',
          disallow: ['/admin', '/api/']
        },
        sitemap: 'https://www.dehaanrecruitment.com/sitemap.xml'
      }
    : {
        rules: {
          userAgent: '*',
          disallow: '/'
        }
      };
}
