// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { DepositChooser } from '@/features/booking/DepositChooser';
import type { QuoteResponse } from '@/api/types';

function quote(over: Partial<QuoteResponse> = {}): QuoteResponse {
  return {
    totalPriceRial: 10_000_000, // 1,000,000 Toman
    depositFloorBp: 3000,
    minDepositRial: 3_000_000,
    maxDepositRial: 10_000_000,
    depositRial: 3_000_000,
    depositClamped: false,
    floorReason: 'service',
    ...over,
  } as QuoteResponse;
}

// This project does not enable vitest globals, so testing-library's automatic
// cleanup is never registered — without this every render accumulates and the
// second test onward sees duplicates of the first.
afterEach(cleanup);

describe('DepositChooser', () => {
  it('offers the three presets when all of them are payable', () => {
    render(<DepositChooser quote={quote()} onChange={vi.fn()} />);
    const options = screen.getAllByRole('radio');
    // ۳۰٪ · ۵۰٪ · ۱۰۰٪ · مبلغ دلخواه
    expect(options).toHaveLength(4);
    expect(options[0]?.textContent).toMatch('۳۰٪');
    expect(options[1]?.textContent).toMatch('۵۰٪');
    expect(options[2]?.textContent).toMatch('۱۰۰٪');
    expect(options[3]?.textContent).toMatch('مبلغ دلخواه');
  });

  /**
   * A ۳۰٪ button that silently charges ۵۰٪ because this client's credibility
   * floor is higher is worse than no button — they believe they chose the
   * smaller amount, and the price they agreed to is not the price they pay.
   */
  it('hides a preset that falls below the floor', () => {
    render(
      <DepositChooser
        quote={quote({ minDepositRial: 5_000_000, depositRial: 5_000_000 })}
        onChange={vi.fn()}
      />,
    );
    const labels = screen.getAllByRole('radio').map((el) => el.textContent);
    expect(labels.some((l) => l?.includes('۳۰٪'))).toBe(false);
    expect(labels.some((l) => l?.includes('۵۰٪'))).toBe(true);
  });

  it('shows each preset as a percentage AND an amount', () => {
    render(<DepositChooser quote={quote()} onChange={vi.fn()} />);
    // 50% of 1,000,000 Toman.
    expect(
      screen.getByRole('radio', { name: /۵۰٪/ }).textContent,
    ).toMatch('۵۰۰٬۰۰۰');
  });

  it('reads a typed custom amount back in Persian words', () => {
    render(<DepositChooser quote={quote()} onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('radio', { name: 'مبلغ دلخواه' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '500000' },
    });
    expect(screen.getByText('پانصد هزار تومان')).toBeTruthy();
  });

  /** An Iranian keyboard produces ۵۰۰۰۰۰, and `Number('۵۰۰۰۰۰')` is NaN. */
  it('accepts Persian digits in the custom box', () => {
    render(<DepositChooser quote={quote()} onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('radio', { name: 'مبلغ دلخواه' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '۵۰۰۰۰۰' },
    });
    expect(screen.getByText('پانصد هزار تومان')).toBeTruthy();
  });

  it('refuses a custom amount below the floor, and says the floor', () => {
    render(<DepositChooser quote={quote()} onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('radio', { name: 'مبلغ دلخواه' }));
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '100000' },
    });
    expect(screen.getByRole('alert')?.textContent).toMatch('۳۰۰٬۰۰۰');
  });

  it('collapses to a plain note when the floor is already the full price', () => {
    render(
      <DepositChooser
        quote={quote({ minDepositRial: 10_000_000, depositRial: 10_000_000 })}
        onChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('states the credibility incentive, the only reason to pay more', () => {
    render(<DepositChooser quote={quote()} onChange={vi.fn()} />);
    expect(screen.getByText(/اعتبار شما/)).toBeTruthy();
  });

  /**
   * Whose rule raised the floor, in that rule's own words.
   *
   * The attribution used to be `service ? … : platform`, so when
   * `credibility` joined the contract it silently took the platform branch
   * and told a penalised client that Vaghty charges everyone 100%. That is
   * false, it is the kind of false a client discovers the first time a friend
   * books the same service, and no type flagged it — a two-branch ternary
   * accepts a third value without complaint.
   */
  describe('floor attribution', () => {
    const noteFor = (floorReason: QuoteResponse['floorReason']) => {
      // A floor equal to the total collapses the chooser to the note alone,
      // which is the state a restricted client actually sees.
      render(
        <DepositChooser
          quote={quote({
            floorReason,
            depositFloorBp: 10_000,
            minDepositRial: 10_000_000,
            depositRial: 10_000_000,
          })}
          onChange={vi.fn()}
        />,
      );
      return document.body.textContent ?? '';
    };

    it('names the salon when the salon set it', () => {
      expect(noteFor('service')).toMatch('این ارائه‌دهنده');
    });

    it('names the platform when the platform minimum set it', () => {
      expect(noteFor('platform')).toMatch('حداقل ودیعه در وقتی');
    });

    it("names the client's own history when that set it", () => {
      const text = noteFor('credibility');
      expect(text).toMatch('سابقه‌ی عدم حضور');
      // And specifically NOT the sentence that would blame the salon or
      // imply this is what everyone pays.
      expect(text).not.toMatch('این ارائه‌دهنده');
      expect(text).not.toMatch('حداقل ودیعه در وقتی');
    });

    it('gives the three reasons three different sentences', () => {
      // The regression was two of them collapsing into one. Asserting the
      // set is distinct catches that however the copy is later reworded.
      const notes = new Set(
        (['service', 'platform', 'credibility'] as const).map((reason) => {
          const text = noteFor(reason);
          cleanup();
          return text;
        }),
      );
      expect(notes.size).toBe(3);
    });
  });
});