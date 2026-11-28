export const metadata = {"title": "Terms and conditions | DeHaan Recruitment"};
const articles = [
  [
    "Identity and scope",
    "DeHaanRecruitment LLC, 30 N Gould St, Ste N, Sheridan, WY 82801, United States, provides independent recruitment services. These terms apply to website use and services to the extent agreed."
  ],
  [
    "Services",
    "We connect candidates and clients. We are not automatically the employer, staffing agency or party to an employment contract."
  ],
  [
    "Candidates",
    "Applications are free. Provide accurate, current information and only documents you may lawfully share."
  ],
  [
    "Application process",
    "An application does not guarantee an interview, offer or placement. You may withdraw by email."
  ],
  [
    "Vacancies",
    "Vacancy information may change or expire. Final employment terms are agreed with the employer."
  ],
  [
    "Clients",
    "Clients provide accurate job information and are responsible for lawful, non-discriminatory selection and employment terms."
  ],
  [
    "Engagement and fees",
    "Scope, fees, currency, taxes, invoicing and payment terms are agreed in writing in advance. This website does not impose a separate placement fee."
  ],
  [
    "Candidate introductions",
    "Terms concerning prior knowledge, introductions, candidate protection and subsequent placements apply only as agreed in writing."
  ],
  [
    "Guarantees",
    "Any replacement, refund or guarantee period is governed solely by the applicable written agreement."
  ],
  [
    "International placements",
    "Work permits, visas, relocation and local employment terms must be checked separately. We do not guarantee approval by authorities."
  ],
  [
    "Confidentiality and privacy",
    "Parties treat candidate and business information confidentially and use it only for lawful, agreed purposes. See also our privacy notice."
  ],
  [
    "Website use",
    "Abuse, unauthorised access, harmful files and infringement of third-party rights are prohibited. We may block abuse."
  ],
  [
    "Intellectual property",
    "Protected website content may not be reused without permission, subject to statutory exceptions. Candidates retain rights in their own documents."
  ],
  [
    "Liability",
    "We perform services with reasonable care. We do not guarantee results or uninterrupted availability. Nothing excludes liability or rights that cannot lawfully be excluded. Specific business liability terms follow the agreement."
  ],
  [
    "Agreements, law and complaints",
    "A separate written agreement prevails in case of conflict, subject to mandatory law. Governing law and jurisdiction follow that agreement or applicable legal rules. Contact us first with complaints; this does not restrict statutory remedies."
  ]
];
export default function Page(){return <section className="section legal-page" style={{maxWidth:1000,margin:'0 auto'}}><div style={{borderBottom:'3px solid #E87532',paddingBottom:24,marginBottom:28}}><p style={{fontWeight:700,color:'#E87532'}}>DEHAAN RECRUITMENT</p><h1 style={{fontSize:'clamp(2rem,4vw,3rem)',lineHeight:1.15}}>Terms and conditions</h1><p>Last updated: 28 November 2026</p></div><nav aria-label="Contents" style={{background:'#f4f6f8',color:'#101D30',padding:'20px 24px',borderRadius:8}}><h2 style={{marginTop:0}}>Contents</h2><ol style={{paddingLeft:24,lineHeight:1.9}}>{articles.map(([heading],index)=><li key={index}><a style={{color:'#101D30',textDecoration:'underline'}} href={'#article-'+(index+1)}>{heading}</a></li>)}</ol></nav>{articles.map(([heading,body],index)=><article key={index} id={'article-'+(index+1)} style={{scrollMarginTop:110}}><h2>{index+1}. {heading}</h2><p>{body}</p></article>)}<p><a href="mailto:bastiaan@dehaanrecruitment.com">bastiaan@dehaanrecruitment.com</a></p></section>}
