/**
 * SG Retirement Check — projection engine.
 *
 * Plain ES module, no DOM, no network. All money in the output is in
 * today's dollars unless a field name says "nominal".
 *
 * Checked against CPF Board pages on 29 December 2026.
 */

export const AS_OF = '2026-12-29';
export const CHECKED_LABEL = '29 December 2026';
export const LIFETIME_AGE = 95;

export const ASSUMPTIONS = Object.freeze({
  inflation: 0.02,
  cashReturn: 0.035,
  cpfOaRate: 0.025,
  cpfSaRate: 0.04,
  cpfMaRate: 0.04,
  cpfRaRate: 0.04,
  frsGrowth: 0.035,
  wageGrowth: 0.02,
  cpfLifeInclusionMin: 60000,
  payoutStartMin: 65,
  payoutStartMax: 70,
  planFactors: Object.freeze({ standard: 1, escalating: 0.8, basic: 0.9 }),
  basicStepDownFactor: 0.8,
  basicStepDownAge: 90,
  escalatingStepUp: 0.02,
});

export const CPF = Object.freeze({
  brs2026: 110200,
  frs2026: 220400,
  ers2026: 440800,
  owCeiling2026: 8000,
  lifeInclusionMin: 60000,
  // Full Retirement Sum by the year the member turns 55 (CPF Board, 5 Mar 2026).
  frsKnown: Object.freeze({
    2015: 161000,
    2016: 161000,
    2017: 166000,
    2018: 171000,
    2019: 176000,
    2020: 181000,
    2021: 186000,
    2022: 192000,
    2023: 198800,
    2024: 205800,
    2025: 213000,
    2026: 220400,
    2027: 228200,
  }),
  // Total contribution rates from 1 Jan 2026, monthly wages above S$750.
  contributionBands: Object.freeze([
    { upTo: 55, total: 0.37, low: 0.17, marginal: 0.6 },
    { upTo: 60, total: 0.34, low: 0.16, marginal: 0.54 },
    { upTo: 65, total: 0.25, low: 0.125, marginal: 0.375 },
    { upTo: 70, total: 0.165, low: 0.09, marginal: 0.225 },
    { upTo: Infinity, total: 0.125, low: 0.075, marginal: 0.15 },
  ]),
  // Share of the total contribution allocated to each account (1 Jan 2026).
  allocationBands: Object.freeze([
    { upTo: 35, oa: 0.6217, sa: 0.1621, ma: 0.2162 },
    { upTo: 45, oa: 0.5677, sa: 0.1891, ma: 0.2432 },
    { upTo: 50, oa: 0.5136, sa: 0.2162, ma: 0.2702 },
    { upTo: 54, oa: 0.4055, sa: 0.3108, ma: 0.2837 },
    { upTo: 60, oa: 0.353, ra: 0.3382, ma: 0.3088 },
    { upTo: 65, oa: 0.14, ra: 0.44, ma: 0.42 },
    { upTo: 70, oa: 0.0607, ra: 0.303, ma: 0.6363 },
    { upTo: Infinity, oa: 0.08, ra: 0.08, ma: 0.84 },
  ]),
  // CPF LIFE Standard Plan estimates: male member, members turning 55 in 2026.
  // Source: cpf.gov.sg/service/article/how-much-cpf-payouts-can-i-get-every-month
  // Page last updated 16 Jun 2026.
  payoutSource: Object.freeze({
    url: 'https://www.cpf.gov.sg/service/article/how-much-cpf-payouts-can-i-get-every-month',
    pageUpdated: '16 June 2026',
    note: 'Male member, Standard Plan. Figures may be adjusted for long-term changes in interest rates or life expectancy.',
  }),
  payoutRows: Object.freeze([
    { ra55: 50000, ra65: 82400, from65: 490, from70: 670 },
    { ra55: 110200, ra65: 170100, from65: 950, from70: 1280 },
    { ra55: 150000, ra65: 227900, from65: 1250, from70: 1670 },
    { ra55: 220400, ra65: 330100, from65: 1780, from70: 2380 },
    { ra55: 300000, ra65: 445600, from65: 2380, from70: 3170 },
    { ra55: 440800, ra65: 650100, from65: 3440, from70: 4580 },
  ]),
});

