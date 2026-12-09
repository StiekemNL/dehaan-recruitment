export const metadata = {"title": "About us | DeHaan Recruitment", "description": "At DeHaan Recruitment, we believe good recruitment starts with a conversation, an understanding of people and insight into what employers need. We connect talent and employers through personal attention, clear communication and national and international opportunities.", "alternates": {"canonical": "/en/about", "languages": {"nl": "/about", "en": "/en/about"}}};
export default function Page() {
 return <>
  <section className="section about-intro">
   <div className="about-intro-copy"><div className="eyebrow">ABOUT US / INDEPENDENT RECRUITMENT</div>
   <h1>People first.<br/>Always.</h1>
   <p>At DeHaan Recruitment, we believe good recruitment starts with a conversation, an understanding of people and insight into what employers need. We connect talent and employers through personal attention, clear communication and national and international opportunities.</p>
   <a className="button" href="/en/contact">Get in touch ↗</a></div><img className="about-hero-photo" src="/images/employers.webp" alt=""/>
  </section>
  <section className="section pale">
   <h2>Personal by nature. Professional in approach.</h2>
   <div className="cards">{["Personal attention", "Clear communication", "Local knowledge. International reach."].map(t => <article className="job" key={t}><h3>{t}</h3></article>)}</div>
  </section>
  <section className="section">
   <h2>Meet our team.</h2>
   <div className="about-team">
    <article><img src="/images/bastiaan-team.webp" alt="Bastiaan de Haan"/><h3>Bastiaan de Haan</h3><div className="about-role">Founder &amp; Managing Director</div><p>Bastiaan focuses on recruitment, client relationships and the development of DeHaan Recruitment. His background in recruitment, entrepreneurship and hospitality and his experience across Europe shape his approach.</p></article>
    <article><img src="/images/yolanda-team.webp" alt=""/><h3>Yolanda de Haan</h3><div className="about-role">Marketing &amp; Business Support Coordinator</div><p>Yolanda focuses on networking, marketing, online visibility and administrative support. She supports the daily operations and further development of DeHaan Recruitment.</p></article>
   </div><p className="about-photo-note">For privacy, Yolanda is represented by a digitally created portrait.</p>
  </section>
  <section className="section v8-prose"><h2>Our vision.</h2><p>We look beyond a CV. What motivates someone, what working environment suits them and what does an employer actually need? We believe in personal contact, clear agreements and lasting matches.</p><a className="button" href="/en/contact">Get in touch</a></section>
 </>;
}
