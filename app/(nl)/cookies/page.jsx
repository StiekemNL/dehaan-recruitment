export const metadata = {"title": "Cookiebeleid | DeHaan Recruitment"};
const articles = [
  [
    "Wat zijn cookies?",
    "Cookies zijn kleine gegevensbestanden die een browser bewaart. Vergelijkbare technieken kunnen gegevens op een apparaat opslaan of uitlezen."
  ],
  [
    "Openbare website",
    "Voor het bekijken van vacatures en het indienen van een sollicitatie is geen account vereist. De huidige broncode bevat geen toegevoegde advertentie- of analysetrackers."
  ],
  [
    "Authenticatiecookies",
    "Het beheerdersportaal gebruikt Supabase-authenticatiecookies om de ingelogde sessie te onderhouden. Deze kunnen namen hebben zoals sb-[projectreferentie]-auth-token, eventueel verdeeld over meerdere cookies. Zij bevatten sessiegegevens en zijn noodzakelijk voor de aangevraagde login."
  ],
  [
    "Bewaarperiode",
    "Authenticatiecookies volgen de ingestelde sessie- en cookieconfiguratie. Uitloggen beëindigt de sessie; de exacte cookievervaltermijnen hangen af van de configuratie."
  ],
  [
    "Technische beveiliging",
    "De sollicitatie-API gebruikt aanvraaglimieten op basis van e-mail en, indien beschikbaar, IP-adres. Dit is server-side verwerking en geen afzonderlijke trackingcookie. Zie de privacyverklaring."
  ],
  [
    "Toestemming",
    "Voor strikt noodzakelijke cookies is doorgaans geen voorafgaande toestemming vereist. Indien wij later niet-noodzakelijke cookies inzetten, vragen wij vooraf toestemming waar wettelijk vereist en bieden wij een mogelijkheid om deze in te trekken."
  ],
  [
    "Browserinstellingen",
    "Je kunt cookies bekijken, verwijderen of blokkeren via je browser. Blokkeren van noodzakelijke cookies kan het beheerdersportaal onbruikbaar maken."
  ],
  [
    "Contact en wijzigingen",
    "DeHaanRecruitment LLC, 30 N Gould St, Ste N, Sheridan, WY 82801, Verenigde Staten. Wij actualiseren dit beleid wanneer de gebruikte technieken veranderen."
  ]
];
export default function Page(){return <section className="section legal-page" style={{maxWidth:1000,margin:'0 auto'}}><div style={{borderBottom:'3px solid #E87532',paddingBottom:24,marginBottom:28}}><p style={{fontWeight:700,color:'#E87532'}}>DEHAAN RECRUITMENT</p><h1 style={{fontSize:'clamp(2rem,4vw,3rem)',lineHeight:1.15}}>Cookiebeleid</h1><p>Laatst bijgewerkt: 28 november 2026</p></div><nav aria-label="Inhoudsopgave" style={{background:'#f4f6f8',color:'#101D30',padding:'20px 24px',borderRadius:8}}><h2 style={{marginTop:0}}>Inhoudsopgave</h2><ol style={{paddingLeft:24,lineHeight:1.9}}>{articles.map(([heading],index)=><li key={index}><a style={{color:'#101D30',textDecoration:'underline'}} href={'#article-'+(index+1)}>{heading}</a></li>)}</ol></nav>{articles.map(([heading,body],index)=><article key={index} id={'article-'+(index+1)} style={{scrollMarginTop:110}}><h2>{index+1}. {heading}</h2><p>{body}</p></article>)}<p><a href="mailto:bastiaan@dehaanrecruitment.com">bastiaan@dehaanrecruitment.com</a></p></section>}
