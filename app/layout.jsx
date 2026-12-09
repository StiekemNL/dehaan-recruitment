
import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://www.dehaanrecruitment.com"),

  title: "DeHaan Recruitment | Jouw volgende carrièrestap",

  description:
    "DeHaan Recruitment verbindt talent met werkgevers. Ontdek actuele vacatures binnen diverse sectoren, nationaal en internationaal.",

  applicationName: "DeHaan Recruitment",

  openGraph: {
    title: "DeHaan Recruitment | Jouw volgende carrièrestap",
    description:
      "Op zoek naar een nieuwe uitdaging of de juiste kandidaat? DeHaan Recruitment brengt talent en werkgevers samen.",
    siteName: "DeHaan Recruitment",
    locale: "nl_NL",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        alt: "DeHaan Recruitment - Jouw volgende carrièrestap begint hier.",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "DeHaan Recruitment | Jouw volgende carrièrestap",
    description:
      "Ontdek actuele vacatures en vind de baan die bij jouw ambities past.",
    images: ["/og-image.png"],
  },

  robots: {
    index: process.env.PUBLIC_INDEXING === "true",
    follow: process.env.PUBLIC_INDEXING === "true",
  },
};

export default function Layout({ children }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
