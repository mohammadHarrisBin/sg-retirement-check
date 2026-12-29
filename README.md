# SG Retirement Check

**Live app:** <https://mohammadharrisbin.github.io/sg-retirement-check/>

![SG Retirement Check banner: Can you retire in Singapore?](assets/banner.webp)

SG Retirement Check is a small, fast, single-purpose web app for Singapore. It answers one question: **at my age, with my savings and CPF, can I retire here, and how big is my monthly gap?**

It runs entirely in your browser. There is no login, no backend, no API key, no tracking and no network call after the page loads.

## Screenshots

<p>
  <img src="assets/screenshot-desktop.webp" width="68%" alt="Desktop screenshot of SG Retirement Check: the form and a Not yet result with the monthly gap and cash pot">
  <img src="assets/screenshot-mobile.webp" width="27%" alt="Phone screenshot of SG Retirement Check: the result and monthly gap">
</p>

Both screenshots show the built-in example: age 35, retiring at 60, with CPF LIFE starting at 65.

## What it does

- **One form:** current age, planned retirement age, monthly spending in retirement, cash and investments, CPF Ordinary/Special/MediSave balances, monthly CPF contribution or CPF-eligible salary, housing loan left, home ownership and monthly rent if you do not own your home.
- **A clear Yes or Not yet**, with the number that matters: the extra saving needed each month, or the lump sum needed today if you are retiring now.
- **CPF LIFE monthly payout** at a start age from 65 to 70 for the Standard, Escalating and Basic plans, shown first in dollars at payout age and then in today's dollars.
- **Cash pot at retirement after inflation**, the monthly gap or surplus, and the extra monthly saving needed to make the money last to 95.
- **The working** in a simple table, and a year-by-year bar chart of money left from retirement to 95.
- Light and dark mode, mobile-first layout, and it keeps working offline after the first load.

### About CPF LIFE plans

CPF LIFE has three plans: **Standard**, **Escalating** and **Basic**. There is no "Full" plan. "Full" is the Full Retirement Sum (FRS): an amount set aside in your Retirement Account, not a payout plan. CPF publishes a full payout table only for the Standard Plan. The Basic and Escalating figures here are labelled estimates, built from CPF's published plan rules.

## Checked examples

All three use the Standard Plan and assume you own your home with no housing loan, unless stated. The default CPF LIFE start age is 65.

| # | Inputs | Verdict | Extra a month | Cash pot at retirement | CPF LIFE monthly | Monthly gap |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Default example: age 35 → 60; spend S$3,000; cash S$100,000; OA S$50,000; SA S$35,000; MA S$20,000; salary S$5,000 | **Not yet** | S$550 | S$397,273 | S$3,460 at 65 (S$1,910 today) | S$1,090 from 65; runs out at 81 |
| 2 | Age 45 → 60; spend S$2,500; cash S$700,000; OA S$200,000; SA S$150,000; MA S$60,000; salary S$8,000; payout from 70 | **Yes** | S$0 | S$1,412,610 | S$3,290 at 70 (S$2,010 today) | S$490 from 70; S$1,584,809 left at 95 |
| 3 | Age 50 → 62; spend S$2,800; cash S$350,000; OA S$90,000; SA S$70,000; MA S$45,000; CPF S$1,200/mo; loan S$60,000; renting at S$1,800/mo | **Not yet** | S$4,580 | S$420,621 | S$2,010 at 65 (S$1,490 today) | S$3,110 from 65; runs out at 72 |

These results are locked in `tests/calc.test.mjs`. `npm run check:live` runs the same three cases against the deployed engine and checks that the live URL and every asset return HTTP 200.

For case 3, rent adds S$1,800 to the S$2,800 spending target, so the total need is S$4,600 a month. The S$3,110 gap is spending plus rent minus CPF LIFE, in today's dollars.

## Official CPF figures used

Checked on **29 December 2026** against cpf.gov.sg. The table is CPF Board's own Standard Plan example for male members turning 55 in 2026 (source last updated 16 June 2026).

| Savings at 55 | At 65 | Payout from 65 | Payout from 70 |
| --- | --- | --- | --- |
| S$50,000 | S$82,400 | S$490 | S$670 |
| S$110,200 (BRS) | S$170,100 | S$950 | S$1,280 |
| S$150,000 | S$227,900 | S$1,250 | S$1,670 |
| S$220,400 (FRS) | S$330,100 | S$1,780 | S$2,380 |
| S$300,000 | S$445,600 | S$2,380 | S$3,170 |
| S$440,800 (ERS) | S$650,100 | S$3,440 | S$4,580 |

CPF's footnote: payouts may be adjusted for long-term changes in interest rates or life expectancy. Any change is expected to be small and gradual.

Other official figures used: FRS of S$213,000 (2025), S$220,400 (2026) and S$228,200 (2027); BRS S$110,200 and ERS S$440,800 for 2026; CPF interest floors of 2.5% for the Ordinary Account and 4% for the Special, MediSave and Retirement Accounts; and 2026 contribution rates above S$750 a month of 37% (up to 55), 34% (above 55 to 60), 25% (above 60 to 65), 16.5% (above 65 to 70) and 12.5% (above 70), with the S$8,000 Ordinary Wage ceiling.

## Assumptions

These are printed on the page too. Every figure is an estimate, not a promise.

