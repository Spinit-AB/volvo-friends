"server-only";

import {
  ClientConfig,
  createClient,
  groq,
  type QueryOptions,
  type QueryParams,
} from "next-sanity";
import { draftMode } from "next/headers";
import { getLocalizedDocumentId, i18n } from "../../../languages";
import { apiVersion, dataset, projectId } from "../env";
import {
  TAboutPage,
  TBecomeMemberPage,
} from "../models/TAboutBecomeMemberPage";
import { TFooter } from "../models/TFooter";
import { TContactPage } from "../models/TContactFormConfig";
import { TPost, TPostPreview, TUpcomingEvent } from "../models/TPost";

const token = process.env.SANITY_API_READ_TOKEN;

const clientConfig: ClientConfig = {
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
  stega: {
    enabled: process.env.NEXT_PUBLIC_VERCEL_ENV === "preview",
    studioUrl: "/studio",
  },
};

export const client = createClient(clientConfig);

export async function sanityFetch<QueryResponse>({
  query,
  params = {},
  revalidate = 60,
  tags = [],
}: {
  query: string;
  params?: QueryParams;
  revalidate?: number | false;
  tags?: string[];
}) {
  const isDraftMode = (await draftMode()).isEnabled;

  if (isDraftMode && !token) {
    throw new Error("Missing environment variable SANITY_API_READ_TOKEN");
  }

  let dynamicRevalidate = revalidate;
  if (isDraftMode) {
    // Do not cache in Draft Mode
    dynamicRevalidate = 0;
  } else if (tags.length) {
    // Cache indefinitely if tags supplied, purge with revalidateTag()
    dynamicRevalidate = false;
  }

  return client.fetch<QueryResponse>(query, params, {
    ...(isDraftMode &&
      ({
        token: token,
        perspective: "drafts",
        useCdn: false,
        stega: true,
      } satisfies QueryOptions)),
    next: {
      revalidate: dynamicRevalidate,
      tags,
    },
  });
}

// GROQ query for upcoming events
export const upcomingEventsQuery = groq`
  *[
    _type == "post"
    && isEvent == true
    && defined(date)
    && date >= $now
    && language == $language
  ]
    | order((defined(prioritisedUntil) && prioritisedUntil >= $now) desc, date asc, startTime asc) {
      _id,
      title,
      slug,
      heroImage,
      prioritisedUntil,
      color,
      date,
      startTime,
      endTime,
      place,
      signUpEmail,
      signUpDeadline,
      eventInfo,
      fullyBooked,
      hideDateAndTime
    }
`;

export async function fetchUpcomingEvents({
  language = "sv",
  now,
}: {
  language?: string;
  now: string;
}) {
  return await sanityFetch<TUpcomingEvent[]>({
    query: upcomingEventsQuery,
    params: {
      language,
      now,
    },
  });
}

// GROQ query to fetch all posts (fields match schema)
// Helper to build posts query with or without event filtering
function buildPostsQuery(filterOutEvents: boolean) {
  const eventFilter = filterOutEvents
    ? "&& (!defined(isEvent) || isEvent != true)"
    : "";
  return groq`
    {
      "posts": *[
        _type == "post"
        && language == $language
        ${eventFilter}
      ]
        | order((defined(prioritisedUntil) && prioritisedUntil >= $now) desc, coalesce(publishedAtOverride, _createdAt) desc)
        [$offset...($offset + $limit)] {
          _id,
          "_createdAt": coalesce(publishedAtOverride, _createdAt),
          _updatedAt,
          title,
          slug,
          heroImage,
          summary,
          language,
          "event":  {
            "date": date,
            "startTime": startTime,
            "endTime": endTime,
            "place": place,
            "signUpEmail": signUpEmail,
            "signUpDeadline": signUpDeadline,
            "eventInfo": eventInfo,
            "fullyBooked": fullyBooked,
            "hideDateAndTime": hideDateAndTime
          },
          prioritisedUntil,
          color
        },
      "total": count(*[
        _type == "post"
        && language == $language
        ${eventFilter}
      ])
    }
  `;
}

