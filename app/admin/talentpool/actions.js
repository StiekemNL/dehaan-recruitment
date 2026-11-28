'use server';
import {admin} from '../../../lib/db';
import {redirect} from 'next/navigation';
export async function withdrawTalentPool(id,form){const s=await admin();const path='/admin/candidates?view='+encodeURIComponent(id);if(form.get('confirm')!=='yes')redirect(path+'&error=1');const {data,error}=await s.rpc('withdraw_talent_pool',{p_id:id});redirect(path+(error||!data?'&error=1':'&saved=1'));}
