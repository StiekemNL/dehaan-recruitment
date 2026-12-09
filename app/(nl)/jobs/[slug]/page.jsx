
import VacancyContent from '../../../components/vacancy-content';
import { publicJobs } from '../../../../lib/db';
import { buildJobSchema } from '../../../../lib/job-schema';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug);

  if (!j) return {};

  const base = 'https://www.dehaanrecruitment.com';
  const path = '/jobs/' + encodeURIComponent(slug);
  const url = base + path;
  const title = j.title + ' | DeHaan Recruitment';
  const image = base + '/og-image.png?v=2';

  const description = (j.description || j.title)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);

  return {
    title,
    description,

    alternates: {
      canonical: url,
      languages: {
        nl: url,
        en: base + '/en' + path
      }
    },

    openGraph: {
      title,
      description,
      url,
      siteName: 'DeHaan Recruitment',
      locale: 'nl_NL',
      type: 'website',
      images: [
        {
          url: image,
          type: 'image/png',
          alt: 'DeHaan Recruitment - ' + j.title
        }
      ]
    },

    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image]
    }
  };
}

export default async function Job({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug);

  if (!j) notFound();

  const schema = buildJobSchema(j, false);

  return (
    <section className="section vacancy-detail">
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, '\\u003c')
          }}
        />
      )}

      <VacancyContent j={j} en={false} />
    </section>
  );
}
