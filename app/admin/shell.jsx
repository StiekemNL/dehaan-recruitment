import { sections } from './sections';
import { logout } from './actions';

export default function Shell({ children }) {
  return (
    <div className="admin-shell">
      <aside>
        <a className="logo" href="/admin">
          DEHAAN<span>.</span>
          <small>RECRUITMENT</small>
        </a>

        <strong>RECRUITMENTPORTAAL</strong>

        <a href="/" target="_blank" rel="noreferrer">
          Website bekijken ↗
        </a>

        <a href="/admin">Dashboard</a>

        {Object.entries(sections).map(([k, v]) => (
          <a key={k} href={'/admin/' + k}>
            {v.title}
          </a>
        ))}

        <a href="/admin/talentpool">Talentpool</a>

        <a href="/admin/matching">Vacaturematching</a>

        <a href="/admin/retention">AVG-bewaarcontrole</a>

        <a href="/admin/seo">SEO &amp; Indexering</a>

        <a href="/admin/settings">Instellingen</a>

        <form action={logout}>
          <button className="button">Uitloggen</button>
        </form>
      </aside>

      <div className="admin-content">
        {children}
      </div>
    </div>
  );
}