export async function fetchPosts({
  language = "sv",
  limit = 20,
  offset = 0,
  filterOutEvents = false,
}: {
  language?: string;
  limit?: number;
  offset?: number;
  filterOutEvents?: boolean;
} = {}) {
  const query = buildPostsQuery(!!filterOutEvents);
  const today = new Date().toISOString().split("T")[0]; // Get YYYY-MM-DD format
  return await sanityFetch<{
    posts: TPostPreview[];
    total: number;
  }>({
    query,
    params: {
      language,
      limit,
      offset,
      now: today,
    },
  });
}

// Fetch a single post by slug
export const postBySlugQuery = groq`*[_type == "post" && slug.current == $slug && coalesce(language, "sv") == $language][0] {
  _id,
  "_createdAt": coalesce(publishedAtOverride, _createdAt),
  _updatedAt,
  title,
  slug,
  heroImage,
  summary,
  body,
  gallery,
  language,
  "event": {
    "date": date,
    "startTime": startTime,
    "endTime": endTime,
    "place": place,
    "signUpEmail": signUpEmail,
    "signUpDeadline": signUpDeadline,
    "eventInfo": eventInfo,
    "fullyBooked": fullyBooked,
    "hideDateAndTime": hideDateAndTime
  },
  prioritisedUntil,
  color
}`;

export async function fetchPostBySlug(slug: string, language: string) {
  return await sanityFetch<TPost | null>({
    query: postBySlugQuery,
    params: { slug, language },
  });
}

const footerQuery = groq`*[_type == "footer" && _id in [$id, $fallbackId]]
  | order((_id == $id) desc)[0]{
  documents[]{
    _key,
    asset->{_id, url},
    title,
    _type
  },
  address,
  links[]{
    _key,
    title,
    url,
    _type
  }
}`;

export async function fetchFooter(language = "sv") {
  return await sanityFetch<TFooter | null>({
    query: footerQuery,
    params: {
      id: getLocalizedDocumentId("footer", language),
      fallbackId: getLocalizedDocumentId("footer", "sv"),
    },
    revalidate: 60,
  });
}

// --- About Page (Om oss) ---
export const aboutPageQuery = groq`*[_type == "aboutPage" && _id == $id][0]`;

export async function fetchAboutPage({
  language = "sv",
} = {}): Promise<TAboutPage | null> {
  const implementedLanguages = i18n.languages.map((l) => l.id);
  if (!implementedLanguages.includes(language)) return null;

  const id = getLocalizedDocumentId("aboutPage", language);
  return await sanityFetch<TAboutPage | null>({
    query: aboutPageQuery,
    params: { id },
  });
}

// --- Become Member Page (Bli medlem) ---
export const becomeMemberPageQuery = groq`*[_type == "becomeMemberPage" && _id == $id][0]`;

export async function fetchBecomeMemberPage({
  language = "sv",
} = {}): Promise<TBecomeMemberPage | null> {
  const implementedLanguages = i18n.languages.map((l) => l.id);

  if (!implementedLanguages.includes(language)) return null;
  const id = getLocalizedDocumentId("becomeMemberPage", language);

  return await sanityFetch<TBecomeMemberPage | null>({
    query: becomeMemberPageQuery,
    params: { id },
  });
}

// Keep the existing singleton IDs so existing contact documents remain editable.
export const contactPageQuery = groq`*[_type == "contactForm" && _id == $id][0]{title, preamble, sections}`;

export async function fetchContactPage(
  language: string,
): Promise<TContactPage | null> {
  const id = getLocalizedDocumentId("contactForm", language);
  return sanityFetch<TContactPage | null>({
    query: contactPageQuery,
    params: { id },
  });
}
