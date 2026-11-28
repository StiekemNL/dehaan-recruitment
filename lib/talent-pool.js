import 'server-only';
import {randomBytes,createHash} from 'node:crypto';
export const hashToken=t=>createHash('sha256').update(t).digest('hex');
export async function requestTalentPool(s,email,en,origin){
 if(!process.env.RESEND_API_KEY||!process.env.APPLICATION_FROM_EMAIL)return false;
 const {data:c,error}=await s.from('candidates').select('id,email').ilike('email',email.replace(/[\\%_]/g,'\\$&')).limit(2);
 if(error||c?.length!==1)return false;
 const token=randomBytes(32).toString('hex');
 const {error:e}=await s.from('talent_pool_tokens').insert({candidate_id:c[0].id,token_hash:hashToken(token),purpose:'confirm',expires_at:new Date(Date.now()+86400000).toISOString()});
 if(e)return false;
 const url=origin+'/talentpool-confirm#'+token;
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.APPLICATION_FROM_EMAIL,to:[c[0].email],subject:en?'Confirm your talent pool registration':'Bevestig je talentpoolaanmelding',text:(en?'Confirm your voluntary consent to retain your details for 12 months and contact you about suitable vacancies. You may withdraw at any time by contacting us.':'Bevestig je vrijwillige toestemming om je gegevens 12 maanden te bewaren en je te benaderen voor passende vacatures. Je kunt je toestemming altijd intrekken via ons contactadres.')+'\n\n'+url+'\n\nbastiaan@dehaanrecruitment.com'}),signal:AbortSignal.timeout(5000)});
 if(r.ok)await s.from('talent_pool_tokens').update({email_sent_at:new Date().toISOString()}).eq('token_hash',hashToken(token));
 return r.ok;
}
