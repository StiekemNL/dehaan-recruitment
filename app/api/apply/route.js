import {countries,languages,education,seniority} from '../../../lib/talent-options';
import {createClient} from '@supabase/supabase-js';
import {requestTalentPool} from '../../../lib/talent-pool';
import {randomUUID} from 'node:crypto';
export const runtime='nodejs';
export async function POST(req){
 const fail=(status=400)=>Response.json({ok:false},{status});
 if(!process.env.SUPABASE_SECRET_KEY)return fail(503);
 if(Number(req.headers.get('content-length'))>4500000)return fail(413);
 const origin=req.headers.get('origin'); if(origin!==new URL(req.url).origin)return fail(403);
 let f;try{f=await req.formData()}catch{return fail()}
 const val=k=>String(f.get(k)||'').trim();
 if(val('website')||val('consent')!=='yes'||(val('pool_only')==='yes'&&val('talent_pool')!=='yes'))return fail();
 const p={};for(const k of ['first_name','last_name','email','phone','city','country','desired_role','motivation','job_id'])p[k]=val(k);
 if(!p.first_name||!p.last_name||!p.phone||!/^\S+@\S+\.\S+$/.test(p.email)||Object.entries(p).some(([k,v])=>v.length>(k==='motivation'?4000:254)))return fail();
 if(p.job_id&&!/^[0-9a-f-]{36}$/i.test(p.job_id))return fail();
 const file=f.get('cv');const types={'application/pdf':'pdf','application/msword':'doc','application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx'};
 if(!file||!types[file.type]||!file.size||file.size>4*1024*1024)return fail();
 const bytes=Buffer.from(await file.arrayBuffer());const ext=types[file.type];if(ext==='pdf'&&bytes.subarray(0,5).toString()!=='%PDF-'||ext==='doc'&&bytes.subarray(0,8).toString('hex')!=='d0cf11e0a1b11ae1'||ext==='docx'&&bytes.subarray(0,4).toString('hex')!=='504b0304')return fail();
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const rate=await s.rpc('website_application_rate',{p_key:Buffer.from(p.email.toLowerCase()).toString('base64')});if(rate.error||!rate.data)return fail(429);
 const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim(); if(ip){const r=await s.rpc('website_application_rate',{p_key:'ip:'+ip});if(r.error||!r.data)return fail(429);}
 const en=val('language')==='en';
 const profile={preferred_language:en?'en':'nl'};
 for(const [k,allowed] of Object.entries({native_language:languages.map(x=>x[0]),education_level:education,seniority_level:seniority})){const v=val(k);if(v&&!allowed.includes(v))return fail();if(v)profile[k]=v;}
 if(p.country&&!countries.some(x=>x[0]===p.country))return fail();
 for(const [k,allowed] of Object.entries({other_languages:languages.map(x=>x[0]),preferred_countries:countries.map(x=>x[0])})){const v=[...new Set(f.getAll(k).map(String))];if(v.some(x=>!allowed.includes(x)))return fail();const cleaned=k==='other_languages'?v.filter(x=>x!==profile.native_language):v;if(cleaned.length)profile[k]=cleaned;}
 const years=val('years_of_experience');if(years){if(!/^\d{1,2}$/.test(years)||Number(years)>80)return fail();profile.years_of_experience=Number(years);}
 const date=val('available_from');if(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return fail();profile.available_from=date;}
 const extra=Object.entries(profile).filter(([k])=>k!=='preferred_language').map(([k,v])=>k+': '+v).join('\n');if(extra)p.motivation+='\n'+extra;
 const path='website/'+randomUUID()+'.'+ext;const bucket=s.storage.from('candidate-documents');
 const upload=await bucket.upload(path,bytes,{contentType:file.type,upsert:false});if(upload.error)return fail(503);
 const result=await s.rpc('submit_website_application_profile',{profile,p:{...p,file_name:file.name.slice(0,200),storage_path:path,mime_type:file.type,file_size:file.size}});
 if(result.error){await bucket.remove([path]);if(result.error.code==='23505'||result.error.message==='Duplicate application')return Response.json({ok:false,code:'duplicate'},{status:409});if(result.error.message==='Vacancy unavailable')return Response.json({ok:false,code:'vacancy_unavailable'},{status:409});console.error('Application RPC failed',result.error.code);return fail(503)}
 if(process.env.RESEND_API_KEY&&process.env.APPLICATION_FROM_EMAIL){const send=async(to,subject,text)=>{try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.APPLICATION_FROM_EMAIL,to:[to],subject,text,html:`<div style="font-family:Arial;max-width:620px;margin:auto;color:#101D30"><div style="background:#101D30;color:white;padding:24px;font-size:24px;font-weight:bold">DEHAAN<span style="color:#E87532">.</span> RECRUITMENT</div><div style="padding:24px;white-space:pre-line">${text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")}</div><div style="border-top:3px solid #E87532;padding:20px">Recruitment made personal. · dehaanrecruitment.com</div></div>`}),signal:AbortSignal.timeout(5000)});if(!r.ok)console.error('Application email failed',r.status)}catch{console.error('Application email unavailable')}};await Promise.all([send(p.email,en?'Thank you for your application | DeHaan Recruitment':'Bedankt voor je sollicitatie | DeHaan Recruitment',en?`Dear ${p.first_name},\n\nThank you for your application and CV. I will personally review your application and contact you if a suitable opportunity arises or further information is needed.\n\nKind regards,\nBastiaan de Haan\nIndependent Recruitment Specialist`:`Beste ${p.first_name},\n\nBedankt voor je sollicitatie en CV. Ik bekijk je gegevens persoonlijk en neem contact op zodra er een passende mogelijkheid is of ik aanvullende informatie nodig heb.\n\nMet vriendelijke groet,\nBastiaan de Haan\nIndependent Recruitment Specialist`),send('bastiaan@dehaanrecruitment.com','Nieuwe sollicitatie',`Nieuwe sollicitatie ontvangen: ${p.first_name} ${p.last_name}\nType: ${p.job_id?'Vacature':'Open sollicitatie'}\nBekijk het dossier: https://dehaanrecruitment.com/admin/`)]);}
 let talentPool='not_requested';
 if(val('talent_pool')==='yes'){try{talentPool=await requestTalentPool(s,p.email,en,new URL(req.url).origin)?'sent':'failed'}catch{talentPool='failed'}}
 return Response.json({ok:true,talentPool});
}
