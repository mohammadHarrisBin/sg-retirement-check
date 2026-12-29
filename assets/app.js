import {
  calculate,
  DEFAULTS,
  PLAN_INFO,
  CPF,
  estimateMonthlyContribution,
  getAllocationBand,
  money,
  compactMoney,
} from '../src/calc.js';

const $ = (id) => document.getElementById(id);
const form = $('calc-form');

const CONTROL_IDS = [
  'currentAge', 'retireAge', 'monthlySpend', 'payoutAge',
  'cash', 'oa', 'sa', 'ma', 'housingLoan', 'monthlyRent',
  'salary', 'monthlyContribution',
];

let currentResult = null;
let activeChartIndex = null;

/* ---------- Reading and syncing the form ---------- */

function readNumber(id, { required = false, fallback = 0 } = {}) {
  const el = $(id);
  if (!el) return fallback;
  const raw = String(el.value).trim();
  if (raw === '') return required ? null : fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return required ? null : fallback;
  return n;
}

function checkedValue(name, fallback) {
  const el = form.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : fallback;
}

function readInputs() {
  const currentAge = readNumber('currentAge', { required: true });
  const retireAge = readNumber('retireAge', { required: true });
  const monthlySpend = readNumber('monthlySpend', { required: true });
  if (currentAge == null || retireAge == null || monthlySpend == null) return null;

  return {
    currentAge,
    retireAge,
    monthlySpend,
    payoutAge: readNumber('payoutAge', { fallback: 65 }),
    plan: checkedValue('plan', 'standard'),
    cash: readNumber('cash'),
    oa: readNumber('oa'),
    sa: readNumber('sa'),
    ma: readNumber('ma'),
    housingLoan: readNumber('housingLoan'),
    ownsHome: checkedValue('ownsHome', 'yes'),
    monthlyRent: readNumber('monthlyRent', { fallback: DEFAULTS.monthlyRent }),
    cpfMode: checkedValue('cpfMode', 'salary'),
    salary: readNumber('salary'),
    monthlyContribution: readNumber('monthlyContribution'),
  };
}

function percent(value) {
  return `${(value * 100).toLocaleString('en-SG', { maximumFractionDigits: 1 })}%`;
}

function updateDynamicFields() {
  const ageValue = readNumber('currentAge', { required: true });
  const age = ageValue == null ? DEFAULTS.currentAge : Math.round(ageValue);
  const is55Plus = age >= 55;

  $('sa-label').textContent = is55Plus ? 'CPF Retirement Account (RA)' : 'CPF Special Account (SA)';
  $('sa-hint').textContent = is55Plus
    ? 'You are 55 or older, so enter your Retirement Account (RA) balance here.'
    : 'At 55, your SA and OA move into a Retirement Account, up to the Full Retirement Sum.';

  const mode = checkedValue('cpfMode', 'salary');
  $('salary-field').hidden = mode !== 'salary';
  $('contribution-field').hidden = mode !== 'contribution';

  const ownsHome = checkedValue('ownsHome', 'yes');
  $('rent-field').hidden = ownsHome === 'yes';

  const plan = checkedValue('plan', 'standard');
  $('plan-note').textContent = PLAN_INFO[plan]?.short || PLAN_INFO.standard.short;

  updateHints(age);
}

function updateHints(age) {
  const salary = readNumber('salary') ?? 0;
  const est = estimateMonthlyContribution(salary, age);
  const salaryHint = $('salary-hint');
  if (salary <= 0) {
    salaryHint.textContent = 'Enter a monthly salary, or switch to “I know my CPF”.';
  } else {
    salaryHint.textContent = `At ${money(salary)}, about ${money(est.monthly)} a month in total CPF (${percent(est.rate)} for 2026${est.capped ? '; wage capped at S$8,000' : ''}).`;
  }

  const contribution = readNumber('monthlyContribution') ?? 0;
  const alloc = getAllocationBand(age);
  const retShare = age >= 55 ? alloc.ra : alloc.sa;
  const retName = age >= 55 ? 'RA' : 'SA';
  const contributionHint = $('contribution-hint');
  if (contribution <= 0) {
    contributionHint.textContent = 'Enter the total your employer and you pay each month.';
  } else {
    contributionHint.textContent = `Of ${money(contribution)}: about ${money(contribution * alloc.oa)} to OA, ${money(contribution * retShare)} to ${retName}, ${money(contribution * alloc.ma)} to MediSave.`;
  }
}

