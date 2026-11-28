'use server';
import {admin} from '../../../lib/db';
import {redirect} from 'next/navigation';
export async function linkCandidate(form){const s=await admin();const job=String(form.get('job')),candidate=String(form.get('candidate'));const {data,error}=await s.rpc('link_talent_candidate',{p_job:job,p_candidate:candidate});redirect('/admin/matching?job='+encodeURIComponent(job)+'&result='+(error||!data?'error':'ok'));}
