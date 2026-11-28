export const metadata = {"title": "Cookie policy | DeHaan Recruitment"};
const articles = [
  [
    "What are cookies?",
    "Cookies are small data files stored by a browser. Similar technologies may store or access information on a device."
  ],
  [
    "Public website",
    "No account is required to browse vacancies or apply. The current source code contains no added advertising or analytics trackers."
  ],
  [
    "Authentication cookies",
    "The administration portal uses Supabase authentication cookies to maintain the signed-in session. Names may include sb-[project-reference]-auth-token, potentially split into multiple cookies. They contain session information and are necessary for the requested login."
  ],
  [
    "Duration",
    "Authentication cookies follow the configured session and cookie settings. Signing out ends the session; exact cookie expiry periods depend on configuration."
  ],
  [
    "Technical security",
    "The application API uses submission limits based on email and, where available, IP address. This is server-side processing, not a separate tracking cookie. See the privacy notice."
  ],
  [
    "Consent",
    "Strictly necessary cookies generally do not require prior consent. If we later introduce non-essential cookies, we will obtain prior consent where legally required and provide a way to withdraw it."
  ],
  [
    "Browser settings",
    "You can inspect, delete or block cookies in your browser. Blocking essential cookies may prevent the administration portal from working."
  ],
  [
    "Contact and changes",
    "DeHaanRecruitment LLC, 30 N Gould St, Ste N, Sheridan, WY 82801, United States. We update this policy when the technologies used change."
  ]
];
export default function Page(){return <section className="section legal-page" style={{maxWidth:1000,margin:'0 auto'}}><div style={{borderBottom:'3px solid #E87532',paddingBottom:24,marginBottom:28}}><p style={{fontWeight:700,color:'#E87532'}}>DEHAAN RECRUITMENT</p><h1 style={{fontSize:'clamp(2rem,4vw,3rem)',lineHeight:1.15}}>Cookie policy</h1><p>Last updated: 28 November 2026</p></div><nav aria-label="Contents" style={{background:'#f4f6f8',color:'#101D30',padding:'20px 24px',borderRadius:8}}><h2 style={{marginTop:0}}>Contents</h2><ol style={{paddingLeft:24,lineHeight:1.9}}>{articles.map(([heading],index)=><li key={index}><a style={{color:'#101D30',textDecoration:'underline'}} href={'#article-'+(index+1)}>{heading}</a></li>)}</ol></nav>{articles.map(([heading,body],index)=><article key={index} id={'article-'+(index+1)} style={{scrollMarginTop:110}}><h2>{index+1}. {heading}</h2><p>{body}</p></article>)}<p><a href="mailto:bastiaan@dehaanrecruitment.com">bastiaan@dehaanrecruitment.com</a></p></section>}