function updateAgeRules() {
  const age = readNumber('currentAge', { required: true });
  const retireEl = $('retireAge');
  if (age == null) return;
  const rounded = Math.max(18, Math.min(70, Math.round(age)));
  retireEl.min = String(Math.max(30, rounded));

  const retire = readNumber('retireAge', { required: true });
  if (retire != null && retire < rounded) {
    retireEl.value = String(rounded);
  }
}

function markRequiredFields() {
  for (const id of ['currentAge', 'retireAge', 'monthlySpend']) {
    const el = $(id);
    if (!el) continue;
    const empty = String(el.value).trim() === '';
    if (empty) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }
}

function onFormChange(event) {
  if (event.target && event.target.id === 'currentAge') {
    // Only bump retirement age when the new age is a complete, valid value.
    const age = readNumber('currentAge', { required: true });
    if (age != null) {
      const rounded = Math.max(18, Math.min(70, Math.round(age)));
      $('retireAge').min = String(Math.max(30, rounded));
      const retire = readNumber('retireAge', { required: true });
      if (retire != null && retire < rounded) $('retireAge').value = String(rounded);
    }
  }

  if (event.target && event.target.id === 'retireAge' && event.type === 'change') {
    const age = readNumber('currentAge', { required: true });
    const retire = readNumber('retireAge', { required: true });
    if (age != null && retire != null && retire < age) $('retireAge').value = String(Math.round(age));
  }

  markRequiredFields();
  updateDynamicFields();
  render();
}

function setRadio(name, value) {
  const el = form.querySelector(`input[name="${name}"][value="${value}"]`);
  if (el) el.checked = true;
}

function setNumber(id, value) {
  const el = $(id);
  if (el) el.value = String(value);
}

function resetToDefaults() {
  setNumber('currentAge', DEFAULTS.currentAge);
  setNumber('retireAge', DEFAULTS.retireAge);
  setNumber('monthlySpend', DEFAULTS.monthlySpend);
  setNumber('payoutAge', DEFAULTS.payoutAge);
  setRadio('plan', DEFAULTS.plan);
  setNumber('cash', DEFAULTS.cash);
  setNumber('oa', DEFAULTS.oa);
  setNumber('sa', DEFAULTS.sa);
  setNumber('ma', DEFAULTS.ma);
  setNumber('housingLoan', DEFAULTS.housingLoan);
  setRadio('ownsHome', DEFAULTS.ownsHome);
  setNumber('monthlyRent', DEFAULTS.monthlyRent);
  setRadio('cpfMode', DEFAULTS.cpfMode);
  setNumber('salary', DEFAULTS.salary);
  setNumber('monthlyContribution', DEFAULTS.monthlyContribution);
  $('retireAge').min = String(Math.max(30, DEFAULTS.currentAge));
  markRequiredFields();
  updateDynamicFields();
  render();
}

/* ---------- Verdict, stats and working ---------- */

function runOutLabel(r) {
  const { result, inputs } = r;
  if (result.runOutAge === inputs.retireAge && result.cashPotAtRetirement < 0) {
    return `Short from age ${result.runOutAge}`;
  }
  return `Runs out at ${result.runOutAge}`;
}

function runOutPhrase(r) {
  const { result, inputs } = r;
  if (result.runOutAge === inputs.retireAge && result.cashPotAtRetirement < 0) {
    return `your cash is already short at ${result.runOutAge}`;
  }
  return `your cash runs out at ${result.runOutAge}`;
}

