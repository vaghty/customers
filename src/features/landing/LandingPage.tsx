import type { ReactNode } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Card, CardTitle } from '@/components/Card';
import { Skeleton } from '@/components/Skeleton';
import { useSession } from '@/auth/session';
import { formatPhone } from '@/lib/format';
import { strings } from '@/lib/strings';

const FEATURES = [
  strings.landing.featurePaymentProtection,
  strings.landing.featureLiveCalendar,
  strings.landing.featureCancellationRules,
  strings.landing.featureSmsNotifications,
];

function AuthSlot() {
  const { status, client } = useSession();
  const [, navigate] = useLocation();

  if (status === 'restoring') {
    return <Skeleton className="h-9 w-20 rounded-sm" />;
  }

  if (status === 'authenticated' && client) {
    return (
      <Button variant="ghost" onClick={() => navigate('/profile')}>
        {client.name ?? formatPhone(client.phone)}
      </Button>
    );
  }

  return (
    <Button variant="primary" onClick={() => navigate('/login')}>
      {strings.landing.loginCta}
    </Button>
  );
}

interface HowItWorksStepProps {
  icon: ReactNode;
  label: string;
}

function HowItWorksStep({ icon, label }: HowItWorksStepProps) {
  return (
    <div className="flex flex-1 flex-col items-center gap-2 text-center">
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-card-border text-[0.9rem]">
        {icon}
      </span>
      <span className="text-[0.72rem] text-text-soft">{label}</span>
    </div>
  );
}

/** `/` — product intro, session-aware header, single OTP login path. */
export default function LandingPage() {
  const [, navigate] = useLocation();

  return (
    <main className="mx-auto flex max-w-[680px] flex-col gap-[1.1rem] p-[clamp(1rem,4vw,2.5rem)]">
      <header className="flex items-center justify-between border-b border-hair pb-4">
        <span className="text-[1.05rem] font-bold text-text">{strings.landing.wordmark}</span>
        <AuthSlot />
      </header>

      <Card delay={0.02} className="flex flex-col items-start gap-4 text-start">
        <h1 className="text-[1.4rem] font-bold leading-snug text-text">
          {strings.landing.heroHeadline}
        </h1>
        <p className="text-[0.92rem] text-text-soft">{strings.landing.heroSubline}</p>
        <Button variant="primary" onClick={() => navigate('/login')}>
          {strings.landing.heroCta}
        </Button>
      </Card>

      <Card delay={0.08}>
        <CardTitle>{strings.landing.howItWorksTitle}</CardTitle>
        <div className="flex items-center gap-2">
          <HowItWorksStep icon="📱" label={strings.landing.step1} />
          <span aria-hidden="true" className="text-text-faint">
            →
          </span>
          <HowItWorksStep icon="💳" label={strings.landing.step2} />
          <span aria-hidden="true" className="text-text-faint">
            →
          </span>
          <HowItWorksStep icon="☎" label={strings.landing.step3} />
        </div>
      </Card>

      <Card delay={0.14}>
        <CardTitle>{strings.landing.featuresTitle}</CardTitle>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-[0.85rem] text-text-soft">
              <span aria-hidden="true" className="mt-0.5 text-accent">
                ✓
              </span>
              {feature}
            </li>
          ))}
        </ul>
      </Card>

      <footer className="flex flex-col items-center gap-1 pt-2 text-center text-[0.75rem] text-text-faint">
        <span>{strings.landing.footerText}</span>
        <span>
          {strings.landing.footerLinkPrivacy} · {strings.landing.footerLinkTerms}
        </span>
      </footer>
    </main>
  );
}
