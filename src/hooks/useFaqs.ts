import { useResource } from '../lib/useResource';
import { listContent, toContentItem } from '../services/content.service';

/** Published FAQ articles from GET /content?section=faq. */
export function useFaqs() {
  return useResource(async signal => {
    const { items } = await listContent({ section: 'faq', limit: 50 }, signal);
    return items.map(toContentItem);
  }, []);
}