function paintVerdict(r) {
  const { result, cpf, income, inputs } = r;
  const card = $('verdict-card');
  card.classList.toggle('is-yes', result.onTrack);
  card.classList.toggle('is-not-yet', !result.onTrack);

  const retireNow = result.yearsToRetirement === 0;
  const extraNote = cpf.eligible
    ? ''
    : ' CPF LIFE is not counted because the projected Retirement Account is below S$60,000 at payout start.';

  if (result.onTrack) {
    $('verdict-word').textContent = 'Yes.';
    $('verdict-lead').innerHTML = retireNow
      ? `<strong>${money(0)}</strong> more needed to retire now.`
      : `<strong>${money(0)}</strong> more a month needed to retire at ${inputs.retireAge}.`;
    $('verdict-note').textContent = `On these assumptions, your cash lasts to 95. You would have ${money(result.cashLeftAt95)} left at 95, in today’s dollars.${extraNote}`;
    $('result-status').textContent = retireNow
      ? 'Yes. You are on track to retire now. No extra saving is needed on these assumptions.'
      : `Yes. You are on track to retire at ${inputs.retireAge}. No extra saving is needed on these assumptions.`;
  } else {
    $('verdict-word').textContent = 'Not yet.';
    if (retireNow) {
      $('verdict-lead').innerHTML = `You need <strong>${money(result.extraToday)}</strong> today to retire now.`;
      $('verdict-note').textContent = `On these assumptions, ${runOutPhrase(r)}. That lump sum, saved today, would make your money last to 95.${extraNote}`;
      $('result-status').textContent = `Not yet. You need ${money(result.extraToday)} today to retire now.`;
    } else {
      $('verdict-lead').innerHTML = `Save <strong>${money(result.extraMonthly)}</strong> more a month to retire at ${inputs.retireAge}.`;
      $('verdict-note').textContent = `On these assumptions, you are ${money(result.requiredCapital)} short at ${inputs.retireAge} and ${runOutPhrase(r)}. Save ${money(result.extraMonthly)} more each month and it lasts to 95.${extraNote}`;
      $('result-status').textContent = `Not yet. Save ${money(result.extraMonthly)} more a month to retire at ${inputs.retireAge}.`;
    }
  }
}

