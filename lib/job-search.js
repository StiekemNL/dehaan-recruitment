import dataset from './data/nl-postcodes.json';
export const norm=x=>String(x??'').trim().toLowerCase();
const alias=x=>norm(x)==='den bosch'?"'s-hertogenbosch":norm(x);
export const provinces=[...new Set(dataset.rows.map(r=>r[2]))].sort();
export function locate(value){const q=alias(value);const pc=q.match(/^(\d{4})(?:\s?[a-z]{2})?$/);const rows=dataset.rows.filter(r=>pc?r[0]===pc[1]:alias(r[1])===q);if(!rows.length)return null;const ps=[...new Set(rows.map(r=>r[2]))];if(ps.length!==1||(!pc&&new Set(rows.map(r=>r[3])).size>1))return null;return {latitude:rows.reduce((s,r)=>s+r[4],0)/rows.length,longitude:rows.reduce((s,r)=>s+r[5],0)/rows.length,province:ps[0]};}
export function distance(a,b){if(!a||!b||[a.latitude,a.longitude,b.latitude,b.longitude].some(v=>v==null||!Number.isFinite(Number(v))))return Infinity;const rad=x=>x*Math.PI/180;const h=Math.sin(rad(b.latitude-a.latitude)/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(rad(b.longitude-a.longitude)/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));}
export function jobDistance(j,origin){if(j.location_resolved)return distance(j,origin);return Math.min(...String(j.city||'').split('/').map(s=>distance(locate(s),origin)));}
export function locationMatches(j,origin,radius){if(!origin)return false;if(jobDistance(j,origin)<=radius)return true;const city=norm(j.city);if(j.workplace_type==='remote'||city==='remote'||city.startsWith('landelijk'))return true;if(j.location_resolved)return false;if(j.province)return j.province===origin.province;if(city==='oost nederland')return ['Gelderland','Overijssel'].includes(origin.province);return false;}
export function salaryValue(j){if(!j.show_salary||norm(j.salary_currency||'EUR')!=='eur'||j.salary_type==='negotiable')return null;const raw=['fixed','indicative'].includes(j.salary_type)?j.salary_amount:j.salary_max??j.salary_min;if(raw==null||!Number.isFinite(Number(raw))||Number(raw)<=0)return null;const n=Number(raw);if(j.salary_period==='monthly')return n;if(j.salary_period==='yearly')return n/12;if(j.salary_period==='hourly'&&Number(j.hours_per_week)>0)return n*Number(j.hours_per_week)*52/12;return null;}

export function employmentMatches(job, filter) {
  if (!filter) return true;
  const type = norm(job.employment_type).replace(/[\s_-]/g, '');
  const full = type.includes('fulltime');
  const part = type.includes('parttime') || type.includes('partime');
  const freelance = /freelance|zzp/.test(type);
  const hours = Number(job.hours_per_week);
  if (filter === 'freelance') return freelance;
  if (filter === 'temporary') return /tijdelijk|temporary/.test(type);
  if (filter === 'contract') return /^(contract|loondienst|vast)$/.test(type);
  if (filter !== 'full_time' && filter !== 'part_time') return job.employment_type === filter;
  if (freelance) return false;
  if (full || part) return filter === 'full_time' ? full : part;
  if (!/loondienst|vast|contract|tijdelijk|temporary/.test(type) || !Number.isFinite(hours) || hours <= 0) return false;
  return filter === 'part_time' ? hours <= 32 : hours >= 36;
}
