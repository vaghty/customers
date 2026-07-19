import { Sheet } from '@/components/Sheet';
import { Button } from '@/components/Button';
import { strings } from '@/lib/strings';
import { type Platform } from '@/pwa/platform';

/**
 * The per-OS "add to home screen" guide.
 *
 * Every platform gets real, followable steps rather than a generic nudge,
 * because the actual gestures share nothing: iOS hides A2HS behind the share
 * sheet, Chrome behind the overflow menu, and two whole categories of browser
 * cannot do it at all until the user moves to Safari or Chrome first.
 *
 * Rendered inside the existing `Sheet`, which already owns the focus trap,
 * scroll lock, Escape handling and safe-area padding.
 */

interface InstallGuideProps {
  open: boolean;
  onClose: () => void;
  platform: Platform;
  standalone: boolean;
  /** Present only where the browser offered a native prompt (Chromium). */
  onNativeInstall?: (() => void) | undefined;
}

/** iOS share glyph — the actual button users are told to look for. */
function ShareGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="inline-block size-[1.05em] align-[-0.15em]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 15V3m0 0L8.5 6.5M12 3l3.5 3.5" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

/** Chrome / in-app overflow glyph. */
function MenuGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="inline-block size-[1.05em] align-[-0.15em]"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="5" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="12" cy="19" r="1.7" />
    </svg>
  );
}

interface Section {
  title?: string;
  steps: string[];
  note?: string;
  glyph?: 'share' | 'menu';
}

function sectionFor(platform: Platform): Section | null {
  const s = strings.pwa;
  switch (platform) {
    case 'ios-safari':
      return {
        steps: [s.iosSafari1, s.iosSafari2, s.iosSafari3],
        glyph: 'share',
      };
    case 'ios-other':
      return {
        title: s.iosOtherTitle,
        steps: [s.iosOther1, s.iosOther2, s.iosOther3],
        note: s.iosOtherNote,
        glyph: 'menu',
      };
    case 'android-chrome':
      return {
        steps: [s.androidChrome1, s.androidChrome2, s.androidChrome3],
        glyph: 'menu',
      };
    case 'android-other':
      return {
        title: s.androidOtherTitle,
        steps: [s.androidOther1, s.androidOther2, s.androidOther3],
        note: s.androidOtherNote,
        glyph: 'menu',
      };
    case 'desktop':
      return { steps: [s.desktop1, s.desktop2], note: s.desktopNote };
    case 'unknown':
      return null;
  }
}

export function InstallGuide({
  open,
  onClose,
  platform,
  standalone,
  onNativeInstall,
}: InstallGuideProps) {
  const s = strings.pwa;
  const section = standalone ? null : sectionFor(platform);

  return (
    <Sheet open={open} onClose={onClose} title={s.guideTitle}>
      {standalone ? (
        <div className="mt-3">
          <p className="text-text text-[0.9rem] font-bold">
            {s.installedTitle}
          </p>
          <p className="text-text-soft mt-1 text-[0.85rem]">
            {s.installedBody}
          </p>
        </div>
      ) : (
        section && (
          <div className="mt-3">
            {section.title && (
              <p className="text-text mb-2 text-[0.9rem] font-bold">
                {section.title}
              </p>
            )}

            {/* The native prompt, where the browser gives us one, is strictly
                better than any written instructions — so it goes first and the
                steps below stay as the fallback for a dismissed prompt. */}
            {onNativeInstall && (
              <Button block className="mb-3" onClick={onNativeInstall}>
                {s.installAction}
              </Button>
            )}

            <p className="text-text-faint mb-1.5 text-[0.75rem]">
              {s.stepsTitle}
            </p>
            <ol className="text-text-soft flex list-inside list-decimal flex-col gap-2 text-[0.85rem]">
              {section.steps.map((step, index) => (
                <li key={step}>
                  {step}
                  {index === 0 && section.glyph === 'share' && (
                    <>
                      {' '}
                      <ShareGlyph />
                    </>
                  )}
                  {index === 0 && section.glyph === 'menu' && (
                    <>
                      {' '}
                      <MenuGlyph />
                    </>
                  )}
                </li>
              ))}
            </ol>

            {section.note && (
              <p className="text-text-faint mt-2.5 text-[0.78rem]">
                {section.note}
              </p>
            )}
          </div>
        )
      )}

      {!standalone && (
        <div className="border-hair mt-4 border-t pt-3">
          <p className="text-text mb-1.5 text-[0.82rem] font-bold">
            {s.benefitsTitle}
          </p>
          <ul className="text-text-soft flex list-inside list-disc flex-col gap-1 text-[0.82rem]">
            <li>{s.benefitFast}</li>
            <li>{s.benefitOffline}</li>
            <li>{s.benefitFullscreen}</li>
            <li>{s.benefitLink}</li>
          </ul>
        </div>
      )}

      <div className="border-hair mt-4 border-t pt-3">
        <p className="text-text mb-1.5 text-[0.82rem] font-bold">
          {s.tipsTitle}
        </p>
        <ul className="text-text-soft flex list-inside list-disc flex-col gap-1 text-[0.82rem]">
          <li>{s.tipUpdate}</li>
          <li>{s.tipOfflineStale}</li>
        </ul>
      </div>

      <div className="mt-4">
        <Button block onClick={onClose}>
          {s.guideClose}
        </Button>
      </div>
    </Sheet>
  );
}
