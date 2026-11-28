import {articles} from "./components/career-articles";
import {publicJobs} from '../lib/db';
export const dynamic='force-dynamic';
export default async function sitemap(){if(process.env.PUBLIC_INDEXING!=='true')return [];const base='https://dehaanrecruitment.com';const paths=['','/jobs','/locations','/employers','/about','/guide','/contact','/apply','/talentpool','/privacy','/terms','/cookies'];const jobs=await publicJobs();return ['', '/en'].flatMap(prefix=>[...paths,...articles.map(a=>"/guide/"+a.slug),...jobs.map(j=>'/jobs/'+encodeURIComponent(j.slug))].map(path=>({url:base+prefix+path})));}
