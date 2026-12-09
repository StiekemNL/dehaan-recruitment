export const metadata = {"title": "Over ons | DeHaan Recruitment", "description": "Bij DeHaan Recruitment geloven wij dat goede recruitment begint met een gesprek, begrip voor mensen en inzicht in wat werkgevers nodig hebben. Wij verbinden talent en werkgevers met persoonlijke aandacht, heldere communicatie en nationale en internationale mogelijkheden.", "alternates": {"canonical": "/about", "languages": {"nl": "/about", "en": "/en/about"}}};
export default function Page() {
 return <>
  <section className="section about-intro">
   <div className="about-intro-copy"><div className="eyebrow">OVER ONS / ONAFHANKELIJK RECRUITMENTBUREAU</div>
   <h1>Mensen staan voorop.<br/>Altijd.</h1>
   <p>Bij DeHaan Recruitment geloven wij dat goede recruitment begint met een gesprek, begrip voor mensen en inzicht in wat werkgevers nodig hebben. Wij verbinden talent en werkgevers met persoonlijke aandacht, heldere communicatie en nationale en internationale mogelijkheden.</p>
   <a className="button" href="/contact">Neem contact op ↗</a></div><img className="about-hero-photo" src="/images/employers.webp" alt=""/>
  </section>
  <section className="section pale">
   <h2>Persoonlijk van nature. Professioneel in aanpak.</h2>
   <div className="cards">{["Persoonlijke aandacht", "Heldere communicatie", "Lokale kennis. Internationaal bereik."].map(t => <article className="job" key={t}><h3>{t}</h3></article>)}</div>
  </section>
  <section className="section">
   <h2>De mensen achter DeHaan Recruitment.</h2>
   <div className="about-team">
    <article><img src="/images/bastiaan-team.webp" alt="Bastiaan de Haan"/><h3>Bastiaan de Haan</h3><div className="about-role">Founder &amp; Managing Director</div><p>Bastiaan richt zich op recruitment, klantrelaties en de ontwikkeling van DeHaan Recruitment. Zijn achtergrond in recruitment, ondernemerschap en horeca en zijn ervaring in verschillende Europese landen vormen de basis van zijn aanpak.</p></article>
    <article><img src="/images/yolanda-team.webp" alt=""/><h3>Yolanda de Haan</h3><div className="about-role">Marketing &amp; Business Support Coordinator</div><p>Yolanda houdt zich bezig met netwerken, marketing, online zichtbaarheid en administratieve ondersteuning. Zij ondersteunt de dagelijkse bedrijfsvoering en verdere ontwikkeling van DeHaan Recruitment.</p></article>
   </div><p className="about-photo-note">Om privacyredenen gebruiken wij voor Yolanda een digitaal gegenereerd portret.</p>
  </section>
  <section className="section v8-prose"><h2>Onze visie op recruitment.</h2><p>Wij kijken verder dan een cv. Wat motiveert iemand, welke werkomgeving past bij die persoon en wat heeft een werkgever werkelijk nodig? Wij geloven in persoonlijk contact, duidelijke afspraken en duurzame matches.</p><a className="button" href="/contact">Laten we kennismaken</a></section>
 </>;
}
