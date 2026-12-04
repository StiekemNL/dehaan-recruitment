import {countries,languages} from './talent-options';
const norm=v=>String(v??'').trim().toLowerCase();
const canon=(v,options)=>norm(options.find(a=>a.some(x=>norm(x)===norm(v)))?.[0]||v);
const tokens=v=>norm(v).match(/[\p{L}\p{N}]+/gu)?.filter(x=>(x.length>2||['it','hr'].includes(x))&&!['and','the','van','voor','een','met','het'].includes(x))||[];
export const today=()=>new Date().toISOString().slice(0,10);
export const talentActive=c=>!c.archived_at&&c.talent_pool_consent===true&&c.retention_until>=today();
export const eligible=c=>!c.archived_at&&(talentActive(c)||(c.active_mediation===true&&c.mediation_until>=today()));
export const openJob=j=>['draft','published'].includes(j.status)&&(!j.closing_date||j.closing_date>=today());
const educationRank=v=>({'basisonderwijs':0,'vmbo':1,'havo':2,'vwo':3,'mbo 1':1,'mbo 2':2,'mbo 3':3,'mbo 4':4,'hbo / bachelor':5,'wo / bachelor':5,'hbo / master':6,'wo / master':6,'phd':7})[norm(v)];
const educationFits=(a,b)=>educationRank(a)>=educationRank(b);
export function match(job,c){const checks=[];const add=(label,known,pass,detail='')=>checks.push({label,state:!known?'Onbekend':pass?'Match':'Aandachtspunt',detail});
const required=(job.required_languages||[]).filter(Boolean).map(x=>canon(x,languages));const spoken=[c.native_language,...(c.other_languages||[])].filter(Boolean).map(x=>canon(x,languages));if(required.length)add('Talen',spoken.length,required.every(x=>spoken.includes(x)));if(job.country)add('Werkland',c.preferred_countries?.length,c.preferred_countries?.some(x=>canon(x,countries)===canon(job.country,countries)));if(job.minimum_experience_years!=null)add('Werkervaring',c.years_of_experience!=null,c.years_of_experience>=job.minimum_experience_years);if(job.seniority_level)add('Senioriteit',c.seniority_level,norm(c.seniority_level)===norm(job.seniority_level));if(job.education_level)add('Opleiding',educationRank(c.education_level)!=null&&educationRank(job.education_level)!=null,educationFits(c.education_level,job.education_level),'Indicatieve niveauvergelijking; diploma en richting handmatig controleren.');if(job.start_date)add('Startdatum',c.available_from,c.available_from<=job.start_date);
const prefs=tokens((c.preferred_categories||[]).join(' '));const title=tokens([job.title,job.category].join(' '));add('Functievoorkeur',prefs.length&&title.length,prefs.some(x=>title.includes(x)),'Indicatieve woordoverlap; geen inhoudelijke beoordeling.');
const ceiling=job.salary_type==='fixed'?job.salary_amount:job.salary_type==='range'||!job.salary_type?job.salary_max:null;add('Salaris',Number(c.expected_salary)>0&&Number(ceiling)>0&&!!c.salary_currency&&norm(c.salary_currency)===norm(job.salary_currency)&&!!c.salary_period&&c.salary_period===job.salary_period,Number(ceiling)>=Number(c.expected_salary),'Vergelijk bruto basisbedragen en uren handmatig.');
add('Uren',Number(c.preferred_hours)>0&&Number(job.hours_per_week)>0,Number(c.preferred_hours)===Number(job.hours_per_week));
if(c.max_travel_time&&c.max_travel_time!=='Onbeperkt')add('Reistijd',false,false,`${c.city||'Onbekend'} → ${job.city||'Onbekend'}; maximaal ${c.max_travel_time}. Route niet berekend.`);
if(c.motivation)add('Motivatie',false,false,'Lees de motivatie in het dossier; voorkeuren en uitsluitingen handmatig toetsen.');
const hits=checks.filter(x=>x.state==='Match').length,known=checks.filter(x=>x.state!=='Onbekend').length;return {checks,hits,known};}

// Dossier shortlist: transparent lexical relevance, not a hiring decision.
const domainGroups={solar:['solar','zonnepanelen','zonneenergie','ess','energieopslag','batterijopslag'],tech:['techniek','technisch','technische','technologie','elektronica','electronica','tech','engineering'],recruitment:['recruitment','recruiter','werving','uitzend','detachering'],software:['software','saas','ict','it','fintech'],bouw:['bouw','bouwsector','vastgoed'],hr:['hr','personeelszaken','verzuim','reintegration','reintegratie'],finance:['financieel','financiële','finance','hypotheek','verzekeringen','bank'],retail:['retail','winkel','winkelverkoop']};
const words=v=>new Set(tokens(v));
const domains=v=>{const w=words(v);return Object.keys(domainGroups).filter(k=>domainGroups[k].some(t=>w.has(t)));};
export function shortlistEvidence(job,c){
 const pref=(c.preferred_categories||[]).join(' ')||c.current_job_title||'';
 const wanted=words(pref), offered=words(job.title);
 const generic=new Set(['manager','medewerker','senior','junior','medior','specialist','adviseur','consultant','business','developer','account','sales','b2b','buitendienst','binnendienst','accountmanager','verkoper','commercieel']);
 const shared=[...wanted].filter(t=>offered.has(t)&&!generic.has(t));
 const commercial=w=>[...w].some(t=>['accountmanager','sales','verkoper','account','commercieel','business'].includes(t));
 const role=shared.length>0||(commercial(wanted)&&commercial(offered));
 const desired=domains(pref+' '+(c.motivation||''));
 const actual=domains([job.title,job.category].join(' '));
 const overlap=desired.filter(x=>actual.includes(x));
 const conflict=desired.length>0&&actual.length>0&&!overlap.length;
 const fieldConflict=(wanted.has('buitendienst')&&offered.has('binnendienst'))||(wanted.has('binnendienst')&&offered.has('buitendienst'));
 const checks=match(job,c).checks;
 const concerns=checks.filter(x=>x.state==='Aandachtspunt');
 const critical=concerns.filter(x=>['Werkervaring','Opleiding','Salaris','Uren','Talen'].includes(x.label));
 const relevant=role&&!conflict&&!fieldConflict&&(shared.length>0||overlap.length>0)&&critical.length<=1;
 const weights={Werkervaring:6,Opleiding:5,Senioriteit:4,Salaris:4,Uren:3,Talen:3};
 const score=shared.length*5+overlap.length*8+(role?3:0)+checks.reduce((n,x)=>n+(weights[x.label]||0)*(x.state==='Match'?1:x.state==='Aandachtspunt'?-1:0),0);
 return {relevant,score,detail:overlap.length?'Functie en herkende branchetermen komen overeen.':'Functiewoorden komen overeen; branche handmatig controleren.'};
}
