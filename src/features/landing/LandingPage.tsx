import type { ReactNode } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import {
  BellIcon,
  CalendarIcon,
  CardIcon,
  CheckIcon,
  LinkIcon,
  PhoneIcon,
  ScissorsIcon,
  ShieldIcon,
  SparkleIcon,
} from '@/components/icons';
import { faDigits } from '@/lib/format';
import { strings } from '@/lib/strings';
import { PROVIDERS_BASE_URL } from '@/lib/env';

const L = strings.landing;

/** Decorative booking-calendar illustration (pure SVG, no assets). */
function HeroArt() {
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-[300px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vg-hero-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0.03" />
        </linearGradient>
      </defs>
      <rect
        x="24"
        y="18"
        width="192"
        height="144"
        rx="16"
        fill="url(#vg-hero-g)"
      />
      <rect
        x="24"
        y="18"
        width="192"
        height="144"
        rx="16"
        stroke="var(--color-card-border)"
      />
      <path d="M24 52h192" stroke="var(--color-card-border)" />
      <circle cx="44" cy="35" r="4" fill="var(--color-accent)" />
      <rect
        x="58"
        y="31"
        width="70"
        height="8"
        rx="4"
        fill="var(--color-text-soft)"
        opacity="0.45"
      />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x="44"
          y={70 + i * 22}
          width="152"
          height="12"
          rx="6"
          fill="var(--color-inactive-bg)"
        />
      ))}
      <rect
        x="44"
        y="92"
        width="152"
        height="12"
        rx="6"
        fill="var(--color-accent)"
      />
      <path
        d="M186 98l3 3 6-6"
        stroke="var(--color-accent-ink)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-4 text-[1.15rem] font-bold text-text sm:text-[1.3rem]">
      {children}
    </h2>
  );
}

interface StepProps {
  index: number;
  icon: ReactNode;
  title: string;
  desc: string;
}

function Step({ index, icon, title, desc }: StepProps) {
  return (
    <li className="flex flex-1 gap-3 sm:flex-col sm:gap-2">
      <span className="relative flex h-11 w-11 flex-none items-center justify-center rounded-full bg-accent-wash text-accent">
        {icon}
        <span className="absolute -top-1 -start-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[0.65rem] font-bold text-accent-ink [font-variant-numeric:tabular-nums]">
          {faDigits(index)}
        </span>
      </span>
      <div className="flex flex-col gap-1">
        <span className="text-[0.9rem] font-semibold text-text">{title}</span>
        <span className="text-[0.8rem] leading-relaxed text-text-soft">
          {desc}
        </span>
      </div>
    </li>
  );
}

const FEATURES = [
  L.featurePaymentProtection,
  L.featureLiveCalendar,
  L.featureCancellationRules,
  L.featureSmsNotifications,
];

const TRUST: { icon: ReactNode; title: string; desc: string }[] = [
  {
    icon: <ShieldIcon className="h-5 w-5" />,
    title: L.trustProtection,
    desc: L.trustProtectionDesc,
  },
  {
    icon: <CardIcon className="h-5 w-5" />,
    title: L.trustSecurePay,
    desc: L.trustSecurePayDesc,
  },
  {
    icon: <BellIcon className="h-5 w-5" />,
    title: L.trustNoCalls,
    desc: L.trustNoCallsDesc,
  },
];

const BUSINESS_BENEFITS: { icon: ReactNode; text: string }[] = [
  { icon: <LinkIcon className="h-5 w-5" />, text: L.business.benefit1 },
  { icon: <ShieldIcon className="h-5 w-5" />, text: L.business.benefit2 },
  { icon: <CalendarIcon className="h-5 w-5" />, text: L.business.benefit3 },
  { icon: <PhoneIcon className="h-5 w-5" />, text: L.business.benefit4 },
];