function paintStats(r) {
  const { result, cpf, income, inputs } = r;
  const R = inputs.retireAge;
  const rent = income.monthlyRent;

  // Gap or surplus once both retired and receiving CPF LIFE.
  const gapLabel = $('stat-gap-label');
  const gapValue = $('stat-gap-value');
  const gapNote = $('stat-gap-note');
  gapValue.className = 'stat-value';
  if (!cpf.eligible) {
    gapLabel.textContent = `Monthly gap at ${R}`;
    gapValue.textContent = money(Math.max(0, income.needReal));
    if (income.needReal > 0) gapValue.classList.add('is-gap');
    gapNote.textContent = 'No CPF LIFE counted. Spending plus rent, in today’s dollars.';
  } else if (income.monthlyGap > 0) {
    gapLabel.textContent = `Monthly gap from ${income.ongoingGapAge}`;
    gapValue.textContent = money(income.monthlyGap);
    gapValue.classList.add('is-gap');
    gapNote.textContent = `Spending${rent > 0 ? ' plus rent' : ''} minus CPF LIFE, in today’s dollars.`;
  } else if (income.monthlyGap < 0) {
    gapLabel.textContent = `Monthly surplus from ${income.ongoingGapAge}`;
    gapValue.textContent = money(Math.abs(income.monthlyGap));
    gapValue.classList.add('is-yes');
    gapNote.textContent = 'CPF LIFE covers your spending. The rest goes to cash.';
  } else {
    gapLabel.textContent = `Monthly gap from ${income.ongoingGapAge}`;
    gapValue.textContent = money(0);
    gapNote.textContent = 'CPF LIFE matches your spending exactly.';
  }

  // Cash pot at retirement.
  const potValue = $('stat-pot-value');
  $('stat-pot-label').textContent = `Cash pot at ${R}`;
  potValue.textContent = money(result.cashPotAtRetirement);
  potValue.className = 'stat-value';
  if (result.cashPotAtRetirement < 0) {
    potValue.classList.add('is-gap');
    $('stat-pot-note').textContent = 'After loan. The loan is larger than your projected cash.';
  } else if (R < 55 && r.cash.oaAt55ExtraReal > 0.5) {
    $('stat-pot-note').textContent = 'At retirement, after inflation and loan. CPF OA is added from 55.';
  } else {
    $('stat-pot-note').textContent = 'After inflation, CPF OA and your housing loan.';
  }

  // CPF LIFE payout.
  const cpfLabel = $('stat-cpf-label');
  const cpfValue = $('stat-cpf-value');
  const cpfNote = $('stat-cpf-note');
  cpfLabel.textContent = cpf.eligible ? `CPF LIFE from ${cpf.payoutStartEffective}` : 'CPF LIFE (not counted)';
  cpfValue.className = 'stat-value';
  const payoutYear = 2026 + (cpf.payoutStartEffective - inputs.currentAge);
  if (!cpf.eligible) {
    cpfValue.textContent = money(0);
    cpfValue.classList.add('is-gap');
    cpfNote.textContent = `RA at ${cpf.payoutStartEffective} is below CPF LIFE’s ${money(cpf.minRa)} auto-inclusion threshold.`;
  } else {
    cpfValue.innerHTML = `${money(cpf.monthlyNominalAtStart)}<span class="per">/mo</span>`;
    const planText = cpf.plan === 'standard' ? 'Standard plan' : `${PLAN_INFO[cpf.plan].label} plan (estimate)`;
    const effectiveNote = cpf.payoutStartEffective !== cpf.payoutStartChosen
      ? ` You are already past ${cpf.payoutStartChosen}, so payouts are assumed to start now.`
      : '';
    cpfNote.textContent = `${planText} · in ${payoutYear} dollars · ${money(income.cpfLifeTodayAtPayoutStart)} today.${effectiveNote}`;
  }
}

/* ---------- Chart ---------- */

function niceCeil(value) {
  if (!(value > 0)) return 1000;
  const exponent = Math.floor(Math.log10(value));
  const base = Math.pow(10, exponent);
  const fraction = value / base;
  let nice;
  if (fraction <= 1) nice = 1;
  else if (fraction <= 2) nice = 2;
  else if (fraction <= 2.5) nice = 2.5;
  else if (fraction <= 5) nice = 5;
  else nice = 10;
  return nice * base;
}

function chartSummary(r) {
  if (r.result.onTrack) return `${money(r.result.cashLeftAt95)} left at 95`;
  return runOutLabel(r);
}

function defaultChartReadout(r) {
  if (r.result.onTrack) return `At 95: ${money(result(r).cashLeftAt95)} left.`;
  return `${runOutLabel(r)}.`;
}

