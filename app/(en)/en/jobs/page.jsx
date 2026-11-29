import JobList from '../../../components/job-list';
export const dynamic='force-dynamic';
export default function Jobs({searchParams}){return <JobList searchParams={searchParams} en/>;}
