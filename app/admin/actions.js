'use server';
import {db,admin} from '../../lib/db';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {sections} from './sections';
import {resolveJobLocation} from '../../lib/job-location';
import {notifyIndexNow} from '../../lib/indexnow';
import {getGoogleIndexingUrls} from '../../lib/google-indexing';
import {enqueueUrl,getJobContentHash} from '../../lib/seo-queue';

const INDEX_FIELDS='id,slug,status,internal_only,closing_date,published_at,title,description,responsibilities,requirements,benefits,country,city,workplace_type,employment_type,show_salary,salary_min,salary_max,salary_currency,salary_period,salary_type,salary_amount,title_en,description_en,responsibilities_en,requirements_en,benefits_en';

async function notifySearchEngines(previous,current){
  const tasks=[notifyIndexNow(previous,current)];
  if(process.env.PUBLIC_INDEXING==='true'){
    const before=new Set(getGoogleIndexingUrls(previous,'URL_UPDATED'));
    const after=new Set(getGoogleIndexingUrls(current,'URL_UPDATED'));
    for(const url of before){
      if(!after.has(url))tasks.push(Promise.resolve().then(()=>enqueueUrl({url,provider:'google',jobId:previous.id,type:'URL_DELETED',contentHash:getJobContentHash(previous,url,'URL_DELETED'),priority:10})));
    }
    for(const url of after){
      tasks.push(Promise.resolve().then(()=>enqueueUrl({url,provider:'google',jobId:current.id,type:'URL_UPDATED',contentHash:getJobContentHash(current,url,'URL_UPDATED'),priority:20})));
    }
  }
  const results=await Promise.allSettled(tasks);
  for(const result of results){
    if(result.status==='rejected')console.error('SEO notification enqueue failed:',result.reason?.message||'Unknown error');
  }
}

