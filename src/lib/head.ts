/**
 * Per-route document head.
 *
 * WHY THIS IS IMPERATIVE AND NOT A COMPONENT
 * ------------------------------------------
 * The obvious shape is a <Head> component. It is the wrong one here: the tags
 * live outside the React root, so a component would need a portal into <head>
 * plus its own teardown ordering, and two routes unmounting/mounting in the
 * same commit would race over the same <meta>. A function called from an effect
 * has none of that — last writer wins, which is exactly the semantics of a
 * document title.
 *
 * WHY NOT react-helmet
 * --------------------
 * Runtime dependencies are capped at react, react-dom and wouter. This is ~40
 * lines and the whole feature.
 *
 * 🔴 WHAT THIS CANNOT DO — read before trusting it for link previews.
 * This app is client-rendered. Telegram, WhatsApp and most link-preview
 * crawlers fetch the HTML and never execute JavaScript, so anything written
 * here is invisible to them. They see the static tags in index.html.
 * Making a provider's link preview show that provider requires serving a
 * pre-rendered <head> to crawler user-agents at the edge, from
 * `GET /api/public/providers/{username}` — an infra change, tracked as W2-5.
 * What this file DOES fix: the browser tab, the bookmark name, the history
 * entry, and the share-sheet title on Android/iOS, all of which read the live
 * DOM. That is worth having on its own; it is just not the preview fix.
 */

export interface HeadOptions {
  /** Full document title. Pass the composed string, not a fragment. */
  title: string;
  description?: string;
  /** Absolute URL of the preview image. */
  image?: string;
  /** Canonical URL. Defaults to the current location. */
  url?: string;
  /** Structured data, serialised into a single ld+json script. */
  jsonLd?: unknown;
}

const MANAGED = 'data-vg-head';

/**
 * Upserts a <meta>, so a navigation replaces the previous route's value rather
 * than appending beside it. Two `og:title` tags is worse than none — which one
 * a crawler reads is arbitrary.
 *
 * `key` is never escaped because it is never dynamic: every caller in this file
 * passes a string literal. (It was escaped once, which also happened to be the
 * one thing jsdom does not implement.)
 */
function meta(attr: 'name' | 'property', key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  // Marked so a tag this module owns is distinguishable from one index.html
  // shipped — useful when debugging which layer set a value.
  el.setAttribute(MANAGED, '');
  el.setAttribute('content', content);
}

function link(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.setAttribute(MANAGED, '');
  el.href = href;
}

export function setHead({
  title,
  description,
  image,
  url,
  jsonLd,
}: HeadOptions): void {
  const href = url ?? window.location.href;

  document.title = title;
  meta('property', 'og:title', title);
  meta('name', 'twitter:title', title);
  meta('property', 'og:url', href);
  link('canonical', href);

  if (description) {
    meta('name', 'description', description);
    meta('property', 'og:description', description);
    meta('name', 'twitter:description', description);
  }

  if (image) {
    meta('property', 'og:image', image);
    meta('name', 'twitter:image', image);
    // Without this a link preview renders as a small square thumbnail rather
    // than a wide card, which for a portfolio-led product loses the photo that
    // is doing the persuading.
    meta('name', 'twitter:card', 'summary_large_image');
  } else {
    meta('name', 'twitter:card', 'summary');
  }

  const existing = document.getElementById('vg-jsonld');
  existing?.remove();
  if (jsonLd) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'vg-jsonld';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
  }
}
