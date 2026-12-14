import JobList from '../../components/job-list';
export const dynamic='force-dynamic';
export default function Jobs({searchParams}){return <JobList searchParams={searchParams}/>;}

export async function generateMetadata({searchParams}){const p=await searchParams;const filtered=Object.keys(p||{}).some(k=>k!=='page');const page=Math.max(1,parseInt(p?.page,10)||1);return {title:'Actuele vacatures in Nederland en Europa | DeHaan Recruitment',description:'Bekijk actuele vacatures per branche, locatie en ervaringsniveau en solliciteer rechtstreeks.',alternates:{canonical:'/jobs'+(!filtered&&page>1?'?page='+page:'')},robots:{index:process.env.PUBLIC_INDEXING==='true'&&!filtered,follow:process.env.PUBLIC_INDEXING==='true'}};}