export async function login(form){const s=await db();const {error}=await s.auth.signInWithPassword({email:String(form.get('email')),password:String(form.get('password'))});if(error)redirect('/admin/login?error=login');const {data}=await s.rpc('is_recruitment_admin');if(!data){await s.auth.signOut();redirect('/admin/login?error=denied')}redirect('/admin');}
export async function logout(){const s=await db();await s.auth.signOut();redirect('/admin/login');}
export async function save(section,id,form){const s=await admin();const cfg=sections[section];if(!cfg?.fields)throw new Error('Invalid section');const row={};for(const [key,label,type] of cfg.fields){const v=String(form.get(key)??'').trim();row[key]=type==='checkbox'?form.has(key):type==='number'?(v===''?null:Number(v)):type==='array'?v.split(',').map(x=>x.trim()).filter(Boolean):v||null;}if(section==='candidates'&&row.max_travel_time&&!['15 minuten','30 minuten','45 minuten','60 minuten','90 minuten','120 minuten','Onbeperkt'].includes(row.max_travel_time))redirect('/admin/candidates?error=save'+(id?'&edit='+encodeURIComponent(id):''));if(section==='clients'&&row.reference_code){row.reference_code=row.reference_code.toUpperCase();if(!/^[A-Z0-9]{1,12}$/.test(row.reference_code))redirect('/admin/clients?error=save');}if(section==='vacancies'){
 delete row.reference_number;
 const hint=String(form.get('location_province_hint')??'').trim();
 const oldLocation=id?await s.from('jobs').select('country,city,province,latitude,longitude,location_resolved').eq('id',id).single():null;
 if(oldLocation?.error)redirect('/admin/vacancies?error=save&edit='+encodeURIComponent(id));
 const old=oldLocation?.data;
 if(!old||old.country!==row.country||old.city!==row.city||hint){
   Object.assign(row,resolveJobLocation(row.country,row.city,hint));
 }

 const back='/admin/vacancies?error=save'+(id?'&edit='+id:'');
 const {data:c,error}=await s.from('clients').select('relationship_type,company_name').eq('id',row.client_id).single();
 if(error||!c)redirect(back);
 if(row.agreement_id){const {data:a}=await s.from('client_agreements').select('client_id').eq('id',row.agreement_id).single();if(!a||a.client_id!==row.client_id)redirect(back);}
 if(['partner_fee','partner_payment_days','partner_guarantee_days'].some(k=>row[k]!=null&&(!Number.isFinite(row[k])||row[k]<0)))redirect(back);
 if(row.status==='published'&&!row.internal_only&&c.relationship_type==='partner'){
 const fields=['title','slug','description','responsibilities','requirements','benefits','title_en','description_en','responsibilities_en','requirements_en','benefits_en','seo_title','seo_description','city','country','relocation_details','required_languages'];
 const normalize=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const visible=normalize(fields.map(k=>row[k]).join(' '));
 if(!row.publication_reviewed||!row.description||!row.original_text||normalize(row.original_text)===normalize(row.description)||[c.company_name,row.end_employer,row.external_reference,row.external_url].filter(x=>x&&x.length>=3).some(x=>visible.includes(normalize(x))))redirect('/admin/vacancies?error=privacy'+(id?'&edit='+id:''));
 }
 }
 if(section==='commissions'){
 const back='/admin/commissions?error=save';
 if(!Number.isFinite(row.expected_amount)||!Number.isFinite(row.received_amount)||row.expected_amount<0||row.received_amount<0||row.received_amount>row.expected_amount||! /^[A-Z]{3}$/.test(row.currency||''))redirect(back);
 const {data:p}=await s.from('placements').select('applications(jobs(billing_method,clients(relationship_type)))').eq('id',row.placement_id).single();
 const j=p?.applications?.jobs;if(!j||j.clients?.relationship_type!=='partner'||!['partner','commission'].includes(j.billing_method))redirect(back);
 }
 if(section==='placements'&&row.agreement_id){const {data:a}=await s.from('client_agreements').select('*').eq('id',row.agreement_id).single();const {data:app}=await s.from('applications').select('job_id').eq('id',row.application_id).single();const {data:j}=await s.from('jobs').select('client_id').eq('id',app?.job_id).single();if(!a||!j||a.client_id!==j.client_id)redirect('/admin/placements?error=save');if(!id)for(const k of ['fee_type','fee_percentage','fixed_fee','currency','payment_terms_days','guarantee_days'])row[k]=a[k];}if(section==='placements'&&((row.fee_type==='percentage'&&(!(row.annual_salary>0)||row.fee_percentage===null||row.fee_percentage<0))||(row.fee_type==='fixed'&&!(row.fixed_fee>=0&&row.fixed_fee!==null))))redirect('/admin/placements?error=save');if(section==='invoices'){if(id){const {data:old}=await s.from('invoices').select('*').eq('id',id).single();if(!old)redirect('/admin/invoices?error=save');if(old.billing_snapshot){for(const k of Object.keys(row))if(!['amount_paid','status','notes'].includes(k))row[k]=old[k];}}else row.invoice_number='AUTO';if(row.subtotal<0||row.tax_rate<0||row.amount_paid<0||row.due_date<row.invoice_date)redirect('/admin/invoices?error=save');const total=Math.round(row.subtotal*(1+row.tax_rate/100)*100)/100;if(row.amount_paid>total)redirect('/admin/invoices?error=save');if(row.placement_id){const {data:pl}=await s.from('placements').select('application_id,currency').eq('id',row.placement_id).single();const {data:ap}=await s.from('applications').select('job_id').eq('id',pl?.application_id).single();const {data:j}=await s.from('jobs').select('client_id').eq('id',ap?.job_id).single();if(!j||j.client_id!==row.client_id||pl.currency!==row.currency)redirect('/admin/invoices?error=save');}if(!['draft','sent','cancelled'].includes(row.status)||!Number.isFinite(row.subtotal)||!Number.isFinite(row.tax_rate)||!Number.isFinite(row.amount_paid))redirect('/admin/invoices?error=save');if(row.status==='sent'&&row.amount_paid>=total){row.status='paid';row.paid_at=new Date().toISOString();}else row.paid_at=null;}if(section==='guarantees'&&row.end_date<row.start_date)redirect('/admin/guarantees?error=save');if(section==='vacancies'&&row.status==='published'){const old=id?await s.from('jobs').select('published_at').eq('id',id).single():null;row.published_at=old?.data?.published_at||new Date().toISOString();}const previousJob=section==='vacancies'&&id?await s.from('jobs').select(INDEX_FIELDS).eq('id',id).single():null;
const mutation=id?s.from(cfg.table).update(row).eq('id',id):s.from(cfg.table).insert(row);
const result=section==='vacancies'?await mutation.select(INDEX_FIELDS).single():await mutation;if(result.error)redirect('/admin/'+section+'?error=save'+(id?'&edit='+encodeURIComponent(id):''));revalidatePath('/');revalidatePath('/jobs');revalidatePath('/en/jobs');
if(section==='vacancies')await notifySearchEngines(previousJob?.data,result.data);
redirect('/admin/'+section+'?saved=1');}
export async function remove(section,id,form){const s=await admin();const cfg=sections[section];if(!['clients','agreements','vacancies'].includes(section)||form.get('confirm')!=='yes')redirect('/admin/'+section+'?error=delete');if(section==='vacancies'){const {count,error}=await s.from('applications').select('id',{count:'exact',head:true}).eq('job_id',id);if(error||count)redirect('/admin/'+section+'?error=delete');}if(section==='clients'){const {count,error}=await s.from('client_contacts').select('id',{count:'exact',head:true}).eq('client_id',id);if(error||count)redirect('/admin/'+section+'?error=delete');}const previousJob=section==='vacancies'?await s.from('jobs').select(INDEX_FIELDS).eq('id',id).single():null;
const {error}=await s.from(cfg.table).delete().eq('id',id);if(error)redirect('/admin/'+section+'?error=delete');revalidatePath('/');revalidatePath('/jobs');revalidatePath('/en/jobs');
if(section==='vacancies')await notifySearchEngines(previousJob?.data,null);
redirect('/admin/'+section+'?saved=1');}
export async function uploadCV(id,form){const s=await admin();const file=form.get('cv');const allowed={'application/pdf':'pdf','application/msword':'doc','application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx','image/jpeg':'jpg','image/png':'png'};const back='/admin/candidates?edit='+encodeURIComponent(id);if(!file||!allowed[file.type]||!file.size||file.size>10*1024*1024)redirect(back+'&error=file');const {data:person}=await s.from('candidates').select('id').eq('id',id).single();if(!person)redirect(back+'&error=file');const path=id+'/'+crypto.randomUUID()+'.'+allowed[file.type];const {error}=await s.storage.from('candidate-documents').upload(path,file,{contentType:file.type});if(error)redirect(back+'&error=file');const result=await s.from('candidate_documents').insert({candidate_id:id,document_type:'cv',file_name:file.name,storage_path:path,mime_type:file.type,file_size:file.size});if(result.error){await s.storage.from('candidate-documents').remove([path]);redirect(back+'&error=file')}redirect(back+'&saved=1');}
export async function addNote(id,form){const s=await admin();const note=String(form.get('note')||'').trim();const {data:{user}}=await s.auth.getUser();const back='/admin/candidates?edit='+encodeURIComponent(id);if(!note||note.length>10000)redirect(back+'&error=save');const {error}=await s.from('candidate_notes').insert({candidate_id:id,note,author_id:user.id});redirect(back+(error?'&error=save':'&saved=1'));}
export async function changeStage(id,form){const s=await admin();const status=String(form.get('status'));if(!['new','screening','submitted','interview','offer','hired','rejected'].includes(status))redirect('/admin/applications?error=save');const {error}=await s.from('applications').update({status}).eq('id',id);redirect('/admin/applications?'+(error?'error=save':'saved=1'));}
export async function archiveCandidate(id,restore){const s=await admin();const {error}=await s.from('candidates').update({archived_at:restore?null:new Date().toISOString()}).eq('id',id);redirect('/admin/candidates?'+(error?'error=save':'saved=1'));}
export async function uploadAgreement(id,form){const s=await admin();const file=form.get('cv');const back='/admin/agreements?view='+encodeURIComponent(id);const allowed={'application/pdf':'pdf','application/msword':'doc','application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx','image/jpeg':'jpg','image/png':'png'};if(!file||!allowed[file.type]||!file.size||file.size>4*1024*1024)redirect(back+'&error=file');const {data:record}=await s.from('client_agreements').select('id').eq('id',id).single();if(!record)redirect(back+'&error=file');const path=id+'/'+crypto.randomUUID()+'.'+allowed[file.type];const {error}=await s.storage.from('agreement-documents').upload(path,file,{contentType:file.type});if(error)redirect(back+'&error=file');const result=await s.from('agreement_documents').insert({agreement_id:id,file_name:file.name,storage_path:path,mime_type:file.type,file_size:file.size});if(result.error){await s.storage.from('agreement-documents').remove([path]);redirect(back+'&error=file')}redirect(back+'&saved=1');}
export async function deleteDocument(section,id,parent,form){const s=await admin();const agreement=section==='agreements';const table=agreement?'agreement_documents':'candidate_documents';const bucket=agreement?'agreement-documents':'candidate-documents';const key=agreement?'agreement_id':'candidate_id';const back='/admin/'+(agreement?'agreements':'candidates')+'?view='+encodeURIComponent(parent);if(form.get('confirm')!=='yes')redirect(back+'&error=file');const {data:d}=await s.from(table).select('storage_path').eq('id',id).eq(key,parent).single();if(!d)redirect(back+'&error=file');const {error}=await s.storage.from(bucket).remove([d.storage_path]);if(error)redirect(back+'&error=file');const result=await s.from(table).delete().eq('id',id).eq(key,parent);redirect(back+(result.error?'&error=file':'&saved=1'));}
export async function saveSettings(form){const s=await admin();const row={};for(const k of ['legal_name','trade_name','address','ein','email','phone','website','wise_iban','wise_bic','airwallex_iban','airwallex_bic','prefix','default_bank','default_language'])row[k]=String(form.get(k)||'').trim();row.payment_days=Number(form.get('payment_days'));const {error}=await s.from('billing_settings').update(row).eq('id',1);redirect('/admin/settings?'+(error?'error=1':'saved=1'));}
