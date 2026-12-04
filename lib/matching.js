import {countries,languages} from './talent-options';
const norm=v=>String(v??'').trim().toLowerCase();
const canon=(v,options)=>norm(options.find(a=>a.some(x=>norm(x)===norm(v)))?.[0]||v);
const tokens=v=>norm(v).match(/[\p{L}\p{N}]+/gu)?.filter(x=>x.length>2&&!['and','the','van','voor','een','met','het'].includes(x))||[];
export const today=()=>new Date().toISOString().slice(0,10);
export const talentActive=c=>!c.archived_at&&c.talent_pool_consent===true&&c.retention_until>=today();
export const eligible=c=>!c.archived_at&&(talentActive(c)||(c.active_mediation===true&&c.mediation_until>=today()));
export const openJob=j=>['draft','published'].includes(j.status)&&(!j.closing_date||j.closing_date>=today());
export function match(job,c){const checks=[];const add=(label,known,pass,detail='')=>checks.push({label,state:!known?'Onbekend':pass?'Match':'Aandachtspunt',detail});
const required=(job.required_languages||[]).filter(Boolean).map(x=>canon(x,languages));const spoken=[c.native_language,...(c.other_languages||[])].filter(Boolean).map(x=>canon(x,languages));if(required.length)add('Talen',spoken.length,required.every(x=>spoken.includes(x)));if(job.country)add('Werkland',c.preferred_countries?.length,c.preferred_countries?.some(x=>canon(x,countries)===canon(job.country,countries)));if(job.minimum_experience_years!=null)add('Werkervaring',c.years_of_experience!=null,c.years_of_experience>=job.minimum_experience_years);if(job.seniority_level)add('Senioriteit',c.seniority_level,norm(c.seniority_level)===norm(job.seniority_level));if(job.education_level)add('Opleiding',c.education_level,norm(c.education_level)===norm(job.education_level),'Vergelijk niveau en gelijkwaardigheid handmatig.');if(job.start_date)add('Startdatum',c.available_from,c.available_from<=job.start_date);
const prefs=tokens((c.preferred_categories||[]).join(' '));const title=tokens([job.title,job.category].join(' '));add('Functievoorkeur',prefs.length&&title.length,prefs.some(x=>title.includes(x)),'Indicatieve woordoverlap; geen inhoudelijke beoordeling.');
const ceiling=job.salary_type==='fixed'?job.salary_amount:job.salary_type==='range'||!job.salary_type?job.salary_max:null;add('Salaris',Number(c.expected_salary)>0&&Number(ceiling)>0&&!!c.salary_currency&&norm(c.salary_currency)===norm(job.salary_currency)&&!!c.salary_period&&c.salary_period===job.salary_period,Number(ceiling)>=Number(c.expected_salary),'Vergelijk bruto basisbedragen en uren handmatig.');
add('Uren',Number(c.preferred_hours)>0&&Number(job.hours_per_week)>0,Number(c.preferred_hours)===Number(job.hours_per_week));
if(c.max_travel_time&&c.max_travel_time!=='Onbeperkt')add('Reistijd',false,false,`${c.city||'Onbekend'} → ${job.city||'Onbekend'}; maximaal ${c.max_travel_time}. Route niet berekend.`);
if(c.motivation)add('Motivatie',false,false,'Lees de motivatie in het dossier; voorkeuren en uitsluitingen handmatig toetsen.');
const hits=checks.filter(x=>x.state==='Match').length,known=checks.filter(x=>x.state!=='Onbekend').length;return {checks,hits,known};}
