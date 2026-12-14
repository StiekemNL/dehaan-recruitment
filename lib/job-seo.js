const base = 'https://www.dehaanrecruitment.com';
const clean = v => String(v || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
export function jobMetadata(j,en=false) {
 const path='/jobs/'+encodeURIComponent(j.slug), url=base+(en?'/en':'')+path;
 const city=clean(j.city), raw=clean(!en&&j.seo_title || j.title);
 const title=raw+(city&&!raw.toLowerCase().includes(city.toLowerCase())?' – '+city:'')+' | DeHaan Recruitment';
 const description=clean(!en&&j.seo_description || [j.title,city,j.description].filter(Boolean).join('. ')).slice(0,160);
 const languages=j.hasEnglish?{nl:base+path,en:base+'/en'+path}:undefined;
 return {title,description,alternates:{canonical:en&&!j.hasEnglish?base+path:url,...(languages?{languages}:{})},robots:{index:process.env.PUBLIC_INDEXING==='true'&&(!en||j.hasEnglish),follow:process.env.PUBLIC_INDEXING==='true'},openGraph:{title,description,url,siteName:'DeHaan Recruitment',locale:en?'en_GB':'nl_NL',images:['/og-image.png']},twitter:{card:'summary_large_image',title,description,images:['/og-image.png']}};
}
