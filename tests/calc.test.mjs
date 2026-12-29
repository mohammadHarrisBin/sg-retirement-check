import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ASSUMPTIONS,
  CPF,
  DEFAULTS,
  calculate,
  estimateMonthlyContribution,
  frsForTurn55Year,
  getAllocationBand,
  money,
  nominalPayoutAtAge,
  standardPayoutAtAge,
} from '../src/calc.js';

const round = (value, digits = 0) => {
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
};

const CASE_1 = { ...DEFAULTS };

const CASE_2 = {
  currentAge: 45,
  retireAge: 60,
  monthlySpend: 2500,
  cash: 700000,
  oa: 200000,
  sa: 150000,
  ma: 60000,
  cpfMode: 'salary',
  salary: 8000,
  housingLoan: 0,
  ownsHome: 'yes',
  monthlyRent: 0,
  payoutAge: 70,
  plan: 'standard',
};

const CASE_3 = {
  currentAge: 50,
  retireAge: 62,
  monthlySpend: 2800,
  cash: 350000,
  oa: 90000,
  sa: 70000,
  ma: 45000,
  cpfMode: 'contribution',
  monthlyContribution: 1200,
  housingLoan: 60000,
  ownsHome: 'no',
  monthlyRent: 1800,
  payoutAge: 65,
  plan: 'standard',
};

test('CPF 2026 Standard Plan payout rows are reproduced exactly', () => {
  for (const row of CPF.payoutRows) {
    assert.equal(standardPayoutAtAge(row.ra65, 65), row.from65, `RA65 ${row.ra65}, from 65`);
    assert.equal(standardPayoutAtAge(row.ra65, 70), row.from70, `RA65 ${row.ra65}, from 70`);
  }
  assert.deepEqual(
    [65, 66, 67, 68, 69, 70].map((age) => standardPayoutAtAge(330100, age)),
    [1780, 1900, 2020, 2140, 2260, 2380],
  );
  assert.equal(standardPayoutAtAge(0, 65), 0);
  assert.ok(standardPayoutAtAge(700000, 65) > 3440);
});

test('FRS, contribution rates and allocation rates follow the 2026 CPF tables', () => {
  assert.equal(frsForTurn55Year(2025), 213000);
  assert.equal(frsForTurn55Year(2026), 220400);
  assert.equal(frsForTurn55Year(2027), 228200);
  assert.equal(frsForTurn55Year(2028), 236200);
  assert.equal(frsForTurn55Year(2046), 438700);

  assert.equal(estimateMonthlyContribution(5000, 35).monthly, 1850); // 37%
  assert.equal(estimateMonthlyContribution(5000, 58).monthly, 1700); // 34%
  assert.equal(estimateMonthlyContribution(5000, 62).monthly, 1250); // 25%
  assert.equal(estimateMonthlyContribution(5000, 68).monthly, 825); // 16.5%
  assert.equal(estimateMonthlyContribution(8000, 35).monthly, 2960); // ceiling
  assert.equal(estimateMonthlyContribution(10000, 35).monthly, 2960); // above ceiling
  assert.equal(estimateMonthlyContribution(750, 35).monthly, 278); // S$750 boundary
  assert.equal(estimateMonthlyContribution(30, 35).monthly, 0);

  assert.equal(getAllocationBand(35).oa, 0.6217); // 35 and below
  assert.equal(getAllocationBand(36).oa, 0.5677); // above 35 to 45
  assert.equal(getAllocationBand(55).ra, 0.3382); // SA has closed
  assert.equal(getAllocationBand(55).sa, undefined);
});

test('default example: not yet, save S$550 more a month', () => {
  const r = calculate(CASE_1);
  assert.equal(r.result.verdict, 'not-yet');
  assert.equal(r.result.extraMonthly, 550);
  assert.equal(round(r.result.requiredCapital), 196180);
  assert.equal(round(r.result.cashPotAtRetirement), 397273);
  assert.equal(r.result.runOutAge, 81);
  assert.equal(r.income.monthlyGap, 1090);
  assert.equal(r.income.ongoingGapAge, 65);
  assert.equal(r.cpf.frs55, 438700);
  assert.equal(r.cpf.eligible, true);
  assert.equal(r.cpf.monthlyNominalAtStart, 3460);
  assert.equal(r.income.cpfLifeTodayAtPayoutStart, 1910);
  assert.equal(r.cpf.payoutStartEffective, 65);
  assert.equal(r.chart.length, 36); // ages 60 to 95 inclusive
  assert.equal(money(r.result.extraMonthly), 'S$550');
});