function buildChartSvg(r, compact = false) {
  const W = compact ? 380 : 720;
  const H = compact ? 270 : 300;
  const left = compact ? 50 : 62;
  const right = compact ? 8 : 12;
  const top = compact ? 28 : 26;
  const bottom = compact ? 36 : 36;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const baseline = top + plotH;
  const points = r.chart;
  const n = points.length;
  const slot = plotW / n;
  const barW = Math.max(3, Math.min(compact ? 13 : 20, slot * 0.64));
  const maxBalance = Math.max(0, ...points.map((p) => p.balance));
  const yMax = niceCeil(Math.max(maxBalance * 1.08, 1000));

  const gridLines = [];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const y = baseline - plotH * t;
    gridLines.push(
      `<line class="${i === 0 ? 'axis-line' : 'grid-line'}" x1="${left}" y1="${y.toFixed(2)}" x2="${W - right}" y2="${y.toFixed(2)}"></line>`,
      `<text class="axis-label" x="${left - 9}" y="${(y + 4).toFixed(2)}" text-anchor="end">${compactMoney(yMax * t)}</text>`,
    );
  }

  const bars = [];
  points.forEach((point, index) => {
    if (point.balance <= 0) return;
    const h = Math.max(1.5, (point.balance / yMax) * plotH);
    const x = left + index * slot + (slot - barW) / 2;
    const y = baseline - h;
    const rx = Math.min(2.5, barW / 2);
    bars.push(
      `<rect class="bar" data-index="${index}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${h.toFixed(2)}" rx="${rx.toFixed(2)}"><title>Age ${point.age}: ${point.balance < 0 ? 'S$0 left' : `${money(point.balance)} left`}</title></rect>`,
    );
  });

  const R = r.inputs.retireAge;
  const candidates = [...new Set([R, 70, 75, 80, 85, 90, 95])]
    .filter((age) => age >= R && age <= 95)
    .sort((a, b) => a - b);
  const ticks = [];
  for (const age of candidates) {
    if (ticks.length === 0) {
      ticks.push(age);
    } else {
      const gap = age - ticks[ticks.length - 1];
      if (gap >= 4 || (age === 95 && gap >= 2)) ticks.push(age);
    }
  }

  const xLabels = ticks.map((age) => {
    const x = Math.min(W - right - 2, left + (age - R + 0.5) * slot);
    return `<text class="axis-label" x="${x.toFixed(2)}" y="${H - 10}" text-anchor="middle">${age}</text>`;
  });

  let runout = '';
  if (!r.result.onTrack && r.result.runOutAge != null) {
    const idx = Math.min(n - 1, Math.max(0, r.result.runOutAge - R));
    const x = left + (idx + 0.5) * slot;
    const labelX = Math.min(W - right - 34, Math.max(left + 34, x));
    runout = `<line class="runout-line" x1="${x.toFixed(2)}" y1="${top - 4}" x2="${x.toFixed(2)}" y2="${baseline}"></line>` +
      `<text class="runout-label" x="${labelX.toFixed(2)}" y="${top - 12}" text-anchor="middle">${r.result.runOutAge === R && r.result.cashPotAtRetirement < 0 ? `Short at ${R}` : `Runs out at ${r.result.runOutAge}`}</text>`;
  }

  return `${gridLines.join('')}${bars.join('')}${xLabels.join('')}${runout}`;
}

function paintChart(r) {
  const summary = $('chart-summary');
  summary.textContent = chartSummary(r);
  summary.classList.toggle('is-gap', !r.result.onTrack);
  summary.classList.toggle('is-yes', r.result.onTrack);

  const svg = $('chart-svg');
  const compact = window.matchMedia('(max-width: 640px)').matches;
  svg.classList.toggle('is-compact', compact);
  svg.setAttribute('viewBox', compact ? '0 0 380 270' : '0 0 720 300');
  svg.innerHTML = buildChartSvg(r, compact);
  svg.setAttribute(
    'aria-label',
    `Money left each year from age ${r.inputs.retireAge} to 95, in today’s dollars. ${chartSummary(r)}.`,
  );

  activeChartIndex = null;
  $('chart-readout').textContent = defaultChartReadout(r);
}

function setActiveBar(index) {
  const svg = $('chart-svg');
  svg.querySelectorAll('.bar.is-active').forEach((bar) => bar.classList.remove('is-active'));
  if (index == null || !currentResult) return;
  const bar = svg.querySelector(`.bar[data-index="${index}"]`);
  if (bar) bar.classList.add('is-active');
  const point = currentResult.chart[index];
  if (point) {
    $('chart-readout').textContent = point.balance < 0
      ? `Age ${point.age}: S$0 left. Cash is gone.`
      : `Age ${point.age}: ${money(point.balance)} left.`;
  }
}

function handleChartPointer(event) {
  const target = event.target && event.target.closest ? event.target.closest('[data-index]') : null;
  if (!target) return;
  const index = Number(target.getAttribute('data-index'));
  if (!Number.isFinite(index)) return;
  activeChartIndex = index;
  setActiveBar(index);
}

function clearChartHighlight() {
  activeChartIndex = null;
  setActiveBar(null);
  if (currentResult) $('chart-readout').textContent = defaultChartReadout(currentResult);
}

