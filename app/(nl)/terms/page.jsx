export const metadata = {"title": "Algemene voorwaarden | DeHaan Recruitment"};
const articles = [
  [
    "Identiteit en toepasselijkheid",
    "DeHaanRecruitment LLC, 30 N Gould St, Ste N, Sheridan, WY 82801, Verenigde Staten, biedt onafhankelijke recruitmentdiensten. Deze voorwaarden gelden voor websitegebruik en dienstverlening voor zover overeengekomen."
  ],
  [
    "Dienstverlening",
    "Wij bemiddelen tussen kandidaten en opdrachtgevers. Wij zijn niet automatisch werkgever, uitzendbureau of partij bij een arbeidsovereenkomst."
  ],
  [
    "Kandidaten",
    "Solliciteren is gratis. Verstrek juiste en actuele informatie en uitsluitend documenten die je rechtmatig mag delen."
  ],
  [
    "Sollicitatieprocedure",
    "Een sollicitatie geeft geen recht op een gesprek, aanbod of plaatsing. Je kunt je sollicitatie intrekken via e-mail."
  ],
  [
    "Vacatures",
    "Vacaturegegevens kunnen wijzigen of vervallen. Definitieve arbeidsvoorwaarden worden overeengekomen met de werkgever."
  ],
  [
    "Opdrachtgevers",
    "Opdrachtgevers verstrekken juiste functiegegevens en zijn verantwoordelijk voor rechtmatige, niet-discriminerende selectie en arbeidsvoorwaarden."
  ],
  [
    "Opdracht en vergoeding",
    "Omvang, tarieven, valuta, belastingen, facturatie en betaaltermijnen worden vooraf schriftelijk overeengekomen. Deze website introduceert geen zelfstandig plaatsingstarief."
  ],
  [
    "Kandidaatintroductie",
    "Afspraken over eerdere bekendheid, introductie, kandidaatbescherming en eventuele vervolgplaatsing gelden uitsluitend zoals schriftelijk overeengekomen."
  ],
  [
    "Garanties",
    "Eventuele vervanging, restitutie of garantieperiode volgt uitsluitend uit de toepasselijke schriftelijke overeenkomst."
  ],
  [
    "Internationale plaatsing",
    "Werkvergunningen, visa, verhuizing en lokale arbeidsvoorwaarden moeten afzonderlijk worden gecontroleerd. Wij garanderen geen toestemming van autoriteiten."
  ],
  [
    "Vertrouwelijkheid en privacy",
    "Partijen behandelen kandidaat- en bedrijfsinformatie vertrouwelijk en gebruiken deze uitsluitend voor rechtmatige, afgesproken doeleinden. Zie ook onze privacyverklaring."
  ],
  [
    "Websitegebruik",
    "Misbruik, ongeautoriseerde toegang, schadelijke bestanden en inbreuk op rechten van derden zijn niet toegestaan. Wij kunnen misbruik blokkeren."
  ],
  [
    "Intellectuele eigendom",
    "Website-inhoud mag niet zonder toestemming worden hergebruikt voor zover daarop rechten rusten, behoudens wettelijke uitzonderingen. Kandidaten behouden hun rechten op eigen documenten."
  ],
  [
    "Aansprakelijkheid",
    "Wij verrichten onze diensten met redelijke zorg. Wij garanderen geen resultaat of ononderbroken beschikbaarheid. Niets sluit aansprakelijkheid of rechten uit die wettelijk niet mogen worden uitgesloten. Specifieke zakelijke aansprakelijkheidsafspraken volgen uit de overeenkomst."
  ],
  [
    "Overeenkomsten, recht en klachten",
    "Een afzonderlijke schriftelijke overeenkomst heeft voorrang bij tegenstrijdigheid, behoudens dwingend recht. Toepasselijk recht en bevoegde rechter volgen uit die overeenkomst of de toepasselijke wettelijke regels. Neem bij klachten eerst contact met ons op; dit beperkt geen wettelijke rechtsmiddelen."
  ]
];
export default function Page(){return <section className="section legal-page" style={{maxWidth:1000,margin:'0 auto'}}><div style={{borderBottom:'3px solid #E87532',paddingBottom:24,marginBottom:28}}><p style={{fontWeight:700,color:'#E87532'}}>DEHAAN RECRUITMENT</p><h1 style={{fontSize:'clamp(2rem,4vw,3rem)',lineHeight:1.15}}>Algemene voorwaarden</h1><p>Laatst bijgewerkt: 28 november 2026</p></div><nav aria-label="Inhoudsopgave" style={{background:'#f4f6f8',color:'#101D30',padding:'20px 24px',borderRadius:8}}><h2 style={{marginTop:0}}>Inhoudsopgave</h2><ol style={{paddingLeft:24,lineHeight:1.9}}>{articles.map(([heading],index)=><li key={index}><a style={{color:'#101D30',textDecoration:'underline'}} href={'#article-'+(index+1)}>{heading}</a></li>)}</ol></nav>{articles.map(([heading,body],index)=><article key={index} id={'article-'+(index+1)} style={{scrollMarginTop:110}}><h2>{index+1}. {heading}</h2><p>{body}</p></article>)}<p><a href="mailto:bastiaan@dehaanrecruitment.com">bastiaan@dehaanrecruitment.com</a></p></section>}
