import Shell from '../shell';
import { admin } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'SEO & Indexering | DeHaan Recruitment',
  robots: {
    index: false,
    follow: false
  }
};

export default async function SeoLayout({ children }) {
  await admin();

  return (
    <Shell>
      {children}
    </Shell>
  );
}
