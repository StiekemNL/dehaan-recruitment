
import VacancyContent from '../../../../components/vacancy-content';
import { publicJobs } from '../../../../../lib/db';
import { buildJobSchema } from '../../../../../lib/job-schema';
import { jobMetadata } from '../../../../../lib/job-seo';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug, 'en');

  if (!j) return {};

  return jobMetadata(j, true);
}

export default async function Job({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug, 'en');

  if (!j) notFound();

  const schema = j.hasEnglish ? buildJobSchema(j, true) : null;

  const related=(await publicJobs(undefined, 'en')).filter(x=>x.id!==j.id && (x.category===j.category || x.city===j.city)).slice(0,4);
  const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:'https://www.dehaanrecruitment.com/en'},{'@type':'ListItem',position:2,name:'Jobs',item:'https://www.dehaanrecruitment.com/en/jobs'},{'@type':'ListItem',position:3,name:j.title,item:'https://www.dehaanrecruitment.com/en/jobs/'+encodeURIComponent(j.slug)}]};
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

      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb).replace(/</g,'\\u003c')}} />
      <VacancyContent j={j} en={true} />
      {related.length>0&&<div className="vd-shell"><h2>Related vacancies</h2><ul>{related.map(x=><li key={x.id}><a href={'/en/jobs/'+encodeURIComponent(x.slug)}>{x.title} – {x.city}</a></li>)}</ul></div>}
    </section>
  );
}
