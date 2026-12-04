'use server';
import {admin} from '../../../lib/db';
import {redirect} from 'next/navigation';
import {eligible,openJob} from '../../../lib/matching';
export async function linkCandidate(form){
 const s=await admin(),job=String(form.get('job')||''),candidate=String(form.get('candidate')||'');
 const back='/admin/matching?job='+encodeURIComponent(job)+'&result=';
 if(form.get('confirm')!=='yes')redirect(back+'error');
 const [j,c]=await Promise.all([s.from('jobs').select('*').eq('id',job).single(),s.from('candidates').select('*').eq('id',candidate).single()]);
 if(j.error||c.error||!openJob(j.data)||!eligible(c.data))redirect(back+'error');
 const existing=await s.from('applications').select('id').eq('job_id',job).eq('candidate_id',candidate).limit(1);
 if(existing.error)redirect(back+'error');
 if(existing.data.length)redirect(back+'duplicate');
 const result=await s.from('applications').insert({job_id:job,candidate_id:candidate,status:'new',source:'Interne matching'});
 redirect(back+(result.error?(result.error.code==='23505'?'duplicate':'error'):'ok'));
}
