import { StoriesHeader, StoriesContent } from "@/components/stories/StoriesLayout";
import styles from "@/components/stories/StoryList.module.css";
import contentStyles from "@/components/content/ContentPage.module.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryImage } from "@/components/stories/StoryImage";
import { LocalePageRedirects } from "@/locales/LocalePageRedirects";
import { getPathsByLang } from "@/locales/pageSlugUtils";
import { isSupportedLocale, t } from "@/locales/translate";
import { getLang } from "@/locales/utils/useLang";
import { fetchStoriesOverview } from "@/sanity/lib/stories";
import { stegaClean } from "next-sanity";
import { PortableTextWrapper } from "@/components/PortableTextWrapper";

export default async function StoriesOverview({ params }: {
  params: Promise<{ lang?: string | string[] }>;
}) {
  const lang = getLang((await params).lang);
  if (!isSupportedLocale(lang)) notFound();

  const { page, categories, preview } = await fetchStoriesOverview(lang);
  const slug = getPathsByLang(lang).stories;

  return (
    <>
      <LocalePageRedirects lang={lang} canonicalSlug={slug} segmentIndex={1} />
      <StoriesHeader title={t("stories.page_title", lang)} lang={lang} />
      <StoriesContent surface="plain">
          {page?.introduction ? (
            <div className={`${styles.introduction} ${contentStyles.prose}`} role="region" aria-label={t("stories.introduction", lang)}>
              {typeof page.introduction === "string"
                ? <p>{page.introduction}</p>
                : <PortableTextWrapper value={page.introduction} lang={lang} />}
            </div>
          ) : null}
          {categories.length ? (
            <ul className={`${styles.list} ${styles.categories}`} aria-label={t("stories.choose_category", lang)}>
              {categories.map((category) => (
                <li key={category._id}>
                  <Link className={styles.card}
                    href={`/${lang}/${slug}/${encodeURIComponent(stegaClean(category.slug))}`}
                    aria-labelledby={`category-${category._id}`}>
                    <StoryImage image={category.image} />
                    <div className={styles.text}>
                      <h2 id={`category-${category._id}`}>{category.title}</h2>
                      {preview && !category.isActive ? <p>{t("stories.hidden_category", lang)}</p> : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p>{t("stories.no_categories", lang)}</p>}
      </StoriesContent>
    </>
  );
}

export async function generateMetadata({ params }: {
  params: Promise<{ lang?: string | string[];  }>;
}): Promise<Metadata> {
  const lang = getLang((await params).lang);
  return { title: t("stories.page_title", lang) };
}