/** `/` — dual-audience marketing page (clients first, providers second). */
export default function LandingPage() {
  const [, navigate] = useLocation();

  function scrollToBusiness() {
    document.getElementById('business')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-col gap-12 px-[clamp(1rem,4vw,2rem)] py-8 sm:py-12">
      {/* Hero */}
      <section className="vg-surface vg-rise relative overflow-hidden px-6 py-10 sm:px-10 sm:py-14">
        {/* Layered brand light: a broad accent wash plus a tight mint bloom
            behind the headline, so the panel reads as lit glass. */}
        <div
          className="absolute inset-0 bg-gradient-to-bl from-accent-wash via-transparent to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 -end-16 h-64 w-64 rounded-full bg-accent-wash blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col items-start gap-8 sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-col items-start gap-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-wash px-3 py-1 text-[0.72rem] font-semibold text-accent">
              <CalendarIcon className="h-3.5 w-3.5" />
              {L.heroBadge}
            </span>
            <h1 className="text-[clamp(1.6rem,5.5vw,2.4rem)] font-bold leading-[1.25] text-text">
              {L.heroHeadline}
            </h1>
            <p className="max-w-[46ch] text-[0.95rem] leading-relaxed text-text-soft">
              {L.heroSubline}
            </p>
            <div className="mt-1 flex flex-wrap gap-2.5">
              <Button variant="primary" onClick={() => navigate('/login')}>
                {L.heroCta}
              </Button>
              <Button variant="ghost" onClick={scrollToBusiness}>
                {L.heroSecondaryCta}
              </Button>
            </div>
          </div>
          <div className="flex w-full justify-center sm:w-auto sm:flex-none">
            <HeroArt />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section>
        <SectionTitle>{L.howItWorksTitle}</SectionTitle>
        <ol className="flex flex-col gap-5 sm:flex-row sm:gap-6">
          <Step
            index={1}
            icon={<CalendarIcon className="h-5 w-5" />}
            title={L.step1Title}
            desc={L.step1}
          />
          <Step
            index={2}
            icon={<CardIcon className="h-5 w-5" />}
            title={L.step2Title}
            desc={L.step2}
          />
          <Step
            index={3}
            icon={<PhoneIcon className="h-5 w-5" />}
            title={L.step3Title}
            desc={L.step3}
          />
        </ol>
      </section>

      {/* Features + trust */}
      <section>
        <SectionTitle>{L.featuresTitle}</SectionTitle>
        <ul className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2.5 text-[0.88rem] leading-relaxed text-text-soft"
            >
              <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-accent-wash text-accent">
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              {feature}
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TRUST.map((point) => (
            <Card key={point.title} className="flex flex-col gap-2" noAnimation>
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent-wash text-accent">
                {point.icon}
              </span>
              <span className="text-[0.88rem] font-semibold text-text">
                {point.title}
              </span>
              <span className="text-[0.78rem] leading-relaxed text-text-soft">
                {point.desc}
              </span>
            </Card>
          ))}
        </div>
      </section>

      {/* For business (dual audience) */}
      <Card id="business" noAnimation className="scroll-mt-20">
        <div className="flex flex-col gap-4">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-wash px-3 py-1 text-[0.72rem] font-semibold text-accent">
            <ScissorsIcon className="h-3.5 w-3.5" />
            {L.business.tag}
          </span>
          <div className="flex flex-col gap-2">
            <p className="text-[0.9rem] text-text-soft">{L.business.title}</p>
            <h2 className="flex items-start gap-2 text-[clamp(1.3rem,4.5vw,1.7rem)] font-bold leading-tight text-accent">
              <SparkleIcon className="mt-0.5 h-6 w-6 flex-none" />
              {L.business.headline}
            </h2>
            <p className="text-[0.9rem] leading-relaxed text-text-soft">
              {L.business.subline}
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BUSINESS_BENEFITS.map((b) => (
              <li
                key={b.text}
                className="flex items-start gap-2.5 text-[0.85rem] text-text"
              >
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-md bg-accent-wash text-accent">
                  {b.icon}
                </span>
                <span className="leading-relaxed">{b.text}</span>
              </li>
            ))}
          </ul>
          {/* The provider dashboard is a separate origin, so these are plain
              anchors rather than wouter <Link>s — a client-side route would
              never resolve. Same tab on purpose: a business owner clicking this
              is leaving to sign up, not opening a reference. */}
          <div className="flex flex-wrap items-center gap-3 border-t border-hair pt-4">
            <a
              href={PROVIDERS_BASE_URL}
              className="vg-btn vg-btn-primary px-[1.3rem] py-[0.8rem] text-[0.88rem]"
            >
              {L.business.cta}
            </a>
            <a
              href={`${PROVIDERS_BASE_URL}/login`}
              className="text-[0.8rem] text-accent-hover underline underline-offset-2"
            >
              {L.business.ctaSecondary}
            </a>
            <span className="text-[0.75rem] text-text-faint">
              {L.business.note}
            </span>
          </div>
        </div>
      </Card>
    </main>
  );
}