1. **Today's dollars.** Inflation is 2.0% a year. Spending, gaps and cash pots are in today's dollars. CPF LIFE payouts are shown first in dollars at payout age, then in today's dollars.
2. **Cash and investments.** Cash grows 3.5% a year before inflation, or 1.47% after it. No new savings are added except the "extra a month" figure, which is on top of your current CPF contributions.
3. **CPF interest.** Ordinary Account earns 2.5%; Special, MediSave and Retirement Account savings earn 4%. Extra interest on the first S$60,000 is not modelled. MediSave is not counted as retirement income.
4. **CPF while working.** Uses 2026 contribution and allocation rates and the S$8,000 Ordinary Wage ceiling. Salary and CPF contributions rise 2% a year with inflation. Contributions stop at your retirement age.
5. **At age 55.** Special Account savings, then Ordinary Account savings, move to a Retirement Account up to the FRS. The FRS is S$220,400 for 2026 and S$228,200 for 2027; later years assume 3.5% growth a year. OA savings above the FRS are counted as cash available from 55.
6. **CPF LIFE payout.** Payouts start between 65 and 70. Your projected Retirement Account at 65 is mapped to CPF's 2026 Standard Plan table with straight lines between CPF's rows. Ages 66 to 69 are a straight line between CPF's 65 and 70 figures. The table is for a male member; women often get slightly less, and actual payouts can change with interest rates and life expectancy. We assume CPF LIFE applies to you and that you have at least S$60,000 when payouts start. Automatic inclusion covers citizens and PRs born in 1958 or later; older members may be on the Retirement Sum Scheme instead, which is not modelled. Below S$60,000, CPF LIFE is not counted.
7. **Basic and Escalating plans.** CPF publishes a full payout table only for the Standard Plan. Escalating starts 20% below Standard and rises 2% a year. Basic starts 10% below Standard and steps down to 80% of Standard at 90. These are our estimates; use CPF's Monthly Payout Estimator for an official figure for your case.
8. **Home, horizon and other income.** You live to 95 and spend the same real amount each year. If you own your home, there is no rent; if not, rent is added. The housing loan is cleared at retirement in today's dollars. No other income, tax, bequest, property sale or government transfer is counted.

## Sources

All pages were checked on 29 December 2026.

1. [CPF Board — How much CPF payouts can I get every month?](https://www.cpf.gov.sg/service/article/how-much-cpf-payouts-can-i-get-every-month) — Standard Plan payout table; page last updated 16 June 2026.
2. [CPF Board — CPF LIFE](https://www.cpf.gov.sg/member/retirement-income/monthly-payouts/cpf-life) — plans, payout start ages, automatic inclusion and the S$60,000 threshold.
3. [CPF Board — How much is my Full Retirement Sum?](https://www.cpf.gov.sg/service/article/how-much-is-my-full-retirement-sum) — FRS by the year you turn 55; page last updated 5 March 2026.
4. [CPF Board — What is the CPF retirement sum?](https://www.cpf.gov.sg/member/infohub/educational-resources/what-is-the-cpf-retirement-sum) — BRS, FRS and ERS for 2025 to 2027.
5. [CPF Board — Earning CPF interest](https://www.cpf.gov.sg/member/growing-your-savings/earning-higher-returns/earning-attractive-interest) — CPF interest rate floors for each account.
6. [CPF Board — How much CPF contributions to pay](https://www.cpf.gov.sg/employer/employer-obligations/how-much-cpf-contributions-to-pay) — contribution rates, allocation rates and the Ordinary Wage ceiling for 2026.
7. [CPF Board — How does the CPF LIFE Escalating Plan work?](https://www.cpf.gov.sg/service/article/how-does-the-cpf-life-escalating-plan-work) — 2% yearly payout increase; page last updated 11 December 2026.
8. [CPF Board — How does the CPF LIFE Basic Plan work?](https://www.cpf.gov.sg/service/article/how-does-the-cpf-life-basic-plan-work) — how the Basic Plan uses Retirement Account savings.

For a personal figure, use CPF Board's [Monthly Payout Estimator](https://www.cpf.gov.sg/payoutestimator) or [Retirement Payout Planner](https://www.cpf.gov.sg/retirementplanner).

## Run locally

There is no build step and the app has no dependencies. Serve this folder with any static server:

```sh
npm start
# or: python3 -m http.server 4173
```

Then open <http://localhost:4173>.

```sh
npm test             # 12 engine tests with Node's built-in test runner
npm run check:live   # live URL, local-only assets and the 3 known examples
# optional: npm run check:live -- https://your-host/path/
```

Node 20 or later is needed only for the tests and the live check.

## Project layout

- `index.html` — the page, form, printed assumptions and official figures.
- `assets/styles.css`, `assets/app.js`, `assets/favicon.svg` — styling, browser logic and icon.
- `src/calc.js` — the pure calculation engine (shared by the page and the tests).
- `tests/calc.test.mjs` — engine tests, including the official CPF payout rows and the three examples above.
- `scripts/check-live.mjs` — deployment check with no browser.
- `assets/banner.webp`, `assets/screenshot-*.webp` — README images.

## Licence and disclaimer

MIT Licence. See [LICENSE](LICENSE).

This is an independent tool. It is not affiliated with the CPF Board, and it is not financial advice. Every payout and balance is an estimate; CPF Board's [Monthly Payout Estimator](https://www.cpf.gov.sg/payoutestimator) and your own CPF statements are the official figures.
