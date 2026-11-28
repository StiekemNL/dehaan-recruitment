export function paymentStatus(i,today=new Date().toISOString().slice(0,10)){
 if(i.status==='cancelled')return 'Geannuleerd';
 if(i.status==='draft')return 'Concept';
 if(Number(i.amount_paid)>=Number(i.total_amount))return 'Betaald';
 if(i.due_date<today)return 'Te laat';
 return Number(i.amount_paid)>0?'Deels betaald':'Openstaand';
}
export function money(n,c='EUR'){return new Intl.NumberFormat('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n)||0)+' '+c;}
export function balance(i){return Math.max(0,Math.round((Number(i.total_amount)-Number(i.amount_paid))*100)/100);}
