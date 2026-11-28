import {createClient} from '@supabase/supabase-js';
import {randomUUID} from 'node:crypto';
export const runtime='nodejs';
export async function POST(req){
 const fail=(status=400)=>Response.json({ok:false},{status});
 if(!process.env.SUPABASE_SECRET_KEY)return fail(503);
 if(Number(req.headers.get('content-length'))>4500000)return fail(413);
 const origin=req.headers.get('origin'); if(origin!==new URL(req.url).origin)return fail(403);
 let f;try{f=await req.formData()}catch{return fail()}
 const val=k=>String(f.get(k)||'').trim();
 if(val('website')||val('consent')!=='yes')return fail();
 const p={};for(const k of ['first_name','last_name','email','phone','city','country','desired_role','motivation','job_id'])p[k]=val(k);
 if(!p.first_name||!p.last_name||!p.phone||!/^\S+@\S+\.\S+$/.test(p.email)||Object.entries(p).some(([k,v])=>v.length>(k==='motivation'?4000:254)))return fail();
 if(p.job_id&&!/^[0-9a-f-]{36}$/i.test(p.job_id))return fail();
 const file=f.get('cv');const types={'application/pdf':'pdf','application/msword':'doc','application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx'};
 if(!file||!types[file.type]||!file.size||file.size>4*1024*1024)return fail();
 const bytes=Buffer.from(await file.arrayBuffer());const ext=types[file.type];if(ext==='pdf'&&bytes.subarray(0,5).toString()!=='%PDF-'||ext==='doc'&&bytes.subarray(0,8).toString('hex')!=='d0cf11e0a1b11ae1'||ext==='docx'&&bytes.subarray(0,4).toString('hex')!=='504b0304')return fail();
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const rate=await s.rpc('website_application_rate',{p_key:Buffer.from(p.email.toLowerCase()).toString('base64')});if(rate.error||!rate.data)return fail(429);
 const path='website/'+randomUUID()+'.'+ext;const bucket=s.storage.from('candidate-documents');
 const upload=await bucket.upload(path,bytes,{contentType:file.type,upsert:false});if(upload.error)return fail(503);
 const result=await s.rpc('submit_website_application',{p:{...p,file_name:file.name.slice(0,200),storage_path:path,mime_type:file.type,file_size:file.size}});
 if(result.error){await bucket.remove([path]);return fail(409)}
 if(process.env.RESEND_API_KEY&&process.env.APPLICATION_FROM_EMAIL){const send=async(to,subject,text)=>{try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.APPLICATION_FROM_EMAIL,to:[to],subject,text}),signal:AbortSignal.timeout(5000)});if(!r.ok)console.error('Application email failed',r.status)}catch{console.error('Application email unavailable')}};await Promise.all([send(p.email,'DeHaan Recruitment | Application received','Bedankt voor je sollicitatie. Thank you for your application.'),send('bastiaan@dehaanrecruitment.com','Nieuwe sollicitatie','Er is een nieuwe sollicitatie. Bekijk deze in het beheerdersportaal.')]);}
 return Response.json({ok:true});
}
