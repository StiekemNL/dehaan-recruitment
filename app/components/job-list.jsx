import JobCard from './job-card';
import {publicJobs} from '../../lib/db';
import {jobCategories,categoryLabel} from '../../lib/job-categories';
import {countries,seniority} from '../../lib/talent-options';
const norm=x=>String(x??'').trim().toLowerCase();
const countryKey=x=>countries.find(pair=>pair.some(v=>norm(v)===norm(x)))?.[0]||String(x??'').trim();
const countryLabel=(x,en)=>countries.find(pair=>pair[0]===x)?.[en?1:0]||x;
const levels=['Starter / Trainee','Junior','Medior','Senior','Teamleider / Lead','Management','Directie / Executive'];
const enLevels=['Starter / Trainee','Junior','Mid-level','Senior','Team Lead','Management','Executive'];
const workplaces=[['onsite','Op locatie','On site'],['hybrid','Hybride','Hybrid'],['remote','Op afstand','Remote']];
export default async function JobList({searchParams,en=false}){
 const p=await searchParams; const get=k=>typeof p?.[k]==='string'?p[k].trim():'';
 const q=get('q'),country=countryKey(get('country')),category=get('category'),workplace=get('workplace'),level=get('seniority');
 const jobs=await publicJobs(undefined,en?'en':'nl');
 const unique=xs=>[...new Set(xs.filter(Boolean))];
 const countryOptions=unique([...jobs.map(j=>countryKey(j.country)),country]).sort();
 const categories=unique([...jobCategories,...jobs.map(j=>j.category),category]);
 const results=jobs.filter(j=>(!country||norm(countryKey(j.country))===norm(country))&&(!category||norm(j.category)===norm(category))&&(!workplace||j.workplace_type===workplace)&&(!level||j.seniority_level===level)&&norm([j.title,j.city,j.country,countryLabel(countryKey(j.country),en),j.required_languages,j.category,categoryLabel(j.category,en),j.description].join(' ')).includes(norm(q)));
 const total=results.length, pages=Math.max(1,Math.ceil(total/12)); const page=Math.min(pages,Math.max(1,parseInt(get('page'),10)||1));
 const base=en?'/en/jobs':'/jobs';
 const href=n=>{const params=new URLSearchParams();for(const [k,v] of Object.entries({q,country,category,workplace,seniority:level}))if(v)params.set(k,v);if(n>1)params.set('page',String(n));return base+(params.size?'?'+params.toString():'');};
 const numbers=unique([1,...Array.from({length:5},(_,i)=>page+i-2).filter(n=>n>1&&n<pages),pages]).sort((a,b)=>a-b);
 return <section className="section"><div className="eyebrow">{en?'CAREERS / FIND A JOB':'CARRIÈRE / VIND EEN BAAN'}</div><h1>{en?'Find your next chapter.':'Vind jouw volgende uitdaging.'}</h1><form className="search job-filter" action={base}><label>{en?'KEYWORD':'ZOEKWOORD'}<input name="q" defaultValue={q} placeholder={en?'Job title or language':'Functie of taal'}/></label><label>{en?'COUNTRY':'LAND'}<select name="country" defaultValue={country}><option value="">{en?'All countries':'Alle landen'}</option>{countryOptions.map(c=><option key={c} value={c}>{countryLabel(c,en)}</option>)}</select></label><label>{en?'SECTOR':'BRANCHE / VAKGEBIED'}<select name="category" defaultValue={category}><option value="">{en?'All sectors':'Alle branches'}</option>{categories.map(c=><option key={c} value={c}>{categoryLabel(c,en)}</option>)}</select></label><label>{en?'WORKPLACE':'WERKPLEK'}<select name="workplace" defaultValue={workplace}><option value="">{en?'All workplaces':'Alle werkvormen'}</option>{workplaces.map(([v,n,e])=><option key={v} value={v}>{en?e:n}</option>)}</select></label><label>{en?'SENIORITY':'SENIORITEIT'}<select name="seniority" defaultValue={level}><option value="">{en?'All levels':'Alle niveaus'}</option>{unique([...seniority,...jobs.map(j=>j.seniority_level),level]).map(v=><option key={v} value={v}>{en?enLevels[levels.indexOf(v)]||v:v}</option>)}</select></label><div className="job-filter-actions"><button className="button">{en?'Search jobs':'Zoek vacatures'} →</button><a href={base}>{en?'Clear filters':'Wis filters'}</a></div></form><p className="job-result-count" aria-live="polite">{total} {en?(total===1?'vacancy found':'vacancies found'):(total===1?'vacature gevonden':'vacatures gevonden')}{total>12&&` · ${en?'Page':'Pagina'} ${page} / ${pages}`}</p><div className="cards">{results.slice((page-1)*12,page*12).map(j=><JobCard key={j.id} j={j} en={en}/>)}</div>{!total&&<p>{en?'No matching vacancies at the moment.':'Momenteel geen passende vacatures.'}</p>}{pages>1&&<nav className="job-pagination" aria-label={en?'Vacancy pages':'Vacaturepagina’s'}>{page>1&&<a href={href(page-1)}>{en?'Previous':'Vorige'}</a>}{numbers.map((n,i)=><span key={n}>{i>0&&n-numbers[i-1]>1&&<span className="job-page-gap">…</span>}<a href={href(n)} aria-current={n===page?'page':undefined}>{n}</a></span>)}{page<pages&&<a href={href(page+1)}>{en?'Next':'Volgende'}</a>}</nav>}<p><a className="button" href={en?'/en/apply':'/apply'}>{en?'Open application':'Open sollicitatie versturen'}</a></p></section>;
}
