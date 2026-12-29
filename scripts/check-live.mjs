#!/usr/bin/env node
// Checks the deployed site with no browser: HTTP 200, local-only assets,
// and the three known calculator examples against the live engine file.
//
// Usage: npm run check:live
//        npm run check:live -- https://example.com/sg-retirement-check/

import assert from 'node:assert/strict';

const DEFAULT_URL = 'https://mohammadHarrisBin.github.io/sg-retirement-check/';

const round = (value) => Math.round(value);

const CASES = [
  {
    name: 'Default example (age 35, retire 60, Standard from 65)',
    inputs: {
      currentAge: 35,
      retireAge: 60,
      monthlySpend: 3000,
      cash: 100000,
      oa: 50000,
      sa: 35000,
      ma: 20000,
      cpfMode: 'salary',
      salary: 5000,
      housingLoan: 0,
      ownsHome: 'yes',
      monthlyRent: 0,
      payoutAge: 65,
      plan: 'standard',
    },
    expect: {
      verdict: 'not-yet',
      extraMonthly: 550,
      requiredCapital: 196180,
      cashPotAtRetirement: 397273,
      runOutAge: 81,
      monthlyGap: 1090,
      cpfNominal: 3460,
      cpfToday: 1910,
    },
  },
  {
    name: 'High saver (age 45, retire 60, Standard from 70)',
    inputs: {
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
    },
    expect: {
      verdict: 'yes',
      extraMonthly: 0,
      requiredCapital: 0,
      cashPotAtRetirement: 1412610,
      runOutAge: null,
      monthlyGap: 490,
      cpfNominal: 3290,
      cpfToday: 2010,
      cashLeftAt95: 1584809,
    },
  },
  {
    name: 'Renter with a loan (age 50, retire 62, CPF contribution mode)',
    inputs: {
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
    },
    expect: {
      verdict: 'not-yet',
      extraMonthly: 4580,
      requiredCapital: 720179,
      cashPotAtRetirement: 420621,
      runOutAge: 72,
      monthlyGap: 3110,
      cpfNominal: 2010,
      cpfToday: 1490,
    },
  },
];

async function main() {
  const base = new URL(process.argv[2] ?? DEFAULT_URL);
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  assert.ok(base.protocol === 'https:' || base.protocol === 'http:', 'URL must start with http:// or https://');

  const stamp = Date.now();
  const get = async (path, label = path) => {
    const url = new URL(path, base);
    url.searchParams.set('check', String(stamp));
    const res = await fetch(url, {
      redirect: 'follow',
      headers: { accept: '*/*', 'cache-control': 'no-cache', 'user-agent': 'sg-retirement-check-live-check' },
    });
    assert.equal(res.status, 200, `${label}: expected HTTP 200, got ${res.status}`);
    return res;
  };
  const getText = async (path, label = path) => (await get(path, label)).text();

  // 1. Page and local-only runtime assets.
  const html = await getText('', 'home page');
  assert.match(html, /<title>SG Retirement Check/, 'home page title');
  assert.match(html, /Can you <em>retire<\/em> in Singapore\?/, 'home page headline');
  assert.match(html, /data-theme="light"/, 'home page theme attribute');
  console.log(`OK  HTTP 200  ${base.href}`);

  const runtimeRefs = [
    ...html.matchAll(/<(?:script|img)\b[^>]*\bsrc="([^"]+)"|<link\b[^>]*\bhref="([^"]+)"/gi),
  ].map((match) => match[1] || match[2]);
  assert.ok(runtimeRefs.length >= 3, 'expected stylesheet, favicon and script in the page');
  for (const ref of [...new Set(runtimeRefs)]) {
    assert.ok(!/^(?:https?:)?\/\//i.test(ref), `external runtime asset in HTML: ${ref}`);
    const res = await get(ref, ref);
    console.log(`OK  HTTP 200  ${ref}  (${res.headers.get('content-type') ?? 'unknown type'})`);
  }

  const css = await getText('assets/styles.css');
  assert.ok(!/@import\s+(?:url\()?\s*['"]?https?:/i.test(css), 'CSS imports an external stylesheet');
  assert.ok(!/url\(\s*['"]?https?:/i.test(css), 'CSS loads an external resource');
  console.log('OK  CSS has no external url() or @import');

  const app = await getText('assets/app.js');
  assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource)\b/.test(app), 'app.js uses a network API');
  assert.ok(!/https?:\/\//.test(app), 'app.js references an external URL');
  console.log('OK  app.js has no network APIs or external URLs');

  // 2. Load the live engine in memory and run the three known cases.
  // calc.js has no imports, so a data: URL works without Node's network-import flag.
  const calcSource = await getText('src/calc.js');
  // Source links are stored as data in calc.js; only network APIs would be a problem.
  assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource)\b/.test(calcSource), 'calc.js uses a network API');
  const calc = await import(`data:text/javascript;base64,${Buffer.from(calcSource).toString('base64')}`);

  for (const item of CASES) {
    const r = calc.calculate(item.inputs);
    const e = item.expect;
    const got = {
      verdict: r.result.verdict,
      extraMonthly: r.result.extraMonthly,
      requiredCapital: round(r.result.requiredCapital),
      cashPotAtRetirement: round(r.result.cashPotAtRetirement),
      runOutAge: r.result.runOutAge,
      monthlyGap: r.income.monthlyGap,
      cpfNominal: r.cpf.monthlyNominalAtStart,
      cpfToday: r.income.cpfLifeTodayAtPayoutStart,
    };
    for (const [key, expected] of Object.entries(e)) {
      if (key === 'cashLeftAt95') {
        assert.equal(round(r.result.cashLeftAt95), expected, `${item.name}: cash left at 95`);
      } else {
        assert.equal(got[key], expected, `${item.name}: ${key}`);
      }
    }
    console.log(
      `OK  ${item.name}\n    ${got.verdict} · extra ${calc.money(got.extraMonthly)}/mo · pot ${calc.money(got.cashPotAtRetirement)} · ` +
        `CPF LIFE ${calc.money(got.cpfNominal)}/mo (${calc.money(got.cpfToday)} today) · gap ${calc.money(got.monthlyGap)}/mo · ` +
        `${got.runOutAge == null ? 'lasts to 95' : `runs out at ${got.runOutAge}`}`,
    );
  }

  console.log('\nAll live checks passed.');
}

main().catch((error) => {
  console.error(`\nLive check failed: ${error.message}`);
  process.exitCode = 1;
});