test('high saver is on track to 95 with CPF LIFE deferred to 70', () => {
  const r = calculate(CASE_2);
  assert.equal(r.result.verdict, 'yes');
  assert.equal(r.result.onTrack, true);
  assert.equal(r.result.extraMonthly, 0);
  assert.equal(r.result.requiredCapital, 0);
  assert.equal(round(r.result.cashPotAtRetirement), 1412610);
  assert.equal(round(r.result.cashLeftAt95), 1584809);
  assert.equal(r.result.runOutAge, null);
  assert.equal(r.income.monthlyGap, 490);
  assert.equal(r.income.ongoingGapAge, 70);
  assert.equal(r.cpf.payoutStartEffective, 70);
  assert.equal(r.cpf.monthlyNominalAtStart, 3290);
  assert.equal(r.income.cpfLifeTodayAtPayoutStart, 2010);
  assert.equal(r.income.bridgeYears, 10);
});

test('renter with a housing loan: rent and loan both change the answer', () => {
  const r = calculate(CASE_3);
  assert.equal(r.result.verdict, 'not-yet');
  assert.equal(r.result.extraMonthly, 4580);
  assert.equal(round(r.result.requiredCapital), 720179);
  assert.equal(round(r.result.cashPotAtRetirement), 420621);
  assert.equal(r.result.runOutAge, 72);
  assert.equal(r.income.monthlyRent, 1800);
  assert.equal(r.income.needReal, 4600);
  assert.equal(r.income.monthlyGap, 3110);
  assert.equal(r.cpf.contributionNow, 1200);
  assert.equal(r.cpf.monthlyNominalAtStart, 2010);
  assert.equal(r.income.cpfLifeTodayAtPayoutStart, 1490);
  assert.equal(r.income.bridgeYears, 3);
  assert.equal(r.chart.length, 34); // ages 62 to 95 inclusive

  const withoutRent = calculate({ ...CASE_3, ownsHome: 'yes' });
  assert.ok(withoutRent.result.extraMonthly < r.result.extraMonthly, 'rent should increase the gap');

  const withoutLoan = calculate({ ...CASE_3, housingLoan: 0 });
  assert.ok(withoutLoan.result.extraMonthly < r.result.extraMonthly, 'a loan should increase the gap');
  assert.ok(withoutLoan.result.cashPotAtRetirement > r.result.cashPotAtRetirement);
});

test('retiring now needs a lump sum, and CPF LIFE is skipped below S$60,000', () => {
  const r = calculate({
    currentAge: 60,
    retireAge: 60,
    monthlySpend: 1500,
    cash: 150000,
    oa: 10000,
    sa: 30000,
    ma: 20000,
    cpfMode: 'contribution',
    monthlyContribution: 0,
    housingLoan: 0,
    ownsHome: 'yes',
    payoutAge: 65,
    plan: 'standard',
  });
  assert.equal(r.cpf.eligible, false);
  assert.ok(r.cpf.raAtPayoutStart < 60000);
  assert.equal(r.cpf.monthlyNominalAtStart, 0);
  assert.equal(r.income.monthlyGap, 1500);
  assert.equal(r.income.ongoingGapAge, 60);
  assert.equal(r.result.verdict, 'not-yet');
  assert.equal(r.result.extraMonthly, 0);
  assert.equal(r.result.extraToday, 340340);
  assert.equal(round(r.result.requiredCapital), 340339);
  assert.equal(r.result.runOutAge, 69);
});

test('zero spending is on track', () => {
  const r = calculate({
    currentAge: 40,
    retireAge: 60,
    monthlySpend: 0,
    cash: 1000,
    oa: 0,
    sa: 0,
    ma: 0,
    cpfMode: 'contribution',
    monthlyContribution: 0,
    housingLoan: 0,
    ownsHome: 'yes',
    payoutAge: 65,
    plan: 'standard',
  });
  assert.equal(r.result.verdict, 'yes');
  assert.equal(r.result.extraMonthly, 0);
  assert.equal(r.result.requiredCapital, 0);
  assert.equal(r.income.monthlyGap, 0);
  assert.ok(r.result.cashLeftAt95 > 1000);
});

