import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./cgpacalculator.css";
import "./cgpatopercentage.css";

const r2 = (n) => String(+n.toFixed(2));
const clamp = (n) => Math.min(100, Math.max(0, n));

const OPTIONS = [
  {
    id: "four",
    label: "4.0 scale: (CGPA ÷ 4) × 100 (HEC)",
    max: 4,
    formula: "Percentage = (CGPA ÷ 4.0) × 100",
    toPct: (c) => (c / 4) * 100,
    toCgpa: (p) => (p / 100) * 4,
  },
  {
    id: "cbse",
    label: "10-point: CGPA × 9.5 (CBSE)",
    max: 10,
    formula: "Percentage = CGPA × 9.5",
    toPct: (c) => c * 9.5,
    toCgpa: (p) => p / 9.5,
  },

  {
    id: "vtu",
    label: "10-point: (CGPA − 0.75) × 10 (VTU)",
    max: 10,
    formula: "Percentage = (CGPA − 0.75) × 10",
    toPct: (c) => (c - 0.75) * 10,
    toCgpa: (p) => p / 10 + 0.75,
  },
  {
    id: "mumbai",
    label: "10-point: 7.1 × CGPA + 11 (MUMBAI)",
    max: 10,
    formula: "Percentage = 7.1 × CGPA + 11",
    toPct: (c) => 7.1 * c + 11,
    toCgpa: (p) => (p - 11) / 7.1,
  },
  {
    id: "simple",
    label: "10-point: CGPA × 10",
    max: 10,
    formula: "Percentage = CGPA × 10",
    toPct: (c) => c * 10,
    toCgpa: (p) => p / 10,
  },
  {
    id: "custom",
    label: "Custom scale (CGPA ÷ max) × 100",
    max: null,
    formula: "Percentage = (CGPA ÷ Maximum CGPA) × 100",
  },
];

const TOC = [
  ["use-the-calculator", "How to convert CGPA to percentage"],
  ["cgpa-formulas", "CGPA to percentage formulas"],
  ["cgpa-percentage-faqs", "Frequently asked questions"],
  ["related-calculators", "Related calculators"],
];

