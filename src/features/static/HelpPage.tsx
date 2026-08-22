import { getConfig } from '@/api/public';
import type { PublicConfigResponse } from '@/api/types';
import { useResource } from '@/application/resource';
import { Skeleton } from '@/components/Skeleton';
import { pageTitle, useHead } from '@/lib/useHead';
import { Callout } from '@/ui';
import { DocumentPage, DocumentSection } from '@/features/static/DocumentPage';
import { staticCopy as C } from '@/features/static/copy';

/**
 * `/help` — what a booking actually costs, and what happens if it goes wrong.
 *
 * Every number on this page comes from `GET /public/config`, the same endpoint
 * the booking flow prices against. That is the entire point of the route: the
 * cancellation tiers, the deposit floor and the guarantee fee are the terms
 * the product enforces, and a help page that hardcoded them would start
 * lying the first time an operator changed a setting. If the fetch fails the
 * page says so rather than showing a plausible wrong figure.
 */
export default function HelpPage() {
  useHead({ title: pageTitle(C.helpTitle) });

  const config = useResource<PublicConfigResponse>(
    '/public/config',
    () => getConfig(),
    // Policy changes are an operator action, not a per-session one.
    { staleMs: 5 * 60_000 },
  );

  const c = config.data;

  return (
    <DocumentPage title={C.helpTitle} meta={C.helpIntro}>
      {config.isLoading && !c ? (
        <Skeleton className="h-64 w-full rounded-md" />
      ) : !c ? (
        <Callout tone="negative">{C.policyUnavailable}</Callout>
      ) : (
        <>
          <DocumentSection heading={C.helpDepositTitle}>
            <p>{C.helpDeposit(c.minDepositFloorBp)}</p>
          </DocumentSection>

          <DocumentSection heading={C.helpFeeTitle}>
            <p>{C.helpFee(c.guaranteeFeeRateBp, c.guaranteeFeeCapRial)}</p>
          </DocumentSection>

          <DocumentSection heading={C.helpCancelTitle}>
            <ul className="flex list-disc flex-col gap-1.5 ps-5">
              <li>{C.helpCancelFar(c.cancelFarHours)}</li>
              <li>
                {C.helpCancelMid(
                  c.cancelFarHours,
                  c.cancelNearHours,
                  c.cancelMidPenaltyBp,
                )}
              </li>
              <li>{C.helpCancelNear(c.cancelNearHours)}</li>
            </ul>
            <Callout tone="accent">{C.helpCancelNote}</Callout>
          </DocumentSection>

          <DocumentSection heading={C.helpNoShowTitle}>
            <p>{C.helpNoShow}</p>
          </DocumentSection>

          <DocumentSection heading={C.helpDisputeTitle}>
            <p>{C.helpDispute(c.disputeWindowHours)}</p>
          </DocumentSection>

          <DocumentSection heading={C.helpWalletTitle}>
            <p>{C.helpWallet}</p>
          </DocumentSection>
        </>
      )}
    </DocumentPage>
  );
}
