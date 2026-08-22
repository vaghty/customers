// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach } from 'vitest';
import { Layout } from '@/components/layout/Layout';
import { SessionProvider } from '@/auth/session';
import { strings } from '@/lib/strings';

afterEach(cleanup);

function renderLayout() {
  return render(
    <SessionProvider>
      <Layout>
        <p>محتوا</p>
      </Layout>
    </SessionProvider>,
  );
}

/**
 * The skip link is the one piece of chrome whose whole value is its POSITION
 * in the tree, so it is worth a render test rather than a unit test: an
 * assertion that the component exists would pass even if it were rendered
 * after the header, which is the only way it can be wrong.
 */
describe('Layout — skip link', () => {
  it('is the first focusable element in the document', () => {
    const { container } = renderLayout();

    const focusable = container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );

    expect(focusable.length).toBeGreaterThan(0);
    expect(focusable[0]?.textContent).toBe(strings.nav.skipToContent);
  });

  it('points at a target that exists in the tree', () => {
    const { container } = renderLayout();

    const link = screen.getByText(strings.nav.skipToContent);
    const href = link.getAttribute('href');
    expect(href).toBe('#main');

    expect(container.querySelector('#main')).not.toBeNull();
  });

  it('gives the target tabindex=-1, so focus actually moves', () => {
    // Without this the browser scrolls to the target and leaves focus on
    // <body>, so the next Tab returns to the top of the header — the exact
    // trip the link exists to skip. The attribute is the whole feature.
    const { container } = renderLayout();
    expect(container.querySelector('#main')?.getAttribute('tabindex')).toBe(
      '-1',
    );
  });

  it('renders the page content inside the skip target', () => {
    const { container } = renderLayout();
    const main = container.querySelector('#main');
    expect(main?.textContent).toContain('محتوا');
  });
});
