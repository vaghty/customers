import { Skeleton } from '@/components/Skeleton';
import { strings } from '@/lib/strings';
import { Card, CardTitle } from '@/ui';

interface SkeletonCardProps {
  className?: string;
  delay?: number;
}

/**
 * The provider page's loading placeholders.
 *
 * Each one mirrors its loaded counterpart's exact geometry, so the swap causes
 * no layout shift. That is the whole contract, and it is why they live beside
 * the components they stand in for rather than in `components/` — a change to
 * ProviderHero's padding is a change to HeroSkeleton's padding, and the two
 * should be impossible to miss in the same review.
 */
export function HeroSkeleton({ className, delay }: SkeletonCardProps) {
  return (
    <Card flush className={`overflow-hidden ${className ?? ''}`} delay={delay}>
      <Skeleton className="h-[7.5rem] w-full rounded-none sm:h-[9rem]" />
      <div className="px-[1.4rem] pb-[1.35rem]">
        <div className="-mt-9 mb-3">
          <Skeleton
            circle
            className="h-[4.5rem] w-[4.5rem] border-4 border-card-solid"
          />
        </div>
        <Skeleton className="h-[1.35rem] w-[60%]" />
        <div className="mt-2 flex gap-2">
          <Skeleton className="h-[1.4rem] w-[5.5rem] rounded-full" />
          <Skeleton className="h-[1.4rem] w-[7rem] rounded-full" />
        </div>
        <Skeleton className="mt-2.5 h-[0.82rem] w-[70%]" />
        <div className="mt-3 space-y-2 border-t border-hair pt-3">
          <Skeleton className="h-[0.88rem] w-full" />
          <Skeleton className="h-[0.88rem] w-[80%]" />
        </div>
      </div>
    </Card>
  );
}

export function ServicePickerSkeleton({ className, delay }: SkeletonCardProps) {
  return (
    <Card className={className} delay={delay}>
      <CardTitle>{strings.services.cardTitle}</CardTitle>
      <div className="flex flex-col gap-1.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-[0.7rem] px-3 py-3">
            <Skeleton className="h-[1.15rem] w-[1.15rem] flex-none rounded-[5px]" />
            <div className="flex flex-1 flex-col gap-1">
              <Skeleton className="h-[0.95rem] w-[60%]" />
              <Skeleton className="h-[0.78rem] w-[3rem]" />
            </div>
            <Skeleton className="h-[0.95rem] w-[6rem] flex-none" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-[0.9rem] h-[0.85rem] w-[50%]" />
    </Card>
  );
}

export function HourGridSkeleton() {
  return (
    <div className="max-h-[340px] overflow-hidden min-[960px]:max-h-[480px]">
      {Array.from({ length: 10 }, (_, i) => (
        <Skeleton
          key={i}
          className="my-[0.16rem] ms-[3.3rem] h-[1.6rem] rounded-[8px]"
        />
      ))}
    </div>
  );
}
