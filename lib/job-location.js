import dataset from './data/nl-postcodes.json';

export const provinces = [...new Set(dataset.rows.map(r=>r[2]))].sort();
const normalize = v => String(v??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’‘]/g,"'").replace(/[-\s]+/g,' ').trim();
const aliases = new Map([['den bosch',"'s hertogenbosch"],['s hertogenbosch',"'s hertogenbosch"]]);
export function resolveJobLocation(country,city,hint){
  const empty={province:null,latitude:null,longitude:null,location_resolved:false};
  if(!['nederland','netherlands','nl'].includes(normalize(country)))return empty;
  const key=normalize(city), province=provinces.find(p=>normalize(p)===normalize(hint))||null;
  const region=provinces.find(p=>normalize(p)===key)||(key==='veluwe'?'Gelderland':null);
  if(region)return {...empty,province:region};
  const target=aliases.get(key)||key;
  const matches=dataset.rows.filter(r=>normalize(r[1])===target&&(!province||r[2]===province));
  const groups=new Set(matches.map(r=>JSON.stringify([r[2],r[3]])));
  if(groups.size!==1)return {...empty,province:province||null};
  const valid=matches.filter(r=>Number.isFinite(r[4])&&Number.isFinite(r[5]));
  if(!valid.length)return {...empty,province:matches[0][2]};
  return {province:matches[0][2],latitude:valid.reduce((s,r)=>s+r[4],0)/valid.length,longitude:valid.reduce((s,r)=>s+r[5],0)/valid.length,location_resolved:true};
}
