import { apiRequest } from '../api';
import type { ApiMeta, QueryParams } from '../api/types';
import { localContentBySlug, queryLocalContent, USE_LOCAL_SAMPLE } from '../config/localPreview';
import type { ContentItem } from '../types/content';

export type ContentSection =
  | 'home'
  | 'onboarding'
  | 'faq'
  | 'legal'
  | 'about'
  | 'news'
  | 'general'
  | 'banner'
  | string;

export type ContentItemApi = {
  _id: string;
  slug: string;
  section: ContentSection;
  title: string;
  excerpt?: string;
  body?: string;
  category?: string;
  order?: number;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
};

export async function listContent(
  query: QueryParams & { section?: ContentSection } = {},
  signal?: AbortSignal,
): Promise<{ items: ContentItemApi[]; meta?: ApiMeta }> {
  if (USE_LOCAL_SAMPLE) {
    const page = queryLocalContent(query, signal);
    return { items: page.items as ContentItemApi[], meta: page.meta };
  }
  const { data, meta } = await apiRequest<ContentItemApi[]>('/content', {
    query,
    signal,
  });
  return { items: data || [], meta };
}

const SECTIONS: ContentItem['section'][] = [
  'home', 'onboarding', 'faq', 'legal', 'about', 'news', 'general', 'banner',
];

export function toContentItem(item: ContentItemApi): ContentItem {
  const tags = Array.isArray(item.tags)
    ? item.tags.filter((tag): tag is string => typeof tag === 'string')
    : undefined;
  const cta =
    item.cta && typeof item.cta === 'object'
      ? (item.cta as ContentItem['cta'])
      : undefined;
  return {
    _id: item._id,
    slug: item.slug,
    section: SECTIONS.includes(item.section as ContentItem['section'])
      ? (item.section as ContentItem['section'])
      : 'general',
    title: item.title,
    excerpt: item.excerpt,
    body: item.body ?? '',
    category: item.category,
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
    cta,
    tags,
    order: item.order,
    metadata: item.metadata,
    publishedAt: typeof item.publishedAt === 'string' ? item.publishedAt : undefined,
  };
}

export const getContent = getContentBySlug;

export async function getContentBySlug(
  slug: string,
  signal?: AbortSignal,
): Promise<ContentItemApi> {
  if (USE_LOCAL_SAMPLE) return localContentBySlug(slug, signal) as ContentItemApi;
  const { data } = await apiRequest<ContentItemApi>(`/content/${slug}`, {
    signal,
  });
  return data;
}