export const SOURCES = Object.freeze([
  {
    label: 'CPF Board — How much CPF payouts can I get every month?',
    url: 'https://www.cpf.gov.sg/service/article/how-much-cpf-payouts-can-i-get-every-month',
    note: 'Standard Plan payout table used in this calculator. Page last updated 16 June 2026.',
  },
  {
    label: 'CPF Board — CPF LIFE',
    url: 'https://www.cpf.gov.sg/member/retirement-income/monthly-payouts/cpf-life',
    note: 'Plans, payout ages, automatic inclusion and the S$60,000 threshold.',
  },
  {
    label: 'CPF Board — How much is my Full Retirement Sum?',
    url: 'https://www.cpf.gov.sg/service/article/how-much-is-my-full-retirement-sum',
    note: 'Full Retirement Sum by the year you turn 55. Page last updated 5 March 2026.',
  },
  {
    label: 'CPF Board — What is the CPF retirement sum?',
    url: 'https://www.cpf.gov.sg/member/infohub/educational-resources/what-is-the-cpf-retirement-sum',
    note: 'BRS, FRS and ERS amounts for 2025 to 2027 and how savings move to the Retirement Account.',
  },
  {
    label: 'CPF Board — Earning CPF interest',
    url: 'https://www.cpf.gov.sg/member/growing-your-savings/earning-higher-returns/earning-attractive-interest',
    note: 'Ordinary Account floor of 2.5%; Special, MediSave and Retirement Account floor of 4%.',
  },
  {
    label: 'CPF Board — CPF contribution and allocation rates from 1 January 2026',
    url: 'https://www.cpf.gov.sg/employer/employer-obligations/how-much-cpf-contributions-to-pay',
    note: 'Contribution rates, allocation rates and the S$8,000 Ordinary Wage ceiling.',
  },
  {
    label: 'CPF Board — How does the CPF LIFE Escalating Plan work?',
    url: 'https://www.cpf.gov.sg/service/article/how-does-the-cpf-life-escalating-plan-work',
    note: 'Payouts rise by 2% each year. Page last updated 11 December 2026.',
  },
  {
    label: 'CPF Board — How does the CPF LIFE Basic Plan work?',
    url: 'https://www.cpf.gov.sg/service/article/how-does-the-cpf-life-basic-plan-work',
    note: 'Most Retirement Account savings pay earlier payouts; about 10% to 20% forms the CPF LIFE premium.',
  },
]);

export const PLAN_INFO = Object.freeze({
  standard: {
    label: 'Standard',
    short: 'Steady payouts for life. This is CPF’s published table.',
  },
  escalating: {
    label: 'Escalating',
    short: 'Starts about 20% lower, then rises 2% a year. Estimated here.',
  },
  basic: {
    label: 'Basic',
    short: 'Lower start and a step down at 90. Estimated here; CPF publishes no full table.',
  },
});

export const DEFAULTS = Object.freeze({
  currentAge: 35,
  retireAge: 60,
  monthlySpend: 3000,
  cash: 100000,
  oa: 50000,
  sa: 35000,
  ma: 20000,
  cpfMode: 'salary',
  salary: 5000,
  monthlyContribution: 1850,
  housingLoan: 0,
  ownsHome: 'yes',
  monthlyRent: 2500,
  payoutAge: 65,
  plan: 'standard',
});