test('CPF OA above the FRS is added at age 55 for early retirees', () => {
  const r = calculate({
    currentAge: 50,
    retireAge: 52,
    monthlySpend: 0,
    cash: 0,
    oa: 400000,
    sa: 0,
    ma: 0,
    cpfMode: 'contribution',
    monthlyContribution: 0,
    housingLoan: 0,
    ownsHome: 'yes',
    payoutAge: 65,
    plan: 'standard',
  });
  assert.equal(r.result.cashPotAtRetirement, 0);
  assert.ok(r.cash.oaAt55ExtraReal > 150000);
  assert.ok(Math.abs(r.chart[0].balance) < 0.01); // age 52
  assert.ok(Math.abs(r.chart[1].balance) < 0.01); // age 53
  assert.ok(Math.abs(r.chart[2].balance) < 0.01); // age 54
  assert.ok(r.chart[3].balance > 150000); // age 55, OA excess is now accessible
  assert.equal(r.result.verdict, 'yes');
  assert.equal(r.income.monthlyGap, -1550); // CPF LIFE is a surplus when spending is zero
});

test('at 55, SA and OA move to the Retirement Account before retirement', () => {
  const r = calculate({
    currentAge: 50,
    retireAge: 55,
    monthlySpend: 0,
    cash: 0,
    oa: 60000,
    sa: 50000,
    ma: 0,
    cpfMode: 'contribution',
    monthlyContribution: 0,
    housingLoan: 0,
    ownsHome: 'yes',
    payoutAge: 65,
    plan: 'standard',
  });
  assert.equal(r.cpf.at55.sa, 0);
  assert.equal(r.cpf.at55.oa, 0);
  assert.ok(r.cpf.at55.ra > 120000);
  assert.equal(r.cpf.retireAge, 55);
  assert.ok(r.cpf.raAtPayoutStart > r.cpf.at55.ra);
});

test('Basic and Escalating plans follow the stated CPF differences', () => {
  const base = {
    currentAge: 60,
    retireAge: 60,
    monthlySpend: 3000,
    cash: 100000,
    oa: 20000,
    sa: 150000,
    ma: 40000,
    cpfMode: 'contribution',
    monthlyContribution: 0,
    housingLoan: 0,
    ownsHome: 'yes',
    monthlyRent: 0,
    payoutAge: 65,
  };
  const standard = calculate({ ...base, plan: 'standard' });
  const escalating = calculate({ ...base, plan: 'escalating' });
  const basic = calculate({ ...base, plan: 'basic' });

  assert.equal(standard.cpf.monthlyNominalAtStart, 1020);
  assert.equal(escalating.cpf.monthlyNominalAtStart, 820); // about 20% lower
  assert.equal(basic.cpf.monthlyNominalAtStart, 920); // 10% lower estimate
  assert.ok(escalating.income.monthlyGap > standard.income.monthlyGap);
  assert.ok(basic.income.monthlyGap > standard.income.monthlyGap);

  const escalatedAt85 = 820 * Math.pow(1 + ASSUMPTIONS.escalatingStepUp, 20);
  assert.ok(Math.abs(nominalPayoutAtAge(85, escalating.cpf) - escalatedAt85) < 1e-6);
  assert.equal(nominalPayoutAtAge(89, basic.cpf), 920);
  assert.equal(nominalPayoutAtAge(90, basic.cpf), 820);
});

test('the rounded monthly saving is enough, but S$10 less is not', () => {
  for (const inputs of [CASE_1, CASE_3]) {
    const r = calculate(inputs);
    const months = r.result.yearsToRetirement * 12;
    const rm = Math.pow(1 + r.assumptions.realCashReturn, 1 / 12) - 1;
    const factor = (Math.pow(1 + rm, months) - 1) / rm;
    assert.ok(r.result.extraMonthly * factor >= r.result.requiredCapital - 0.01, 'rounded saving closes the gap');
    assert.ok((r.result.extraMonthly - 10) * factor < r.result.requiredCapital, 'one S$10 step less would not close it');
  }
});

test('empty and out-of-range inputs still return a safe result', () => {
  const empty = calculate({});
  assert.equal(empty.inputs.currentAge, 35);
  assert.equal(empty.inputs.cash, 0);
  assert.equal(empty.result.verdict, 'not-yet');
  assert.ok(Number.isFinite(empty.result.extraMonthly) && empty.result.extraMonthly > 0);

  const clamped = calculate({ ...CASE_1, currentAge: 60, retireAge: 40, monthlySpend: -500, cash: -1000 });
  assert.equal(clamped.inputs.currentAge, 60);
  assert.equal(clamped.inputs.retireAge, 60);
  assert.equal(clamped.inputs.monthlySpend, 0);
  assert.equal(clamped.inputs.cash, 0);
  assert.ok(['yes', 'not-yet'].includes(clamped.result.verdict));
});