/* ---------- Working table ---------- */

function tableRow(label, value, { hint = '', cls = '', unit = '', total = false } = {}) {
  const trClass = total ? ' class="total-row"' : '';
  const hintHtml = hint ? `<span class="hint">${hint}</span>` : '';
  const unitHtml = unit ? `<span class="unit">${unit}</span>` : '';
  return `<tr${trClass}><th scope="row" class="row-label">${label}${hintHtml}</th><td class="row-value ${cls}">${value}${unitHtml}</td></tr>`;
}

function groupRow(label) {
  return `<tr class="group-row"><th colspan="2" scope="colgroup">${label}</th></tr>`;
}

function paintWorking(r) {
  const { cpf, cash, income, result, inputs } = r;
  const R = inputs.retireAge;
  const rows = [];

  rows.push(groupRow('Cash at retirement · today’s dollars'));
  rows.push(tableRow('Cash and investments today', money(cash.cashToday)));
  rows.push(tableRow(
    `Growth after inflation to ${R}`,
    money(cash.cashGrownReal - cash.cashToday, { sign: true }),
    { hint: `${percent(r.assumptions.realCashReturn)} a year after 2% inflation.` },
  ));

  if (R >= 55) {
    if (cash.oaAtRetirementReal > 0.5) {
      const already55 = cpf.currentAge >= 55;
      rows.push(tableRow(
        already55
          ? (R === cpf.currentAge ? 'CPF Ordinary Account today' : 'CPF Ordinary Account at retirement')
          : 'CPF OA above the retirement sum',
        money(cash.oaAtRetirementReal, { sign: true }),
        { hint: already55 ? 'Available from 55. Counted as cash.' : 'Available from 55. Counted at retirement.' },
      ));
    }
  } else if (cash.oaAt55ExtraReal > 0.5) {
    rows.push(tableRow(
      'CPF OA above the retirement sum',
      money(cash.oaAt55ExtraReal),
      { hint: 'Available from 55. Added to your cash in that year.' },
    ));
  }

  if (cash.preRetirementPayoutsReal > 0.5) {
    rows.push(tableRow(
      'CPF LIFE received before retirement',
      money(cash.preRetirementPayoutsReal, { sign: true }),
      { hint: `Payouts from ${cpf.payoutStartEffective} to ${R - 1}, saved as cash.` },
    ));
  }

  if (cash.loanAtRetirementReal > 0.5) {
    rows.push(tableRow(
      'Less housing loan at retirement',
      money(-cash.loanAtRetirementReal),
      { hint: 'Cleared at retirement, in today’s dollars.', cls: 'is-gap' },
    ));
  }

  rows.push(tableRow(
    `Cash pot at ${R}`,
    money(result.cashPotAtRetirement),
    {
      hint: R < 55 && cash.oaAt55ExtraReal > 0.5
        ? 'Before CPF OA is added at 55.'
        : 'Today’s dollars, after the housing loan.',
      cls: result.cashPotAtRetirement < 0 ? 'is-gap' : '',
      total: true,
    },
  ));

  rows.push(groupRow('CPF LIFE · nominal dollars until stated'));
  const contributionHint = inputs.cpfMode === 'salary'
    ? `From ${money(inputs.salary)} salary at ${percent(cpf.contributionInfo.rate)} total (2026)${cpf.contributionInfo.capped ? '; wage capped at S$8,000' : ''}.`
    : 'Total employee and employer contribution.';
  rows.push(tableRow('Monthly CPF contribution used', money(cpf.contributionNow), { hint: contributionHint, unit: '/mo' }));

  const frsHint = CPF.frsKnown[cpf.turn55Year] != null
    ? 'CPF’s published figure for that year.'
    : cpf.turn55Year > 2027
      ? 'Assumes 3.5% growth a year from 2027.'
      : 'Before 2015. CPF’s 2015 figure used as a floor.';
  rows.push(tableRow(
    `Full Retirement Sum in ${cpf.turn55Year}`,
    money(cpf.frs55),
    { hint: frsHint },
  ));

  if (cpf.currentAge < 55) {
    rows.push(tableRow(
      'Projected Retirement Account at 55',
      money(cpf.raAt55),
      { hint: 'SA then OA, up to the Full Retirement Sum.' },
    ));
  } else if (cpf.currentAge === 55) {
    rows.push(tableRow(
      'Retirement Account today',
      money(cpf.raAt55),
      { hint: 'Your RA balance at 55.' },
    ));
  }

  rows.push(tableRow(
    'Projected Retirement Account at 65',
    money(cpf.ra65),
    { hint: cpf.currentAge > 65 ? 'Worked back from your RA today at 4% a year.' : 'Grown at 4% a year, after contributions stop.' },
  ));

  const planName = PLAN_INFO[cpf.plan].label + (cpf.plan === 'standard' ? '' : ' (estimate)');
  rows.push(tableRow(
    'CPF LIFE plan',
    planName,
    { hint: `Payout start age ${cpf.payoutStartEffective}${cpf.payoutStartEffective !== cpf.payoutStartChosen ? ' (you are already past the chosen age).' : '.'}` },
  ));

  const payoutYear = 2026 + (cpf.payoutStartEffective - inputs.currentAge);
  if (cpf.eligible) {
    rows.push(tableRow(
      `CPF LIFE payout at ${cpf.payoutStartEffective}`,
      money(cpf.monthlyNominalAtStart),
      {
        hint: `${planName} plan, in ${payoutYear} dollars.`,
        unit: '/mo',
        total: true,
      },
    ));
    rows.push(tableRow(
      `Same payout in today’s dollars at ${cpf.payoutStartEffective}`,
      money(income.cpfLifeTodayAtPayoutStart),
      { hint: 'After 2% inflation a year.', unit: '/mo', cls: 'is-muted' },
    ));
  } else {
    rows.push(tableRow(
      `CPF LIFE payout at ${cpf.payoutStartEffective}`,
      money(0),
      {
        hint: `Projected RA is ${money(cpf.raAtPayoutStart)}, below CPF’s ${money(cpf.minRa)} threshold.`,
        unit: '/mo',
        total: true,
        cls: 'is-gap',
      },
    ));
  }

  rows.push(groupRow('Monthly gap · today’s dollars'));
  rows.push(tableRow('Spending you want', money(income.monthlySpend)));
  if (income.monthlyRent > 0) {
    rows.push(tableRow('Rent added', money(income.monthlyRent, { sign: true }), { hint: 'You do not own your home.' }));
  }
  rows.push(tableRow('Total monthly need', money(income.needReal), { hint: income.monthlyRent > 0 ? 'Spending plus rent.' : 'You own your home, so no rent is added.' }));

  if (cpf.eligible) {
    rows.push(tableRow(
      `CPF LIFE from ${income.ongoingGapAge} in today’s dollars`,
      money(-income.cpfRealAtGapStart),
      { hint: `Today’s dollars at age ${income.ongoingGapAge}.` },
    ));
    const gapTotalLabel = income.monthlyGap < 0
      ? `Monthly surplus from ${income.ongoingGapAge}`
      : `Monthly gap from ${income.ongoingGapAge}`;
    const gapForDisplay = income.monthlyGap < 0 ? Math.abs(income.monthlyGap) : income.monthlyGap;
    rows.push(tableRow(
      gapTotalLabel,
      money(gapForDisplay),
      {
        hint: 'Total need minus CPF LIFE.',
        cls: income.monthlyGap > 0 ? 'is-gap' : income.monthlyGap < 0 ? 'is-yes' : '',
        total: true,
      },
    ));
  } else {
    rows.push(tableRow(
      `Monthly gap at ${R}`,
      money(income.needReal),
      { hint: 'No CPF LIFE counted. Retirement Sum Scheme payouts are not modelled.', cls: 'is-gap', total: true },
    ));
  }

  if (income.bridgeYears > 0) {
    rows.push(tableRow(
      'Before CPF LIFE starts',
      money(income.bridgeMonthlyNeed),
      {
        hint: `From age ${income.bridgeYearAges.from} to ${income.bridgeYearAges.to} (${income.bridgeYears} years), paid from cash.`,
        unit: '/mo',
        cls: 'is-muted',
      },
    ));
  }

  rows.push(groupRow('To make it last to 95'));
  if (result.onTrack) {
    rows.push(tableRow(
      'Extra to save each month',
      money(0),
      { hint: 'No extra saving needed on these assumptions.', cls: 'is-yes' },
    ));
    rows.push(tableRow(
      'Money left at 95',
      money(result.cashLeftAt95),
      { hint: 'Today’s dollars. This is not a promise.', cls: 'is-yes', total: true },
    ));
  } else if (result.yearsToRetirement > 0) {
    rows.push(tableRow(
      `Gap at retirement age ${R}`,
      money(result.requiredCapital),
      { hint: 'Extra capital needed at retirement so nothing runs out before 95.', cls: 'is-gap' },
    ));
    rows.push(tableRow(
      `Extra to save each month until ${R}`,
      money(result.extraMonthly),
      {
        hint: `Today’s dollars. Without it, ${runOutPhrase(r)}.`,
        unit: '/mo',
        cls: 'is-gap',
        total: true,
      },
    ));
  } else {
    rows.push(tableRow(
      'Gap today',
      money(result.requiredCapital),
      { hint: 'Extra capital needed today so nothing runs out before 95.', cls: 'is-gap' },
    ));
    rows.push(tableRow(
      'Extra needed today',
      money(result.extraToday),
      {
        hint: `A lump sum in today’s dollars. Without it, ${runOutPhrase(r)}.`,
        cls: 'is-gap',
        total: true,
      },
    ));
  }

  $('working-body').innerHTML = rows.join('');

  const note = $('working-note');
  if (!cpf.eligible) {
    note.textContent = 'CPF LIFE is not counted: the projected Retirement Account at payout start is below CPF’s S$60,000 auto-inclusion threshold. Retirement Sum Scheme payouts are not modelled, so your real gap may be smaller. Check CPF Board for your actual payout.';
    note.classList.add('is-warning');
  } else if (cpf.plan !== 'standard') {
    note.textContent = `${PLAN_INFO[cpf.plan].label} payouts here are estimates because CPF publishes a full payout table only for the Standard Plan. CPF LIFE payouts are estimates, not promises. Your actual payout depends on CPF Board’s rules at the time.`;
    note.classList.remove('is-warning');
  } else {
    note.textContent = 'CPF LIFE payouts are estimates, not promises. Your actual payout depends on CPF Board’s rules at the time.';
    note.classList.remove('is-warning');
  }
}

