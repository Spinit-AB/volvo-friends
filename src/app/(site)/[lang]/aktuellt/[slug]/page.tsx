import { stegaClean } from "next-sanity";
import { t } from "@/locales/translate";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcumbs/Breadcrumbs";
import Gallery from "@/components/gallery/Gallery";
import { PortableTextWrapper } from "@/components/PortableTextWrapper";
import { LocalePageRedirects } from "@/locales/LocalePageRedirects";
import { getPathsByLang } from "@/locales/pageSlugUtils";
import { urlFor } from "@/sanity/lib/image";
import { fetchPostBySlug } from "@/sanity/lib/queries";
import { TEvent, TPost } from "@/sanity/models/TPost";
import { TTranslate, useT } from "@/locales/utils/useT";
import { getLang, useLang } from "@/locales/utils/useLang";
import Image from "next/image";
import styles from "./page.module.css";
import contentStyles from "@/components/content/ContentPage.module.css";
import { formatDate } from "@/utils/functions";
import { useFormattedTime } from "@/locales/utils/useFormattedTime";
import { ExternalLink } from "@/components/link/ExternalLink";
import { TColor } from "@/utils/types";

const Post = async (props: {
  params: Promise<{ slug: string; lang?: string | string[] }>;
}) => {
  const params = await props.params;

  const lang = getLang(params.lang);
  const canonicalSlug = getPathsByLang(lang).current;
  const post = await fetchPostBySlug(params.slug, lang);

  return (
    <>
      <LocalePageRedirects
        lang={lang}
        canonicalSlug={canonicalSlug}
        segmentIndex={-2}
      />
      <PostArticle params={params} post={post} />
    </>
  );
};

export default Post;

export const PostArticle = ({
  params,
  post,
}: {
  params: { slug: string; lang?: string | string[] };
  post: TPost | null;
}) => {
  const t = useT(params);
  const lang = useLang(params);

  if (!post) {
    return (
      <section className="page-container">
        {/* TODO: Add a sad image or something here */}
        <p className="">{t("post.not_found")}</p>
      </section>
    );
  }

  const color = getBgColour(post.color);
  return (
    <>
      <div className={`footer-theme-${color}`} />
      <Breadcrumbs
        params={params}
        labelOverrides={[{ override: post.title, position: -1 }]}
        className={`page-container ${styles.breadcrumbs}`}
        olClassName="full-width"
      />
      <article className={`page-container text-base ${styles.root} ${color}`}>
        {post.heroImage && (
          <Image
            src={urlFor(post.heroImage).width(800).height(400).url()}
            alt={post.heroImage.alt}
            width={800}
            height={400}
            style={{ width: "100%", height: "auto", objectFit: "cover" }}
            priority
            className={`breakout ${styles.image}`}
          />
        )}
        <div className={styles.inner}>
          <h1 className="text-cardheader-novum-lg">{post.title}</h1>
          <p className="text-base-italic">
            {t("common.created_at")}: {formatDate(lang, post._createdAt)}
          </p>
          <p>{post.summary}</p>

          {post.event?.startTime && (
            <EventSection t={t} event={post.event} lang={lang} />
          )}
          {post.body && (
            <div className={contentStyles.prose}>
              <PortableTextWrapper lang={lang} value={post.body} />
            </div>
          )}

          {post.gallery && post.gallery.length > 0 && (
            <Gallery images={post.gallery} postTitle={post.title} lang={lang} />
          )}
        </div>
      </article>
    </>
  );
};

const EventSection = ({
  t,
  event,
  lang,
}: {
  t: TTranslate;
  event: TEvent;
  lang: string;
}) => {
  const formatTime = useFormattedTime(lang);
  return (
    <>
      {event.fullyBooked && (
        <p className="text-lg-bold">
          <strong> {t("post.event_fully_booked")}</strong>
        </p>
      )}
      <dl className={styles.eventDetails}>
        {!event.hideDateAndTime && (
          <>
            <div>
              <dt>{t("common.date")}</dt>
              <dd>{formatDate(lang, event.date ?? "")}</dd>
            </div>
            <div>
              <dt>{t("common.time")}</dt>
              <dd>{formatTime(event.startTime, event.endTime)}</dd>
            </div>
          </>
        )}
        <div>
          <dt>{t("common.place")}</dt>
          <dd>{event.place}</dd>
        </div>
        {event.signUpEmail && (
          <div>
            <dt>{t("post.sign_up_email")}</dt>
            <dd>
              {event.fullyBooked ? (
                t("post.event_fully_booked_short")
              ) : (
                <ExternalLink
                  type="email"
                  href={`@mailto:${event.signUpEmail}`}
                >
                  {event.signUpEmail}
                </ExternalLink>
              )}
            </dd>
          </div>
        )}

        {event.signUpDeadline && (
          <div>
            <dt>{t("post.sign_up_deadline")}</dt>
            <dd>
              {event.fullyBooked
                ? t("post.event_fully_booked_short")
                : formatDate(lang, event.signUpDeadline ?? "")}
            </dd>
          </div>
        )}
        {event.eventInfo?.map((row) => (
          <div key={row._key}>
            <dt>{row.key}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
};

function getBgColour(colorOverrider?: TColor) {
  if (colorOverrider) return colorOverrider;

  switch (Math.floor(Math.random() * 5)) {
    case 0:
      return "blue";
    case 1:
      return "teal";
    case 2:
      return "green";
    case 3:
      return "orange";
    case 4:
    default:
      return "red";
  }
}

export async function generateMetadata({ params }: {
  params: Promise<{ lang?: string | string[]; slug: string }>;
}): Promise<Metadata> {
  const route = await params;
  const lang = getLang(route.lang);
  const post = await fetchPostBySlug(route.slug, lang);
  return { title: stegaClean(post?.title) || t("post.page_title", lang) };
}
