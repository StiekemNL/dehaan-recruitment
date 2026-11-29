export const metadata = {"title": "Privacy notice | DeHaan Recruitment"};
const articles = [
  [
    "Controller",
    "DeHaanRecruitment LLC, 30 N Gould St, Ste N, Sheridan, WY 82801, United States, is the controller for its own recruitment services. Contact us using the email address below for privacy enquiries."
  ],
  [
    "Scope",
    "This notice covers visitors, candidates, business contacts and clients. The GDPR applies where processing falls within its territorial scope, including where the company is established outside the EU."
  ],
  [
    "Personal data",
    "We process names, contact details, city, country, CVs, education, languages, experience, availability, preferred roles and locations, motivation, application history, correspondence and relevant internal case notes. For business relationships we also process contact, contract and billing information."
  ],
  [
    "Sources",
    "Data comes from forms, documents and communications with you. If a client or another source provides relevant information, we will inform you where Article 14 GDPR requires it, including the source and categories."
  ],
  [
    "Recruitment and legal bases",
    "We assess applications, communicate and identify suitable roles. Where necessary for steps requested by you before entering a contract with us, Article 6(1)(b) GDPR applies; otherwise necessary recruitment processing relies on our legitimate interest in recruitment, balanced against your interests. Business contracts rely on contractual necessity where the individual is a party, otherwise legitimate interests."
  ],
  [
    "Security and legal obligations",
    "For abuse prevention we use technical request data, including IP addresses and a key derived from the email address for submission limits. This key is not anonymous. Security and dispute handling rely on legitimate interests; applicable statutory recordkeeping relies on Article 6(1)(c) GDPR."
  ],
  [
    "Required information",
    "Name, email, telephone and CV are required for the online application form. Without them the form cannot be processed. Acknowledging this notice is not blanket consent for other purposes."
  ],
  [
    "Sensitive data",
    "Do not submit identity numbers, medical data, criminal records or other sensitive information that is not necessary. Any exceptional processing requires a separate applicable legal basis and appropriate safeguards."
  ],
  [
    "Recipients",
    "Relevant employers may receive necessary candidate information for a specific recruitment process. They may act as independent controllers. We use Vercel for hosting, Supabase for database, authentication and documents, and Resend for application emails. Business email providers, advisers and competent authorities may also receive information where necessary."
  ],
  [
    "International transfers",
    "Our US company structure and international services may involve processing or access outside the EEA. Where Chapter V GDPR applies, transfers are permitted only under an applicable adequacy decision, appropriate safeguards such as standard contractual clauses, or a valid statutory derogation. Contact us for the specific transfer mechanism and a copy of applicable safeguards."
  ],
  [
    "Retention",
    "Our principle is necessity: application records are retained during the process and afterwards only as long as a specific legitimate purpose or legal obligation requires. For unsuccessful Dutch applications, the intended default is four weeks after completion. Contracts and invoices follow applicable statutory periods; security records are limited to the necessary security period. Automatic deletion is not part of the current website release."
  ],
  [
    "Talent pool",
    "You may voluntarily opt in to the talent pool when applying. After email confirmation, your consent is valid for twelve months. We use your details to contact you about suitable vacancies. Renewal requires fresh consent. You may withdraw consent at any time via our contact address without affecting earlier lawful processing. You can apply without consenting to the talent pool."
  ],
  [
    "Security",
    "The website uses restricted administration access, authentication and private document storage. We aim to limit access to records and apply appropriate organisational and technical safeguards. No system can guarantee absolute security."
  ],
  [
    "Automated decisions",
    "Applications are personally reviewed. Technical checks may block invalid, duplicate or excessive submissions. The current website does not make solely automated hiring decisions with legal or similarly significant effects."
  ],
  [
    "Your rights",
    "Where applicable you have rights of access, rectification, erasure, restriction, portability and objection to legitimate-interest processing. You may always object to direct marketing. You may withdraw consent where processing relies on it. We may request proportionate identity verification and normally respond within one month, subject to lawful extensions."
  ],
  [
    "Contact, complaints and changes",
    "Contact us using the address below. You may also complain to the competent supervisory authority, for example the Dutch Autoriteit Persoonsgegevens or the authority in the EU country where you live or work. We update this notice when relevant changes occur."
  ]
];
export default function Page(){return <section className="section legal-page" style={{maxWidth:1000,margin:'0 auto'}}><div style={{borderBottom:'3px solid #E87532',paddingBottom:24,marginBottom:28}}><p style={{fontWeight:700,color:'#E87532'}}>DEHAAN RECRUITMENT</p><h1 style={{fontSize:'clamp(2rem,4vw,3rem)',lineHeight:1.15}}>Privacy notice</h1><p>Last updated: 28 November 2026</p></div><nav aria-label="Contents" style={{background:'#f4f6f8',color:'#101D30',padding:'20px 24px',borderRadius:8}}><h2 style={{marginTop:0}}>Contents</h2><ol style={{paddingLeft:24,lineHeight:1.9}}>{articles.map(([heading],index)=><li key={index}><a style={{color:'#101D30',textDecoration:'underline'}} href={'#article-'+(index+1)}>{heading}</a></li>)}</ol></nav>{articles.map(([heading,body],index)=><article key={index} id={'article-'+(index+1)} style={{scrollMarginTop:110}}><h2>{index+1}. {heading}</h2><p>{body}</p></article>)}<p><a href="mailto:bastiaan@dehaanrecruitment.com">bastiaan@dehaanrecruitment.com</a></p></section>}
