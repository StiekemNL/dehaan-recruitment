'use client';
import {useRouter} from 'next/navigation';
export default function SortJobs({en,sort,query}){
 const router=useRouter();
 return <label style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap',fontSize:'0.85rem',fontWeight:600}}>{en?'Sort by':'Sorteren op'}<select value={sort} style={{padding:'10px 12px',minWidth:155,maxWidth:'100%',border:'1px solid #dce1e6',borderRadius:5,font:'inherit',background:'white',color:'#101D30'}} onChange={e=>{const next=new URLSearchParams(query);if(e.target.value)next.set('sort',e.target.value);else next.delete('sort');next.delete('page');router.push((en?'/en/jobs':'/jobs')+(next.size?'?'+next.toString():''),{scroll:false});}}><option value="">{en?'Newest':'Nieuwste eerst'}</option><option value="distance">{en?'Distance':'Afstand'}</option><option value="salary_desc">{en?'Highest salary':'Hoogste salaris'}</option><option value="salary_asc">{en?'Lowest salary':'Laagste salaris'}</option></select><input type="hidden" form="vacancy-search" name="sort" value={sort}/></label>;
}