const FAQS = [
  {
    q: "How do I convert CGPA to percentage?",
    a: "On a 4.0-point scale, divide your CGPA by 4 and multiply by 100. A 3.5 CGPA becomes (3.5 ÷ 4) × 100 = 87.5%. Some universities use a different formula, so pick the one your university follows in the calculator.",
  },
  {
    q: "What is the formula to convert CGPA to percentage?",
    a: "The most common formula is Percentage = CGPA × 9.5 for a 10-point scale. For a 4.0 scale, use (CGPA ÷ 4) × 100. Many universities,  publish their own formulas to convert CGPA to percentage.",
  },
  {
    q: "How to convert CGPA into percentage out of 4.0?",
    a: "Divide your CGPA by 4 and multiply by 100. A 3.5 CGPA becomes (3.5 ÷ 4) × 100 = 87.5%.",
  },
  {
    q: "How to calculate percentage from CGPA?",
    a: "On a 4.0 scale,divide your CGPA by 4 and multiply by 100. A 3.5 CGPA becomes (3.5 ÷ 4) × 100 = 87.5%.",
  },
  {
    q: "Is the CGPA to percentage result official?",
    a: "No. This calculator gives an estimate based on commonly used formulas. For admissions, jobs or visas, use the formula in CGPA to percentage calculator issued by your own university.",
  },
  {
    q: "Why do universities use different CGPA Percentage Formula?",
    a: "Each university sets its own grading policy, so the same CGPA can map to different percentages. That is why this calculator lets you choose a formula or enter your own scale.",
  },
  {
    q: "Why CGPA to percentage conversion needed?",
    a: "Many scholarship applications, international universities, and job applications require percentages instead of CGPA. Our CGPA to Percentage Calculator helps students easily convert their CGPA into an equivalent percentage, making it easier to meet application requirements.",
  },
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

const RELATED = [
  {
    name: "Cumulative GPA Calculator",
    path: "/cumulative-gpa-calculator",
    desc: "Combine every semester, past term and retake into one cumulative GPA.",
  },
  {
    name: "College GPA Calculator",
    path: "/college-gpa-calculator",
    desc: "Work out your GPA for a single semester with credit hours.",
  },
  // {
  //   name: "Final Grade Calculator",
  //   path: "",
  //   ready: false,
  //   desc: "Find the score you need on your final exam to reach your target grade.",
  // },
];

export default function CgpaToPercentage() {
  const [dir, setDir] = useState("toPct"); // toPct | toCgpa
  const [optId, setOptId] = useState("cbse");
  const [value, setValue] = useState("");
  const [customMax, setCustomMax] = useState("5");
  const [tocOpen, setTocOpen] = useState(false);

  const opt = OPTIONS.find((o) => o.id === optId);
  const isCustom = optId === "custom";
  const max = isCustom ? Number(customMax) : opt.max;
  const toPct = isCustom ? (c) => (c / max) * 100 : opt.toPct;
  const toCgpa = isCustom ? (p) => (p / 100) * max : opt.toCgpa;

  const result = useMemo(() => {
    if (value === "") return { empty: true };
    const n = Number(value);
    if (Number.isNaN(n) || n < 0) return { error: "Enter a valid number." };
    if (isCustom && !(max > 0))
      return { error: "Enter a maximum CGPA greater than 0." };
    if (dir === "toPct") {
      if (n > max)
        return { error: `CGPA cannot be more than ${r2(max)} on this scale.` };
      return { out: clamp(toPct(n)), unit: "%" };
    }
    if (n > 100) return { error: "Percentage cannot be more than 100." };
    const c = toCgpa(n);
    return { out: Math.min(max, Math.max(0, c)), unit: ` / ${r2(max)}` };
  }, [value, dir, optId, customMax]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = result.out !== undefined ? result.out : null;
  const barMax = dir === "toPct" ? 100 : max;
  const barWidth = shown === null ? 0 : Math.min(100, (shown / barMax) * 100);

  return (
    <div className="cg-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <section className="hero" aria-labelledby="cp-title">
        <h1 id="cp-title" className="hero-title">
          CGPA to Percentage Calculator
        </h1>
        <p className="hero-text">
          Convert your CGPA to percentage (or percentage to CGPA) in one step.
          Choose a 10-point, 4.0 or custom scale and pick the formula your
          college/university uses.
        </p>
      </section>

      <section
        className="panel cg-panel"
        aria-label="CGPA to percentage calculator"
      >
        <header className="panel-head">
          <div>
            <p className="eyebrow">Converter</p>
            <h2>
              {dir === "toPct" ? "CGPA to percentage" : "Percentage to CGPA"}
            </h2>
          </div>
          <div className="head-actions">
            <button className="ghost" onClick={() => setValue("")}>
              Clear
            </button>
          </div>
        </header>

        <div
          className="cp-tabs"
          role="tablist"
          aria-label="Conversion direction"
        >
          <button
            type="button"
            role="tab"
            aria-selected={dir === "toPct"}
            className={dir === "toPct" ? "cp-tab on" : "cp-tab"}
            onClick={() => {
              setDir("toPct");
              setValue("");
            }}
          >
            CGPA → Percentage
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={dir === "toCgpa"}
            className={dir === "toCgpa" ? "cp-tab on" : "cp-tab"}
            onClick={() => {
              setDir("toCgpa");
              setValue("");
            }}
          >
            Percentage → CGPA
          </button>
        </div>

        <div className="cp-form">
          <div className="cp-field">
            <label htmlFor="cp-opt">Formula / scale</label>
            <select
              id="cp-opt"
              className="cp-in"
              value={optId}
              onChange={(e) => {
                setOptId(e.target.value);
                setValue("");
              }}
            >
              {OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {isCustom && (
            <div className="cp-field">
              <label htmlFor="cp-max">Maximum CGPA of your scale</label>
              <input
                id="cp-max"
                className="cp-in"
                type="number"
                min="1"
                step="0.01"
                inputMode="decimal"
                value={customMax}
                onChange={(e) => setCustomMax(e.target.value)}
              />
            </div>
          )}

          <div className="cp-field">
            <label htmlFor="cp-val">
              {dir === "toPct"
                ? `Your CGPA (out of ${max > 0 ? r2(max) : "?"})`
                : "Your percentage (%)"}
            </label>
            <input
              id="cp-val"
              className="cp-in"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder={dir === "toPct" ? "e.g. 8.2" : "e.g. 76"}
              aria-invalid={!!result.error}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            {result.error && (
              <span className="cp-err" role="alert">
                {result.error}
              </span>
            )}
          </div>

          <p className="cp-formula">{opt.formula}</p>
        </div>

        <footer className="panel-foot">
          <span>Result updates instantly</span>
          <span className="caps">Estimate only</span>
        </footer>
      </section>

      <section className="results" aria-label="Conversion result">
        <div className="gpa-card">
          <div className="gpa-top">
            <span className="eyebrow">
              {dir === "toPct" ? "Percentage" : "CGPA"}
            </span>
            <span className="live">
              <i className="dot" /> Live
            </span>
          </div>
          <div className="gpa-value" data-testid="cp-result">
            {shown === null ? "--" : r2(shown)}
            <small>{shown === null ? "" : result.unit}</small>
          </div>
          <div
            className="bar"
            role="progressbar"
            aria-valuenow={shown ?? 0}
            aria-valuemin={0}
            aria-valuemax={barMax}
          >
            <div className="bar-fill" style={{ width: `${barWidth}%` }} />
          </div>
          <p className="gpa-note">Based on the selected formula</p>
        </div>
      </section>

      <nav className={tocOpen ? "otp" : "otp closed"} aria-label="On this page">
        <div className="otp-head">
          <p className="otp-title">
            On this page{" "}
            <span className="otp-count">{`${TOC.length} sections`}</span>
          </p>
          <button
            type="button"
            className="otp-toggle"
            aria-expanded={tocOpen}
            aria-controls="otp-list"
            onClick={() => setTocOpen((o) => !o)}
          >
            {tocOpen ? "Hide" : "Show"}
          </button>
        </div>
        <ul id="otp-list" hidden={!tocOpen}>
          {TOC.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <article className="content cg-content">
        <section aria-labelledby="use-the-calculator">
          <h2 id="use-the-calculator">
            How to use CGPA to percentage calculator
          </h2>
          <ol>
            <li>
              <strong>Pick your formula or scale.</strong> Choose a 10-point
              formula, the 4.0 scale or a custom scale.
            </li>
            <li>
              <strong>Enter your CGPA.</strong> The percentage appears
              instantly.
            </li>
            <li>
              <strong>Need the reverse?</strong> Switch to Percentage → CGPA and
              enter your percentage.
            </li>
          </ol>
        </section>

        <section aria-labelledby="cgpa-formulas">
          <h2 id="cgpa-formulas">CGPA to percentage formulas</h2>
          <p>
            Universities do not all convert CGPA the same way. These are the
            formulas used in this CGPA to percentage calculator.
          </p>
          <div className="table-wrap wide">
            <table>
              <caption className="sr-only">CGPA to percentage formulas</caption>
              <thead>
                <tr>
                  <th scope="col">Scale</th>
                  <th scope="col">Formula</th>
                  <th scope="col" className="num">
                    Example
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>4.0 scale (HEC)</td>
                  <td>(CGPA ÷ 4) × 100</td>
                  <td className="num">3.5 → 87.5%</td>
                </tr>
                <tr>
                  <td>10-point (CBSE)</td>
                  <td>CGPA × 9.5</td>
                  <td className="num">8.0 → 76%</td>
                </tr>
                <tr>
                  <td>10-point (simple)</td>
                  <td>CGPA × 10</td>
                  <td className="num">8.0 → 80%</td>
                </tr>
                <tr>
                  <td>10-point (VTU)</td>
                  <td>(CGPA − 0.75) × 10</td>
                  <td className="num">8.0 → 72.5%</td>
                </tr>
                <tr>
                  <td>10-point (Mumbai University)</td>
                  <td>7.1 × CGPA + 11</td>
                  <td className="num">8.0 → 67.8%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            <strong>NOTE : </strong>
            Always confirm which formula your college/university or the
            receiving institution accepts.
          </p>
        </section>

        {/* <section aria-labelledby="conversion-table">
          <h2 id="conversion-table">
            CGPA to percentage table (10-point scale)
          </h2>
          <div className="table-wrap wide">
            <table>
              <caption className="sr-only">
                CGPA to percentage on a 10-point scale
              </caption>
              <thead>
                <tr>
                  <th scope="col">CGPA</th>
                  <th scope="col" className="num">
                    × 9.5 (CBSE)
                  </th>
                  <th scope="col" className="num">
                    × 10
                  </th>
                </tr>
              </thead>
              <tbody>
                {TABLE.map((c) => (
                  <tr key={c}>
                    <td>{c.toFixed(1)}</td>
                    <td className="num">{r2(c * 9.5)}%</td>
                    <td className="num">{r2(c * 10)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section> */}

        {/* <section aria-labelledby="percentage-to-cgpa">
          <h2 id="percentage-to-cgpa">How to convert percentage to CGPA</h2>
          <p>Reverse the formula. For the CBSE method:</p>
          <p className="formula">CGPA = Percentage ÷ 9.5</p>
          <p>
            A percentage of 76 gives 76 ÷ 9.5 = <strong>8.0 CGPA</strong>. On a
            4.0 scale, use CGPA = (Percentage ÷ 100) × 4.
          </p>
        </section> */}
      </article>

      <section
        className="faq cg-faq"
        id="cgpa-percentage-faqs"
        aria-labelledby="cp-faq-title"
      >
        <h2 id="cp-faq-title">Frequently asked questions</h2>
        {FAQS.map((f) => (
          <details key={f.q} className="faq-item">
            <summary>
              <h3>{f.q}</h3>
            </summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <section
        className="cg-related"
        id="related-calculators"
        aria-labelledby="related-title"
      >
        <h2 id="related-title">Related calculators</h2>
        <div className="cg-rel-grid">
          {RELATED.map((r) => (
            <Link key={r.name} to={r.path} className="cg-rel">
              <h3>{r.name}</h3>
              <p>{r.desc}</p>
              <span className="cg-rel-go">Open calculator</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
