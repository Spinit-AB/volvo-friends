import type { NextConfig } from "next";
import { getPathsByLang } from "./locales/pageSlugUtils";

const nextConfig: NextConfig = {
  redirects() {
    // Redirect English URLs until the English site is ready to launch.
    const english = getPathsByLang("en");
    const swedish = getPathsByLang("sv");
    const sections = Object.keys(english) as (keyof typeof english)[];

    return [
      ...[english.stories, swedish.stories].map((slug) => ({
        source: `/en/${slug}/:search(search|sok)`,
        destination: `/sv/${swedish.stories}/sok`,
        permanent: false,
      })),
      ...sections.flatMap((section) =>
        [english[section], swedish[section]].map((slug) => ({
          source: `/en/${slug}/:path*`,
          destination: `/sv/${swedish[section]}`,
          permanent: false,
        })),
      ),
      {
        source: "/en/:path*",
        destination: "/sv",
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
};

export default nextConfig;
