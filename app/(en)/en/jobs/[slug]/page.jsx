
import VacancyContent from '../../../../components/vacancy-content';
import { publicJobs } from '../../../../../lib/db';
import { buildJobSchema } from '../../../../../lib/job-schema';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug, 'en');

  if (!j) return {};

  const base = 'https://www.dehaanrecruitment.com';
  const path = '/jobs/' + encodeURIComponent(slug);

  return {
    title: j.title + ' | DeHaan Recruitment',
    description: (j.description || j.title).slice(0, 160),
    alternates: {
      canonical: base + '/en' + path,
      languages: {
        nl: base + path,
        en: base + '/en' + path
      }
    }
  };
}

export default async function Job({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug, 'en');

  if (!j) notFound();

  const schema = buildJobSchema(j, true);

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

      <VacancyContent j={j} en={true} />
    </section>
  );
}