function num(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function nonNegative(value) {
  return Math.max(0, num(value));
}

function roundTo(value, step) {
  return Math.round(value / step) * step;
}

export function roundToTen(value) {
  return roundTo(value, 10);
}

export function roundUpToTen(value) {
  if (value <= 0) return 0;
  return Math.ceil((value - 1e-7) / 10) * 10;
}

export function getContributionBand(age) {
  return CPF.contributionBands.find((band) => age <= band.upTo);
}

export function getAllocationBand(age) {
  return CPF.allocationBands.find((band) => age <= band.upTo);
}

/**
 * Total monthly CPF contribution for a Singapore Citizen or PR (3rd year
 * onwards), 2026 rates. Includes the low-wage formula for wages up to S$750.
 */
export function estimateMonthlyContribution(monthlySalary, age) {
  const salary = nonNegative(monthlySalary);
  const band = getContributionBand(age);
  let amount = 0;

  if (salary <= 50) {
    amount = 0;
  } else if (salary <= 500) {
    amount = salary * band.low;
  } else if (salary <= 750) {
    amount = 750 * band.low + (salary - 500) * band.marginal;
  } else {
    amount = Math.min(salary, CPF.owCeiling2026) * band.total;
  }

  return {
    monthly: Math.round(amount),
    rate: band.total,
    lowRate: band.low,
    capped: salary > CPF.owCeiling2026,
    wageCeiling: CPF.owCeiling2026,
  };
}

/** Full Retirement Sum for the year a member turns 55. */
export function frsForTurn55Year(year) {
  const y = Math.round(year);
  if (CPF.frsKnown[y] != null) return CPF.frsKnown[y];
  if (y > 2027) {
    return Math.round((CPF.frsKnown[2027] * Math.pow(1 + ASSUMPTIONS.frsGrowth, y - 2027)) / 100) * 100;
  }
  // Before 2015 CPF's own historical table runs back further. S$161,000 is
  // CPF's 2015 FRS and is only used as a floor for older cohorts.
  return CPF.frsKnown[2015];
}

export function frsForCurrentAge(currentAge) {
  return frsForTurn55Year(2026 + 55 - currentAge);
}

function interpPayout(ra65, values) {
  // Anchor at zero, then CPF's published (RA at 65, payout) points.
  const xs = [0, ...CPF.payoutRows.map((r) => r.ra65)];
  const ys = [0, ...values];

  if (ra65 <= 0) return 0;

  const last = xs.length - 1;
  if (ra65 >= xs[last]) {
    const slope = (ys[last] - ys[last - 1]) / (xs[last] - xs[last - 1]);
    return ys[last] + (ra65 - xs[last]) * slope;
  }

  for (let i = 1; i < xs.length; i++) {
    if (ra65 <= xs[i]) {
      const t = (ra65 - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[i - 1] + (ys[i] - ys[i - 1]) * t;
    }
  }
  return 0;
}

/**
 * CPF LIFE Standard Plan monthly payout (nominal dollars at payout start),
 * using straight-line interpolation between CPF's published rows.
 * Start ages 66 to 69 are straight-line between CPF's 65 and 70 figures.
 */
export function standardPayoutAtAge(ra65, payoutAge) {
  const age = Math.min(70, Math.max(65, num(payoutAge, 65)));
  const p65 = interpPayout(ra65, CPF.payoutRows.map((r) => r.from65));
  const p70 = interpPayout(ra65, CPF.payoutRows.map((r) => r.from70));
  const t = (age - 65) / 5;
  return roundToTen(p65 + (p70 - p65) * t);
}

/** Nominal CPF LIFE payout in a given year of age, by plan. */
export function nominalPayoutAtAge(age, cpf) {
  if (!cpf.eligible || age < cpf.payoutStartEffective) return 0;
  const { plan, standardAtStart, payoutStartEffective, monthlyNominalAtStart } = cpf;
  if (plan === 'escalating') {
    return monthlyNominalAtStart * Math.pow(1 + ASSUMPTIONS.escalatingStepUp, age - payoutStartEffective);
  }
  if (plan === 'basic') {
    return age >= ASSUMPTIONS.basicStepDownAge
      ? roundToTen(standardAtStart * ASSUMPTIONS.basicStepDownFactor)
      : monthlyNominalAtStart;
  }
  return monthlyNominalAtStart;
}

/**
 * Project CPF balances month by month to age 65 and to retirement age.
 * Contributions stop at retirement; growth continues. MediSave is tracked
 * but never counted as retirement income.
 */
export function projectCpf(raw) {
  const currentAge = Math.max(18, Math.min(70, Math.round(num(raw.currentAge, DEFAULTS.currentAge))));
  const retireAge = Math.max(currentAge, Math.min(80, Math.round(num(raw.retireAge, DEFAULTS.retireAge))));
  const payoutStartChosen = Math.max(65, Math.min(70, Math.round(num(raw.payoutAge, 65))));
  const payoutStartEffective = Math.max(payoutStartChosen, currentAge);
  const inf = ASSUMPTIONS.inflation;

  const contributionInfo = raw.cpfMode === 'contribution'
    ? { monthly: Math.round(nonNegative(raw.monthlyContribution)), rate: getContributionBand(currentAge).total, capped: false }
    : estimateMonthlyContribution(raw.salary, currentAge);

  const contributionNow = contributionInfo.monthly;
  const frs55 = frsForCurrentAge(currentAge);
  const turn55Year = 2026 + 55 - currentAge;

  let oa = nonNegative(raw.oa);
  let sa = currentAge >= 55 ? 0 : nonNegative(raw.sa);
  let ma = nonNegative(raw.ma);
  let ra = currentAge >= 55 ? nonNegative(raw.sa) : 0;
  const startingRa = ra;

  let already55 = currentAge >= 55;
  const snapshots = {};
  const takeSnapshot = (age) => {
    if (snapshots[age] == null) snapshots[age] = { oa, sa, ra, ma };
  };

  if (currentAge === 55 || currentAge === 65 || currentAge === retireAge) {
    takeSnapshot(currentAge);
  }

  const simEndAge = Math.max(65, currentAge, retireAge);

  for (let age = currentAge; age < simEndAge; age++) {
    if (!already55 && age >= 55) {
      // At 55, Special Account savings then Ordinary Account savings move to
      // the Retirement Account, up to the cohort Full Retirement Sum.
      const total = oa + sa;
      const room = Math.max(0, frs55 - ra);
      const moved = Math.min(total, room);
      ra += moved;
      oa = Math.max(0, total - moved);
      sa = 0;
      already55 = true;
    }

    if (age === 55 || age === 65 || age === retireAge) takeSnapshot(age);

    const is55Plus = age >= 55;
    const allocation = getAllocationBand(age);
    const monthlyContribution = age < retireAge
      ? contributionNow * Math.pow(1 + ASSUMPTIONS.wageGrowth, age - currentAge)
      : 0;
    const oaShare = allocation.oa;
    const retShare = is55Plus ? allocation.ra : allocation.sa;
    const maShare = allocation.ma;

    for (let month = 0; month < 12; month++) {
      oa *= 1 + ASSUMPTIONS.cpfOaRate / 12;
      if (is55Plus) {
        ra *= 1 + ASSUMPTIONS.cpfRaRate / 12;
      } else {
        sa *= 1 + ASSUMPTIONS.cpfSaRate / 12;
      }
      ma *= 1 + ASSUMPTIONS.cpfMaRate / 12;

      if (monthlyContribution > 0) {
        oa += monthlyContribution * oaShare;
        ma += monthlyContribution * maShare;
        const retAdd = monthlyContribution * retShare;
        if (is55Plus) {
          const room = Math.max(0, frs55 - ra);
          const addToRa = Math.min(retAdd, room);
          ra += addToRa;
          oa += retAdd - addToRa;
        } else {
          sa += retAdd;
        }
      }
    }

    // Age 55 is captured at the start of that year, after the transfer to RA.
    if ((age + 1 === 65 || age + 1 === retireAge) && age + 1 !== 55) takeSnapshot(age + 1);
  }

  const at55 = currentAge <= 55 ? snapshots[55] : null;
  let at65;
  if (currentAge > 65) {
    // Work back to an age-65 equivalent so CPF's payout table can be used.
    at65 = { oa: null, sa: 0, ra: startingRa / Math.pow(1 + ASSUMPTIONS.cpfRaRate, currentAge - 65), ma: null };
  } else {
    at65 = snapshots[65] || { oa, sa, ra, ma };
  }

  const ra65 = at65.ra;
  const atRetirement = retireAge >= 55 ? snapshots[retireAge] : null;
  const oaAtRetirementNominal = atRetirement ? atRetirement.oa : null;
  const oaAt55Nominal = at55 ? at55.oa : null;

  // CPF LIFE inclusion is tested on retirement savings when payouts start.
  const raAtPayoutStart = currentAge < 65
    ? ra65 * Math.pow(1 + ASSUMPTIONS.cpfRaRate, payoutStartEffective - 65)
    : startingRa * Math.pow(1 + ASSUMPTIONS.cpfRaRate, payoutStartEffective - currentAge);

  const eligible = raAtPayoutStart >= ASSUMPTIONS.cpfLifeInclusionMin;
  const standardAtStart = eligible ? standardPayoutAtAge(ra65, payoutStartEffective) : 0;
  const plan = PLAN_INFO[raw.plan] ? raw.plan : 'standard';
  const initialFactor = plan === 'escalating'
    ? ASSUMPTIONS.planFactors.escalating
    : plan === 'basic'
      ? ASSUMPTIONS.planFactors.basic
      : 1;
  const monthlyNominalAtStart = eligible ? roundToTen(standardAtStart * initialFactor) : 0;

  return {
    currentAge,
    retireAge,
    turn55Year,
    frs55,
    contributionInfo,
    contributionNow,
    raAt55: currentAge <= 55 ? (at55 ? at55.ra : ra) : null,
    at55: at55 ? { ...at55 } : null,
    at65: { ...at65 },
    atRetirement: atRetirement ? { ...atRetirement } : null,
    oaAt55Nominal,
    oaAtRetirementNominal,
    ra65,
    payoutStartChosen,
    payoutStartEffective,
    raAtPayoutStart,
    eligible,
    minRa: ASSUMPTIONS.cpfLifeInclusionMin,
    plan,
    standardAtStart,
    monthlyNominalAtStart,
  };
}

export function normalizeInputs(raw = {}) {
  const currentAge = Math.max(18, Math.min(70, Math.round(num(raw.currentAge, DEFAULTS.currentAge))));
  const retireAge = Math.max(currentAge, Math.min(80, Math.round(num(raw.retireAge, DEFAULTS.retireAge))));
  const payoutAge = Math.max(65, Math.min(70, Math.round(num(raw.payoutAge, DEFAULTS.payoutAge))));
  const plan = PLAN_INFO[raw.plan] ? raw.plan : DEFAULTS.plan;
  const ownsHome = raw.ownsHome === true || raw.ownsHome === 'yes' || raw.ownsHome === 'true';
  return {
    currentAge,
    retireAge,
    monthlySpend: nonNegative(raw.monthlySpend ?? DEFAULTS.monthlySpend),
    cash: nonNegative(raw.cash),
    oa: nonNegative(raw.oa),
    sa: nonNegative(raw.sa),
    ma: nonNegative(raw.ma),
    cpfMode: raw.cpfMode === 'contribution' ? 'contribution' : 'salary',
    salary: nonNegative(raw.salary ?? DEFAULTS.salary),
    monthlyContribution: nonNegative(raw.monthlyContribution ?? DEFAULTS.monthlyContribution),
    housingLoan: nonNegative(raw.housingLoan),
    ownsHome,
    monthlyRent: ownsHome ? 0 : nonNegative(raw.monthlyRent ?? DEFAULTS.monthlyRent),
    payoutAge,
    plan,
  };
}

/**
 * Run the full retirement check.
 */
export function calculate(rawInputs = {}) {
  const input = normalizeInputs(rawInputs);
  const {
    currentAge, retireAge, monthlySpend, cash, housingLoan, ownsHome,
    monthlyRent, payoutAge, plan,
  } = input;

  const cpf = projectCpf(input);
  const inf = ASSUMPTIONS.inflation;
  const realReturn = (1 + ASSUMPTIONS.cashReturn) / (1 + inf) - 1;
  const monthlyRealReturn = Math.pow(1 + realReturn, 1 / 12) - 1;
  const yearsToRetirement = retireAge - currentAge;

  const cpfRealAtAge = (age) => {
    if (age < cpf.payoutStartEffective) return 0;
    return nominalPayoutAtAge(age, cpf) / Math.pow(1 + inf, age - currentAge);
  };

  // ---- Cash pot at retirement (today's dollars) -------------------------
  const cashGrownReal = cash * Math.pow(1 + realReturn, yearsToRetirement);
  const loanAtRetirementReal = housingLoan;

  let oaAtRetirementReal = 0;
  let oaAt55ExtraReal = 0;
  if (retireAge >= 55) {
    oaAtRetirementReal = (cpf.oaAtRetirementNominal || 0) / Math.pow(1 + inf, retireAge - currentAge);
  } else {
    oaAt55ExtraReal = (cpf.oaAt55Nominal || 0) / Math.pow(1 + inf, 55 - currentAge);
  }

  // If CPF LIFE starts before you retire, those payouts are saved as cash.
  let preRetirementPayoutsReal = 0;
  if (cpf.eligible && cpf.payoutStartEffective < retireAge) {
    for (let age = cpf.payoutStartEffective; age < retireAge; age++) {
      const annualReal = 12 * cpfRealAtAge(age);
      preRetirementPayoutsReal += annualReal * Math.pow(1 + realReturn, retireAge - age - 1);
    }
  }

  const cashPotAtRetirement = cashGrownReal - loanAtRetirementReal +
    oaAtRetirementReal + preRetirementPayoutsReal;

  // ---- Year-by-year cash flow, retirement age to 95 ---------------------
  const needReal = monthlySpend + (ownsHome ? 0 : monthlyRent);
  const annualNeed = needReal * 12;
  const chart = [];
  let balance = cashPotAtRetirement;
  let requiredCapital = Math.max(0, -balance);
  let firstNegativeAge = balance < -0.5 ? retireAge : null;

  for (let age = retireAge; age <= LIFETIME_AGE; age++) {
    if (retireAge < 55 && age === 55) {
      // OA savings above the retirement sum become accessible from age 55.
      balance += oaAt55ExtraReal;
    }

    const cpfIncomeAnnual = (cpf.eligible && age >= cpf.payoutStartEffective)
      ? 12 * cpfRealAtAge(age)
      : 0;
    const withdrawal = annualNeed - cpfIncomeAnnual;
    balance = balance * (1 + realReturn) - withdrawal;

    const t = age - retireAge + 1;
    const neededForThisYear = -balance / Math.pow(1 + realReturn, t);
    if (neededForThisYear > requiredCapital) requiredCapital = neededForThisYear;
    if (firstNegativeAge == null && balance < -0.5) firstNegativeAge = age;

    chart.push({
      age,
      balance,
      cpfIncome: cpfIncomeAnnual,
      withdrawal,
    });
  }

  const onTrack = requiredCapital < 1;
  const safeRequiredCapital = onTrack ? 0 : requiredCapital;

  // Monthly extra saving in today's dollars, from now to retirement.
  let extraMonthlyRaw = 0;
  let extraMonthly = 0;
  let extraToday = 0;
  if (!onTrack) {
    if (yearsToRetirement > 0) {
      const months = yearsToRetirement * 12;
      const annuityFactor = Math.abs(monthlyRealReturn) < 1e-12
        ? months
        : (Math.pow(1 + monthlyRealReturn, months) - 1) / monthlyRealReturn;
      extraMonthlyRaw = safeRequiredCapital / annuityFactor;
      extraMonthly = Math.max(10, roundUpToTen(extraMonthlyRaw));
    } else {
      extraToday = Math.max(10, roundUpToTen(safeRequiredCapital));
    }
  }

  const finalBalance = chart[chart.length - 1].balance;
  const cashLeftAt95 = onTrack ? Math.max(0, finalBalance) : 0;
  const runOutAge = onTrack ? null : (firstNegativeAge ?? retireAge);

  // ---- The gap once both retired and receiving CPF LIFE ----------------
  const ongoingGapAge = cpf.eligible ? Math.max(retireAge, cpf.payoutStartEffective) : retireAge;
  const cpfRealAtGapRaw = (cpf.eligible && ongoingGapAge <= LIFETIME_AGE) ? cpfRealAtAge(ongoingGapAge) : 0;
  const cpfRealAtGap = Math.max(0, roundToTen(cpfRealAtGapRaw));
  const monthlyGap = Math.round((needReal - cpfRealAtGap) / 10) * 10;
  const bridgeYears = cpf.eligible && cpf.payoutStartEffective > retireAge
    ? cpf.payoutStartEffective - retireAge
    : 0;
  const bridgeYearAges = bridgeYears > 0
    ? { from: retireAge, to: cpf.payoutStartEffective - 1 }
    : null;

  return {
    asOf: AS_OF,
    assumptions: {
      ...ASSUMPTIONS,
      realCashReturn: realReturn,
      frsGrowth: ASSUMPTIONS.frsGrowth,
    },
    inputs: input,
    cpf: {
      ...cpf,
      monthlyTodayAtGapStart: cpfRealAtGap,
      cpfRealAtGapStartRaw: cpfRealAtGapRaw,
    },
    cash: {
      cashToday: cash,
      cashGrownReal,
      loanAtRetirementReal,
      oaAtRetirementReal,
      oaAt55ExtraReal,
      preRetirementPayoutsReal,
      cashPotAtRetirement,
      totalCpfIncludedReal: oaAtRetirementReal + oaAt55ExtraReal + preRetirementPayoutsReal,
    },
    income: {
      monthlySpend,
      monthlyRent: ownsHome ? 0 : monthlyRent,
      needReal,
      cpfNominalAtStart: cpf.monthlyNominalAtStart,
      cpfRealAtGapStart: cpfRealAtGap,
      ongoingGapAge,
      monthlyGap,
      gapDirection: monthlyGap > 0 ? 'gap' : monthlyGap < 0 ? 'surplus' : 'none',
      bridgeYears,
      bridgeYearAges,
      bridgeMonthlyNeed: bridgeYears > 0 ? needReal : 0,
      cpfLifeTodayAtPayoutStart: Math.max(0, roundToTen(cpfRealAtAge(cpf.payoutStartEffective))),
    },
    result: {
      onTrack,
      verdict: onTrack ? 'yes' : 'not-yet',
      requiredCapital: safeRequiredCapital,
      extraMonthlyRaw,
      extraMonthly,
      extraToday,
      cashPotAtRetirement,
      cashLeftAt95,
      runOutAge,
      yearsToRetirement,
    },
    chart,
  };
}

// ---- Formatting helpers (shared by the app and tests) -------------------

const number0 = new Intl.NumberFormat('en-SG', { maximumFractionDigits: 0 });

export function money(value, { sign = false } = {}) {
  const n = Math.round(num(value));
  const abs = `S$${number0.format(Math.abs(n))}`;
  if (n < 0) return `-${abs}`;
  if (sign && n > 0) return `+${abs}`;
  return abs;
}

export function moneyExact(value, { sign = false } = {}) {
  const n = Math.round(num(value));
  const abs = `S$${number0.format(Math.abs(n))}`;
  if (n < 0) return `-${abs}`;
  if (sign && n > 0) return `+${abs}`;
  return abs;
}

export function compactMoney(value) {
  const n = Math.round(num(value));
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}S$${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}m`;
  if (abs >= 1_000) return `${sign}S$${Math.round(abs / 1_000)}k`;
  return `${sign}S$${abs}`;
}

export function sentenceMoney(value) {
  return money(value).replace('S$', 'S$');
}
