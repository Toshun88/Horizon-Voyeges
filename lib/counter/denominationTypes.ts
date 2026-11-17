export interface DenominationBreakdown {
  notes1000: number;
  notes500: number;
  notes200: number;
  notes100: number;
  notes50: number;
  notes20: number;
  notes10: number;
  coins5: number;
  coins2: number;
  coins1: number;
}

export const DENOMINATION_VALUES = {
  notes1000: 1000,
  notes500: 500,
  notes200: 200,
  notes100: 100,
  notes50: 50,
  notes20: 20,
  notes10: 10,
  coins5: 5,
  coins2: 2,
  coins1: 1,
} as const;

/**
 * Calculates total in paisa (1 BDT = 100 Paisa) from physical denomination counts
 */
export function calculateDenominationTotalPaisa(d: Partial<DenominationBreakdown>): number {
  let bdt = 0;
  bdt += (d.notes1000 || 0) * 1000;
  bdt += (d.notes500 || 0) * 500;
  bdt += (d.notes200 || 0) * 200;
  bdt += (d.notes100 || 0) * 100;
  bdt += (d.notes50 || 0) * 50;
  bdt += (d.notes20 || 0) * 20;
  bdt += (d.notes10 || 0) * 10;
  bdt += (d.coins5 || 0) * 5;
  bdt += (d.coins2 || 0) * 2;
  bdt += (d.coins1 || 0) * 1;
  return bdt * 100; // Integer Paisa
}

export interface ChangeCalculationResult {
  changeDuePaisa: number;
  changeDueBDT: number;
  breakdown: DenominationBreakdown;
  exact: boolean;
}

export function calculateOptimalChangeBreakdown(
  totalDuePaisa: number,
  receivedPaisa: number
): ChangeCalculationResult {
  const changePaisa = Math.max(0, receivedPaisa - totalDuePaisa);
  if (changePaisa === 0) {
    return {
      changeDuePaisa: 0,
      changeDueBDT: 0,
      breakdown: {
        notes1000: 0,
        notes500: 0,
        notes200: 0,
        notes100: 0,
        notes50: 0,
        notes20: 0,
        notes10: 0,
        coins5: 0,
        coins2: 0,
        coins1: 0,
      },
      exact: true,
    };
  }

  let remainingBDT = Math.floor(changePaisa / 100);

  const breakdown: DenominationBreakdown = {
    notes1000: 0,
    notes500: 0,
    notes200: 0,
    notes100: 0,
    notes50: 0,
    notes20: 0,
    notes10: 0,
    coins5: 0,
    coins2: 0,
    coins1: 0,
  };

  const denoms: Array<{ key: keyof DenominationBreakdown; val: number }> = [
    { key: 'notes1000', val: 1000 },
    { key: 'notes500', val: 500 },
    { key: 'notes200', val: 200 },
    { key: 'notes100', val: 100 },
    { key: 'notes50', val: 50 },
    { key: 'notes20', val: 20 },
    { key: 'notes10', val: 10 },
    { key: 'coins5', val: 5 },
    { key: 'coins2', val: 2 },
    { key: 'coins1', val: 1 },
  ];

  for (const d of denoms) {
    if (remainingBDT >= d.val) {
      const count = Math.floor(remainingBDT / d.val);
      breakdown[d.key] = count;
      remainingBDT -= count * d.val;
    }
  }

  return {
    changeDuePaisa: changePaisa,
    changeDueBDT: Math.floor(changePaisa / 100),
    breakdown,
    exact: remainingBDT === 0,
  };
}
