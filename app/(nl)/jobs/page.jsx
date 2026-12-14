import JobList from '../../../components/job-list';
export const dynamic='force-dynamic';
export default function Jobs({searchParams}){return <JobList searchParams={searchParams} en/>;}

export async function generateMetadata({searchParams}){const p=await searchParams;const filtered=Object.keys(p||{}).some(k=>k!=='page');const page=Math.max(1,parseInt(p?.page,10)||1);return {title:'Jobs in the Netherlands and Europe | DeHaan Recruitment',description:'Explore current vacancies by sector, location and experience.',alternates:{canonical:'/en/jobs'+(!filtered&&page>1?'?page='+page:'')},robots:{index:process.env.PUBLIC_INDEXING==='true'&&!filtered,follow:process.env.PUBLIC_INDEXING==='true'}};}
