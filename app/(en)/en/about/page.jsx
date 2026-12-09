export const metadata = {"title": "About us | DeHaan Recruitment", "description": "At DeHaan Recruitment, we believe good recruitment starts with a conversation, an understanding of people and insight into what employers need. We connect talent and employers through personal attention, clear communication and national and international opportunities.", "alternates": {"canonical": "/en/about", "languages": {"nl": "/about", "en": "/en/about"}}};
export default function Page() {
 return <div className="dh-about4">
  <section className="a4-hero">
   <div className="a4-copy"><div className="eyebrow">ABOUT US / INDEPENDENT RECRUITMENT</div>
   <h1>People first.<br/>Always.</h1>
   <p>At DeHaan Recruitment, we believe good recruitment starts with a conversation, an understanding of people and insight into what employers need. We connect talent and employers through personal attention, clear communication and national and international opportunities.</p>
   <a className="button" href="/en/contact">Get in touch ↗</a></div><img src="/images/employers.webp" alt=""/>
  </section>
  <div className="a4-values"><span>Personal attention</span><span>Clear communication</span><span>Local knowledge. International reach.</span></div>
  <section className="a4-team">
   <h2>Meet our team.</h2>
   <div className="a4-grid">
    <article className="a4-card"><figure><img src="/images/bastiaan-team.webp" alt="Bastiaan de Haan"/></figure><div><h3>Bastiaan de Haan</h3><div className="about-role">Founder &amp; Managing Director</div><p>Bastiaan focuses on recruitment, client relationships and the development of DeHaan Recruitment. His background in recruitment, entrepreneurship and hospitality and his experience across Europe shape his approach.</p></div></article>
    <article className="a4-card"><figure><img src="/images/yolanda-team.webp" alt=""/></figure><div><h3>Yolanda de Haan</h3><div className="about-role">Marketing &amp; Business Support Coordinator</div><p>Yolanda focuses on networking, marketing, online visibility and administrative support. She supports the daily operations and further development of DeHaan Recruitment.</p></div></article>
   </div>
  </section>
  <section className="a4-vision"><div><h2>Our vision.</h2><p>We look beyond a CV. What motivates someone, what working environment suits them and what does an employer actually need? We believe in personal contact, clear agreements and lasting matches.</p></div><a className="button" href="/en/contact">Get in touch</a></section>
 </div>;
}