/* ---------- Render loop ---------- */

function render() {
  const inputs = readInputs();
  if (!inputs) return;

  const result = calculate(inputs);
  currentResult = result;

  paintVerdict(result);
  paintStats(result);
  paintChart(result);
  paintWorking(result);
}

/* ---------- Theme ---------- */

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function syncThemeButton() {
  const isDark = currentTheme() === 'dark';
  const button = $('theme-toggle');
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  button.setAttribute('aria-label', label);
  button.title = label;
}

function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('sgrc-theme', next);
  } catch (error) {}
  syncThemeButton();
}

/* ---------- Boot ---------- */

form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', onFormChange);
form.addEventListener('change', onFormChange);
$('reset-button').addEventListener('click', resetToDefaults);
$('theme-toggle').addEventListener('click', toggleTheme);

$('chart-svg').addEventListener('pointermove', handleChartPointer);
$('chart-svg').addEventListener('pointerdown', handleChartPointer);
$('chart-svg').addEventListener('pointerleave', clearChartHighlight);
$('chart-svg').addEventListener('pointercancel', clearChartHighlight);

let resizeTimer = null;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (currentResult) paintChart(currentResult);
  }, 120);
});

syncThemeButton();
updateAgeRules();\updateDynamicFields();
markRequiredFields();
render();
