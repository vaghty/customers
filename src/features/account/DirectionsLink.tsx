import { useState } from 'react';
import { MapPinIcon } from '@/components/icons';
import { accountCopy } from '@/features/account/copy';
import { Button } from '@/ui';

/**
 * Turns a written address into something a phone can act on.
 *
 * A plain `geo:` URI would be the correct answer on Android and does nothing
 * useful on desktop, so this uses a maps search URL, which every platform
 * resolves — and on a phone both Android and iOS hand it to the installed maps
 * app rather than the browser.
 *
 * The copy button is not a fallback for a broken link; it is for the common
 * case where the client is messaging the address to whoever is driving.
 */
export function DirectionsLink({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  const href = `https://maps.google.com/?q=${encodeURIComponent(address)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (insecure context / denied permission). The address
      // is rendered as text directly above, so there is nothing to recover.
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="vg-btn vg-btn--secondary"
      >
        <span className="vg-btn__icon">
          <MapPinIcon className="h-4 w-4" />
        </span>
        {accountCopy.detailDirections}
      </a>
      <Button variant="ghost" onClick={() => void copy()}>
        {copied ? accountCopy.detailAddressCopied : accountCopy.detailCopyAddress}
      </Button>
    </div>
  );
}
