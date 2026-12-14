
import VacancyContent from '../../../components/vacancy-content';
import { publicJobs } from '../../../../lib/db';
import { buildJobSchema } from '../../../../lib/job-schema';
import { jobMetadata } from '../../../../lib/job-seo';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug);

  if (!j) return {};

  return jobMetadata(j, false);
}

export default async function Job({ params }) {
  const { slug } = await params;
  const [j] = await publicJobs(slug);

  if (!j) notFound();

  const schema = buildJobSchema(j, false);

  const related=(await publicJobs(undefined, 'nl')).filter(x=>x.id!==j.id && (x.category===j.category || x.city===j.city)).slice(0,4);
  const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:'https://www.dehaanrecruitment.com/'},{'@type':'ListItem',position:2,name:'Vacatures',item:'https://www.dehaanrecruitment.com/jobs'},{'@type':'ListItem',position:3,name:j.title,item:'https://www.dehaanrecruitment.com/jobs/'+encodeURIComponent(j.slug)}]};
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
      <VacancyContent j={j} en={false} />
      {related.length>0&&<div className="vd-shell"><h2>Vergelijkbare vacatures</h2><ul>{related.map(x=><li key={x.id}><a href={'/jobs/'+encodeURIComponent(x.slug)}>{x.title} – {x.city}</a></li>)}</ul></div>}
    </section>
  );
}
