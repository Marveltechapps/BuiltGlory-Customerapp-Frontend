import { PRIVACY_POLICY_BODY, TERMS_OF_USE_BODY } from './legalCopy';

const FULL_LEGAL_MIN = 800;

export type BundledLegal = {
  slug: 'terms-of-service' | 'privacy-policy';
  title: string;
  body: string;
};

export function bundledLegal(slug: string): BundledLegal | null {
  if (slug === 'privacy-policy') {
    return { slug: 'privacy-policy', title: 'Privacy Policy', body: PRIVACY_POLICY_BODY };
  }
  if (slug === 'terms-of-service') {
    return { slug: 'terms-of-service', title: 'Terms of Use', body: TERMS_OF_USE_BODY };
  }
  return null;
}

/** A published CMS document replaces the bundled copy only when it is a full text, not the short placeholder. */
export function resolveLegal(
  slug: string,
  cms?: { title?: string; body?: string },
): BundledLegal | null {
  const local = bundledLegal(slug);
  const body = (cms?.body || '').trim();
  if (!local) return body ? { slug: 'terms-of-service', title: cms?.title || slug, body } : null;
  if (body.length >= FULL_LEGAL_MIN) {
    return { ...local, title: cms?.title?.trim() || local.title, body };
  }
  return local;
}
