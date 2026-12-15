import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./cgpacalculator.css";
import { downloadCsv, downloadPdf } from "../cumulativegpaReport.js";
import ReportDialog from "../components/ReportDialog.jsx";
const DEFAULT_SCALE = [
  { letter: "A", points: 4.0 },
  { letter: "A-", points: 3.7 },
  { letter: "B+", points: 3.3 },
  { letter: "B", points: 3.0 },
  { letter: "B-", points: 2.7 },
  { letter: "C+", points: 2.3 },
  { letter: "C", points: 2.0 },
  { letter: "C-", points: 1.7 },
  { letter: "D+", points: 1.3 },
  { letter: "D", points: 1.0 },
  { letter: "F", points: 0.0 },
];
const SCALE_5 = [
  { letter: "A", points: 5 },
  { letter: "B", points: 4 },
  { letter: "C", points: 3 },
  { letter: "D", points: 2 },
  { letter: "E", points: 1 },
  { letter: "F", points: 0 },
];
const SCALE_KEY = "mr-calculate-scale";
const DATA_KEY = "mr-calculate-cgpa";

const CREDIT_OPTIONS = [
  0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 11, 12,
];
const TERM_NAMES = [
  "Fall",
  "Spring",
  "Summer",
  "Winter",
  "Semester 1",
  "Semester 2",
  "Semester 3",
  "Semester 4",
  "Semester 5",
  "Semester 6",
  "Semester 7",
  "Semester 8",
];
const PLACEHOLDERS = [
  "e.g. ENG 101",
  "e.g. MATH 121",
  "e.g. PSY 201",
  "e.g. BIO 110",
];

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const newCourse = (o = {}) => ({
  id: uid(),
  name: "",
  grade: "",
  credits: "",
  major: false,
  ...o,
});
const blankRows = (n) => Array.from({ length: n }, () => newCourse());
const newSemester = (name, courses = []) => ({ id: uid(), name, courses });
const newPast = (n) => ({
  id: uid(),
  name: `Past term ${n}`,
  gpa: "",
  credits: "",
});
const newRetake = () => ({ id: uid(), name: "", grade: "", credits: "" });
const fmtPts = (n) =>
  Number.isInteger(n) ? n.toFixed(1) : String(+n.toFixed(2));
const fmtCr = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const creditLabel = (n) => `${fmtCr(n)} ${n === 1 ? "credit" : "credits"}`;

function defaults() {
  return {
    semesters: [
      newSemester("Semester 1", [
        newCourse({ name: "Calculus I", grade: "A", credits: 4 }),
        newCourse({ name: "English Composition", grade: "B+", credits: 3 }),
        newCourse({ name: "Intro to Psychology", grade: "B", credits: 3 }),
      ]),
      newSemester("Semester 2", [
        newCourse({ name: "Statistics", grade: "A-", credits: 3 }),
        newCourse({ name: "Biology", grade: "B", credits: 4 }),
        newCourse({ name: "World History", grade: "A", credits: 3 }),
      ]),
    ],
    previous: [],
    retakes: [],
    showPrev: false,
    showRetakes: false,
  };
}

function loadData() {
  try {
    const d = JSON.parse(localStorage.getItem(DATA_KEY));
    if (
      d &&
      Array.isArray(d.semesters) &&
      d.semesters.every((s) => s && Array.isArray(s.courses))
    ) {
      const previous = Array.isArray(d.previous) ? d.previous : [];
      const retakes = Array.isArray(d.retakes) ? d.retakes : [];
      return {
        semesters: d.semesters.map((s) => ({
          id: s.id || uid(),
          name: typeof s.name === "string" ? s.name : "",
          courses: s.courses.map((c) => ({
            ...newCourse(),
            id: c.id || uid(),
            name: typeof c.name === "string" ? c.name : "",
            grade: typeof c.grade === "string" ? c.grade : "",
            credits:
              c.credits === "" || c.credits == null
                ? ""
                : Number(c.credits) || "",
            major: !!c.major,
          })),
        })),
        previous,
        retakes,
        showPrev: d.showPrev ?? previous.length > 0,
        showRetakes: d.showRetakes ?? retakes.length > 0,
      };
    }
  } catch {}
  return defaults();
}

function loadScale() {
  try {
    const s = JSON.parse(localStorage.getItem(SCALE_KEY));
    if (
      Array.isArray(s) &&
      s.length &&
      s.every((g) => g && typeof g.letter === "string" && g.letter)
    )
      return s;
  } catch {}
  return DEFAULT_SCALE;
}

function analyze(data, scale) {
  const pts = (letter) => {
    const g = scale.find((x) => x.letter === letter);
    return g ? Number(g.points) || 0 : null;
  };
  const credits = (c) => Number(c.credits) || 0;
  const valid = (c) => pts(c.grade) !== null && credits(c) > 0;
  const sum = (list) => {
    const cr = list.reduce((s, c) => s + credits(c), 0);
    const po = list.reduce((s, c) => s + pts(c.grade) * credits(c), 0);
    return {
      credits: cr,
      points: po,
      gpa: cr ? po / cr : 0,
      count: list.length,
    };
  };

  const semLists = new Map(
    data.semesters.map((s) => [s.id, s.courses.filter(valid)]),
  );
  const semStats = new Map([...semLists].map(([id, list]) => [id, sum(list)]));
  const all = [...semLists.values()].flat();
  const total = sum(all);
  const major = sum(all.filter((c) => c.major));

  const past = data.showPrev
    ? data.previous.filter(
        (p) =>
          p.gpa !== "" && Number(p.credits) > 0 && !Number.isNaN(Number(p.gpa)),
      )
    : [];
  const prevCredits = past.reduce((s, p) => s + Number(p.credits), 0);
  const prevPoints = past.reduce(
    (s, p) => s + Number(p.gpa) * Number(p.credits),
    0,
  );

  const retaken = data.showRetakes ? data.retakes.filter(valid) : [];
  const retakeCredits = retaken.reduce((s, r) => s + credits(r), 0);
  const retakePoints = retaken.reduce(
    (s, r) => s + pts(r.grade) * credits(r),
    0,
  );

  const cr = Math.max(0, total.credits + prevCredits - retakeCredits);
  const po = Math.max(0, total.points + prevPoints - retakePoints);
  return {
    semStats,
    total,
    major,
    retakeCount: retaken.length,
    pastCount: past.length,
    overall: { credits: cr, points: po, gpa: cr ? po / cr : 0 },
  };
}

function Select({ value, onChange, label, children }) {
  return (
    <label className={value === "" ? "select is-empty" : "select"}>
      <select value={value} aria-label={label} onChange={onChange}>
        {children}
      </select>
      <span className="chev" aria-hidden="true" />
    </label>
  );
}

const TOC = [
  ["what-is-cumulative-gpa", "What is cumulative GPA?"],
  ["use-the-calculator", "How to find the cumulative GPA with the calculator"],
  [
    "calculate-cumulative-gpa",
    "How to calculate cumulative GPA, with an example",
  ],
  ["semester-impact", "How much can one semester change your cumulative GPA?"],
  ["cgpa-faqs", "Frequently asked questions"],
  ["related-calculators", "Related calculators"],
];

const FAQS = [
  {
    q: "Is cumulative GPA the same as CGPA?",
    a: "Yes, in most cases. CGPA stands for cumulative grade point average and means the same thing as cumulative GPA. Some universities, mostly outside the United States, report it on a different scale such as 5.0 or 10. Use the custom grading scale option to match your university.",
  },
  {
    q: "How do I figure out cumulative GPA?",
    a: "You can figure out your cumulative GPA by adding all quality points earned across all completed courses and divide them by total credit hours.",
  },
  {
    q: "how to calculate cgpa from gpa?",
    a: "Calculate CGPA from semester GPAs by multiplying each semester's GPA by its credit hours, adding those totals together, and dividing by the total credit hours across all semesters.",
  },
  {
    q: "Do retaken classes change my cumulative GPA?",
    a: "Yes, but how much depends on your university's policy. Many colleges drop the old grade and count only the new one, while some average both attempts. In the calculator, add the old attempt under Retaking a class? to remove it from your totals, or leave it out if your school averages both grades. Check your catalog for the exact rule.",
  },
  {
    q: "Can I calculate my cumulative GPA without listing every course?",
    a: "Yes. Open Add past terms, enter each earlier term's GPA and credit hours, then add your current courses. The calculator combines both into one cumulative GPA. If a retaken class is hidden inside those totals, add its old grade under Retaking a class? to remove it.",
  },
  {
    q: "How many semesters does cumulative GPA include?",
    a: "Cumulative GPA includes every semester from the start of high school, college or university through the most recently completed term.",
  },

  {
    q: "Can I raise a low cumulative GPA?",
    a: "Yes, you can raise a low cumulative GPA, provided you still have remaining courses or are eligible to retake low-graded classes under your school's policies.",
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
    name: "College GPA Calculator",
    path: "/college-gpa-calculator",
    ready: true,
    desc: "Work out your GPA for a single semester with credit hours and a custom grading scale.",
  },
  {
    name: "CGPA to Percentage Calculator",
    path: "/cgpa-to-percentage-calculator",
    ready: true,
    desc: "Convert your CGPA to percentage or percentage to CGPA with popular formulas.",
  },
  {
    name: "Final Grade Calculator",
    path: "",
    ready: false,
    desc: "Find the score you need on your final exam to reach your target grade.",
  },
];

export default function CumulativeGpaCalculator() {
  const [data, setData] = useState(loadData);
  const [scale, setScale] = useState(loadScale);
  const [newGrade, setNewGrade] = useState({ letter: "", points: "" });
  const [scaleMsg, setScaleMsg] = useState("");
  const [tocOpen, setTocOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [reportErr, setReportErr] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
    } catch {}
  }, [data]);
  useEffect(() => {
    try {
      localStorage.setItem(SCALE_KEY, JSON.stringify(scale));
    } catch {}
  }, [scale]);

  const scaleMax = Math.max(0, ...scale.map((g) => Number(g.points) || 0)) || 4;
  const orderIssue = scale.find(
    (g, i) => i > 0 && Number(g.points) > Number(scale[i - 1].points),
  );
  const orderPrev = orderIssue ? scale[scale.indexOf(orderIssue) - 1] : null;

  useEffect(() => {
    const first = scale[0]?.letter;
    const fix = (c) =>
      c.grade === "" || scale.some((g) => g.letter === c.grade)
        ? c
        : { ...c, grade: first };
    setData((d) => {
      const semesters = d.semesters.map((s) => ({
        ...s,
        courses: s.courses.map(fix),
      }));
      const retakes = d.retakes.map(fix);
      const changed =
        semesters.some((s, i) =>
          s.courses.some((c, j) => c !== d.semesters[i].courses[j]),
        ) || retakes.some((r, i) => r !== d.retakes[i]);
      return changed ? { ...d, semesters, retakes } : d;
    });
  }, [scale]);

  const a = useMemo(() => analyze(data, scale), [data, scale]);
  const { semesters, previous, retakes, showPrev, showRetakes } = data;

  /* semester aur course handlers (koi confirm dialog nahi) */
  const updateSem = (id, patch) =>
    setData((d) => ({
      ...d,
      semesters: d.semesters.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  const addSemester = () =>
    setData((d) => ({
      ...d,
      semesters: [
        ...d.semesters,
        newSemester(`Semester ${d.semesters.length + 1}`, blankRows(3)),
      ],
    }));
  const removeSemester = (id) =>
    setData((d) => ({
      ...d,
      semesters: d.semesters.filter((s) => s.id !== id),
    }));
  const addCourse = (semId) =>
    setData((d) => ({
      ...d,
      semesters: d.semesters.map((s) =>
        s.id === semId ? { ...s, courses: [...s.courses, newCourse()] } : s,
      ),
    }));
  const updateCourse = (semId, id, patch) =>
    setData((d) => ({
      ...d,
      semesters: d.semesters.map((s) =>
        s.id !== semId
          ? s
          : {
              ...s,
              courses: s.courses.map((c) =>
                c.id === id ? { ...c, ...patch } : c,
              ),
            },
      ),
    }));
  const removeCourse = (semId, id) =>
    setData((d) => ({
      ...d,
      semesters: d.semesters.map((s) =>
        s.id === semId
          ? { ...s, courses: s.courses.filter((c) => c.id !== id) }
          : s,
      ),
    }));
  const clearAll = () => {
    const confirmClear = window.confirm(
      "Are you sure you want to clear all data?",
    );

    if (!confirmClear) return;

    setData({
      semesters: [],
      previous: [],
      retakes: [],
      showPrev: false,
      showRetakes: false,
    });
  };

  /* past terms */
  const togglePrev = () =>
    setData((d) => ({
      ...d,
      showPrev: !d.showPrev,
      previous:
        !d.showPrev && d.previous.length === 0 ? [newPast(1)] : d.previous,
    }));
  const addPrev = () =>
    setData((d) => ({
      ...d,
      previous: [...d.previous, newPast(d.previous.length + 1)],
    }));
  const updatePrev = (id, patch) =>
    setData((d) => ({
      ...d,
      previous: d.previous.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  const removePrev = (id) =>
    setData((d) => ({ ...d, previous: d.previous.filter((p) => p.id !== id) }));

  /* retakes */
  const toggleRetakes = () =>
    setData((d) => ({
      ...d,
      showRetakes: !d.showRetakes,
      retakes:
        !d.showRetakes && d.retakes.length === 0 ? [newRetake()] : d.retakes,
    }));
  const addRetake = () =>
    setData((d) => ({ ...d, retakes: [...d.retakes, newRetake()] }));
  const updateRetake = (id, patch) =>
    setData((d) => ({
      ...d,
      retakes: d.retakes.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  const removeRetake = (id) =>
    setData((d) => ({ ...d, retakes: d.retakes.filter((r) => r.id !== id) }));

  /* grading scale */
  const updatePoints = (letter, value) =>
    setScale(
      scale.map((g) =>
        g.letter === letter
          ? { ...g, points: value === "" ? "" : Number(value) }
          : g,
      ),
    );
  const removeGrade = (letter) =>
    scale.length > 1 && setScale(scale.filter((g) => g.letter !== letter));
  const addGrade = () => {
    const letter = newGrade.letter.trim();
    const points = Number(newGrade.points);
    if (
      !letter ||
      newGrade.points === "" ||
      Number.isNaN(points) ||
      points < 0
    ) {
      setScaleMsg("Enter a grade name and its points.");
      return;
    }
    if (scale.some((g) => g.letter.toLowerCase() === letter.toLowerCase())) {
      setScaleMsg(`"${letter}" is already in the list.`);
      return;
    }
    setScale(
      [...scale, { letter, points }].sort(
        (x, y) => Number(y.points) - Number(x.points),
      ),
    );
    setNewGrade({ letter: "", points: "" });
    setScaleMsg("");
  };

  const gradeOptions = scale.map((g) => (
    <option key={g.letter} value={g.letter}>
      {g.letter} · {fmtPts(Number(g.points))} pts
    </option>
  ));
  const creditOptions = CREDIT_OPTIONS.map((n) => (
    <option key={n} value={n}>
      {creditLabel(n)}
    </option>
  ));
  const toCredits = (e) =>
    e.target.value === "" ? "" : Number(e.target.value);

  const termCount = semesters.length + (showPrev ? a.pastCount : 0);
  const hiddenData =
    (!showPrev && previous.length > 0) || (!showRetakes && retakes.length > 0);
  const gpaText = a.overall.gpa.toFixed(2);
  const barWidth = Math.min(100, (a.overall.gpa / scaleMax) * 100);

  /* Report download (CSV / PDF) */
  const canReport = a.overall.credits > 0;
  const buildReport = () => ({
    gpa: a.overall.gpa,
    credits: a.overall.credits,
    points: a.overall.points,
    scaleMax,
    major:
      a.major.count > 0
        ? { gpa: a.major.gpa, credits: a.major.credits, count: a.major.count }
        : null,
    semesters: semesters
      .map((s) => {
        const st = a.semStats.get(s.id);
        return {
          name: s.name || "Untitled",
          gpa: st.gpa,
          credits: st.credits,
          points: st.points,
          courses: s.courses
            .filter(
              (c) =>
                scale.some((g) => g.letter === c.grade) &&
                Number(c.credits) > 0,
            )
            .map((c) => {
              const pts =
                Number(scale.find((g) => g.letter === c.grade).points) || 0;
              return {
                name: c.name || "Untitled course",
                grade: c.grade,
                credits: Number(c.credits),
                points: pts,
                quality: pts * Number(c.credits),
                major: c.major,
              };
            }),
        };
      })
      .filter((s) => s.courses.length > 0),
    past: showPrev
      ? previous
          .filter((p) => p.gpa !== "" && Number(p.credits) > 0)
          .map((p) => ({
            name: p.name || "Past term",
            gpa: Number(p.gpa),
            credits: Number(p.credits),
          }))
      : [],
    retakes: showRetakes
      ? retakes
          .filter(
            (r) =>
              scale.some((g) => g.letter === r.grade) && Number(r.credits) > 0,
          )
          .map((r) => ({
            name: r.name || "Retaken class",
            grade: r.grade,
            credits: Number(r.credits),
            points: Number(scale.find((g) => g.letter === r.grade).points) || 0,
          }))
      : [],
    scale: scale.map((g) => ({
      letter: g.letter,
      points: Number(g.points) || 0,
    })),
  });
  const onCsv = () => {
    setReportErr("");
    try {
      downloadCsv(buildReport());
      setReportOpen(false);
    } catch (e) {
      console.error(e);
      setReportErr("Could not create the CSV file. Please try again.");
    }
  };
  const onPdf = async (student) => {
    setReportErr("");
    setPdfBusy(true);
    try {
      await downloadPdf({ ...buildReport(), student });
      setReportOpen(false);
    } catch (e) {
      console.error(e);
      setReportErr("Could not create the PDF. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="cg-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* 1. Heading aur intro */}
      <section className="hero" aria-labelledby="cg-title">
        <h1 id="cg-title" className="hero-title">
          Cumulative GPA Calculator
        </h1>
        <p className="hero-text">
          Combine every semester into one overall GPA with this free cumulative
          GPA calculator. Add your courses, past terms, retakes and your
          university&apos;s grading scale to see the result update instantly.
        </p>
      </section>

      {/* 2. Calculator */}
      <section
        className="panel cg-panel"
        aria-label="Cumulative GPA calculator"
      >
        <header className="panel-head">
          <div>
            <p className="eyebrow">Your record</p>
            <h2>Semesters and courses</h2>
          </div>
          <div className="head-actions">
            <span className="count">
              <i className="dot-ring" />{" "}
              {`${termCount} ${termCount === 1 ? "semester" : "semesters"}`}
            </span>
            <button className="ghost" onClick={clearAll}>
              Clear all
            </button>
          </div>
        </header>

        {semesters.length === 0 && (
          <p className="empty">
            No semesters yet. Add a semester to start calculating.
          </p>
        )}

        {semesters.map((s, si) => {
          const st = a.semStats.get(s.id);
          return (
            <div className="cg-sem" key={s.id}>
              <div className="cg-sem-head">
                <span className="cg-sem-num" aria-hidden="true">
                  {si + 1}
                </span>
                <input
                  className="cg-sem-name"
                  type="text"
                  list="cg-terms"
                  maxLength={40}
                  value={s.name}
                  aria-label="Semester name"
                  placeholder="Semester name"
                  onChange={(e) => updateSem(s.id, { name: e.target.value })}
                />
                <span className="cg-sem-stat">
                  <b>{st.gpa.toFixed(2)}</b>{" "}
                  {`GPA · ${st.count} ${st.count === 1 ? "course" : "courses"}`}
                </span>
                <button
                  className="ghost"
                  onClick={() => removeSemester(s.id)}
                  aria-label={`Delete ${s.name || "semester"}`}
                >
                  Delete
                </button>
              </div>

              {s.courses.length > 0 && (
                <div className="cg-cols" aria-hidden="true">
                  <span>Course (optional)</span>
                  <span>Grade</span>
                  <span>Credits</span>
                  <span>Major</span>
                </div>
              )}
              <div className="cg-rows">
                {s.courses.map((c, i) => (
                  <div className="cg-row" key={c.id}>
                    <div className="cg-name">
                      <input
                        className="field"
                        type="text"
                        maxLength={60}
                        value={c.name}
                        aria-label="Course name"
                        placeholder={PLACEHOLDERS[i % PLACEHOLDERS.length]}
                        onChange={(e) =>
                          updateCourse(s.id, c.id, { name: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        className="cg-x"
                        onClick={() => removeCourse(s.id, c.id)}
                        aria-label={`Remove ${c.name || "course"}`}
                        title="Remove course"
                      >
                        ×
                      </button>
                    </div>
                    <Select
                      label="Letter grade"
                      value={c.grade}
                      onChange={(e) =>
                        updateCourse(s.id, c.id, { grade: e.target.value })
                      }
                    >
                      <option value="">Grade</option>
                      {gradeOptions}
                    </Select>
                    <Select
                      label="Credit hours"
                      value={c.credits}
                      onChange={(e) =>
                        updateCourse(s.id, c.id, { credits: toCredits(e) })
                      }
                    >
                      <option value="">—</option>
                      {creditOptions}
                    </Select>
                    <label className="cg-major">
                      <input
                        type="checkbox"
                        checked={c.major}
                        aria-label="Major course"
                        onChange={(e) =>
                          updateCourse(s.id, c.id, { major: e.target.checked })
                        }
                      />
                      <span className="cg-major-lbl" aria-hidden="true">
                        Major
                      </span>
                    </label>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="cg-link"
                onClick={() => addCourse(s.id)}
              >
                + Add course
              </button>
            </div>
          );
        })}

        <datalist id="cg-terms">
          {TERM_NAMES.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>

        <button className="add" onClick={addSemester}>
          <span className="plus">+</span> Add semester
        </button>

        <div className="cg-toggles">
          <button
            type="button"
            className="cg-link"
            aria-expanded={showPrev}
            onClick={togglePrev}
          >
            {showPrev ? "− Hide past terms" : "+ Add past terms"}
          </button>
          <button
            type="button"
            className="cg-link"
            aria-expanded={showRetakes}
            onClick={toggleRetakes}
          >
            {showRetakes ? "− Hide retakes" : "+ Retaking a class?"}
          </button>
        </div>
        {hiddenData && (
          <p className="cg-hint">Hidden entries are saved but not counted.</p>
        )}

        {showPrev && (
          <div className="cg-box">
            <h3>Past terms</h3>
            <p className="cg-help">
              Don&apos;t have course grades for an earlier term? Enter its GPA
              and credit hours and it is added to your cumulative GPA.
            </p>
            <div className="cg-box-cols past" aria-hidden="true">
              <span>Term</span>
              <span>GPA</span>
              <span>Credits</span>
              <span />
            </div>
            {previous.map((p) => (
              <div className="cg-brow past" key={p.id}>
                <div className="cg-f">
                  <span className="cg-f-lbl">Term</span>
                  <input
                    className="cg-in"
                    type="text"
                    maxLength={40}
                    value={p.name}
                    aria-label="Past term name"
                    onChange={(e) => updatePrev(p.id, { name: e.target.value })}
                  />
                </div>
                <div className="cg-f">
                  <span className="cg-f-lbl">GPA</span>
                  <input
                    className="cg-in"
                    type="number"
                    min="0"
                    max={scaleMax}
                    step="0.01"
                    inputMode="decimal"
                    placeholder="e.g. 3.4"
                    aria-label="Past term GPA"
                    aria-invalid={Number(p.gpa) > scaleMax}
                    value={p.gpa}
                    onChange={(e) => updatePrev(p.id, { gpa: e.target.value })}
                  />
                </div>
                <div className="cg-f">
                  <span className="cg-f-lbl">Credits</span>
                  <input
                    className="cg-in"
                    type="number"
                    min="0"
                    max="200"
                    step="0.5"
                    inputMode="decimal"
                    placeholder="e.g. 15"
                    aria-label="Past term credit hours"
                    value={p.credits}
                    onChange={(e) =>
                      updatePrev(p.id, { credits: e.target.value })
                    }
                  />
                </div>
                <button
                  type="button"
                  className="cg-bx"
                  onClick={() => removePrev(p.id)}
                  aria-label={`Remove ${p.name || "past term"}`}
                  title="Remove"
                >
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="cg-link dark" onClick={addPrev}>
              + Add past term
            </button>
          </div>
        )}

        {showRetakes && (
          <div className="cg-box">
            <h3>Retakes</h3>
            <p className="cg-help">
              Many colleges drop the old grade when you retake a class. Add the
              old attempt here and it is removed from your totals, then enter
              the new grade in your semester above. If the old attempt is
              already listed in a semester, delete it there instead. Some
              schools average both attempts, so check your catalog.
            </p>
            <div className="cg-box-cols retake" aria-hidden="true">
              <span>Class</span>
              <span>Old grade</span>
              <span>Credits</span>
              <span />
            </div>
            {retakes.map((r) => (
              <div className="cg-brow retake" key={r.id}>
                <div className="cg-f">
                  <span className="cg-f-lbl">Class</span>
                  <input
                    className="cg-in"
                    type="text"
                    maxLength={60}
                    placeholder="e.g. CHEM 101"
                    value={r.name}
                    aria-label="Retaken class"
                    onChange={(e) =>
                      updateRetake(r.id, { name: e.target.value })
                    }
                  />
                </div>
                <div className="cg-f">
                  <span className="cg-f-lbl">Old grade</span>
                  <Select
                    label="Old grade"
                    value={r.grade}
                    onChange={(e) =>
                      updateRetake(r.id, { grade: e.target.value })
                    }
                  >
                    <option value="">Grade</option>
                    {gradeOptions}
                  </Select>
                </div>
                <div className="cg-f">
                  <span className="cg-f-lbl">Credits</span>
                  <input
                    className="cg-in"
                    type="number"
                    min="0.5"
                    max="12"
                    step="0.5"
                    inputMode="decimal"
                    placeholder="e.g. 3"
                    aria-label="Retake credit hours"
                    value={r.credits}
                    onChange={(e) =>
                      updateRetake(r.id, { credits: e.target.value })
                    }
                  />
                </div>
                <button
                  type="button"
                  className="cg-bx"
                  onClick={() => removeRetake(r.id)}
                  aria-label={`Remove ${r.name || "retake"}`}
                  title="Remove"
                >
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="cg-link dark" onClick={addRetake}>
              + Add retake
            </button>
          </div>
        )}

        <footer className="panel-foot">
          <span>Changes calculate instantly</span>
          <span className="caps">GPA · out of {scaleMax.toFixed(2)}</span>
        </footer>
      </section>

      {/* Custom grading scale */}
      <details className="scale-editor">
        <summary>
          Customize grading scale
          {orderIssue && <span className="se-flag">Check scale</span>}
        </summary>
        <div className="se-body">
          <p className="se-help">
            Change the grade points to match your university. Your GPA is shown
            out of the highest grade point in this list. This scale is shared
            with the College GPA Calculator.
          </p>
          <div className="se-presets">
            <button
              type="button"
              className="se-btn"
              onClick={() => setScale(DEFAULT_SCALE)}
            >
              Standard 4.0
            </button>
            <button
              type="button"
              className="se-btn"
              onClick={() => setScale(SCALE_5)}
            >
              5.0 scale
            </button>
          </div>
          {orderIssue && (
            <p className="se-warn" role="status">
              &quot;{orderIssue.letter}&quot; ({orderIssue.points}) has more
              points than &quot;{orderPrev.letter}&quot; ({orderPrev.points}).
              GPA is shown out of the highest value, so a typo here changes the
              scale.
            </p>
          )}
          <div className="se-rows">
            {scale.map((g) => (
              <div
                className={g === orderIssue ? "se-row bad" : "se-row"}
                key={g.letter}
              >
                <span className="se-letter">{g.letter}</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={`Grade points for ${g.letter}`}
                  value={g.points}
                  onChange={(e) => updatePoints(g.letter, e.target.value)}
                />
                <button
                  type="button"
                  className="se-x"
                  onClick={() => removeGrade(g.letter)}
                  disabled={scale.length < 2}
                  aria-label={`Remove grade ${g.letter}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="se-add">
            <input
              type="text"
              maxLength={4}
              placeholder="Grade (e.g. A+)"
              aria-label="New grade letter"
              value={newGrade.letter}
              onChange={(e) =>
                setNewGrade({ ...newGrade, letter: e.target.value })
              }
            />
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="Points"
              aria-label="New grade points"
              value={newGrade.points}
              onChange={(e) =>
                setNewGrade({ ...newGrade, points: e.target.value })
              }
            />
            <button type="button" className="se-btn" onClick={addGrade}>
              Add grade
            </button>
          </div>
          {scaleMsg && (
            <p className="se-msg" role="alert">
              {scaleMsg}
            </p>
          )}
        </div>
      </details>

      {/* Results */}
      <section className="results" aria-label="Cumulative GPA result">
        <div className="gpa-card">
          <div className="gpa-top">
            <span className="eyebrow">Cumulative GPA</span>
            <span className="live">
              <i className="dot" /> Live
            </span>
          </div>
          <div className="gpa-value" data-testid="cgpa">
            {gpaText} <small>/ {scaleMax.toFixed(2)}</small>
          </div>
          <div
            className="bar"
            role="progressbar"
            aria-valuenow={a.overall.gpa}
            aria-valuemin={0}
            aria-valuemax={scaleMax}
          >
            <div className="bar-fill" style={{ width: `${barWidth}%` }} />
          </div>
          <p className="gpa-note">Credit-hour weighted · updates instantly</p>
        </div>

        <div className="totals-card">
          <div className="totals-top">
            <span className="eyebrow muted">Overall totals</span>
            <span className="muted small">
              {termCount} {termCount === 1 ? "term" : "terms"}
            </span>
          </div>
          <div className="totals-grid">
            <div>
              <p className="muted">Total Credit Hours</p>
              <strong data-testid="total-credits">
                {fmtCr(a.overall.credits)}
              </strong>
            </div>
            <div>
              <p className="muted">Total Quality Points</p>
              <strong data-testid="total-points">
                {fmtPts(a.overall.points)}
              </strong>
            </div>
          </div>
          <p className="muted small">
            {a.retakeCount > 0
              ? `${a.retakeCount} old ${a.retakeCount === 1 ? "attempt is" : "attempts are"} removed from your totals.`
              : "Every course contributes according to its credit hours."}
          </p>
        </div>
      </section>

      {(a.major.count > 0 || termCount > 1) && (
        <section
          className="cg-more"
          aria-label="Major GPA and semester breakdown"
        >
          {a.major.count > 0 && (
            <div className="cg-card">
              <p className="eyebrow muted">Major GPA</p>
              <p className="cg-big" data-testid="major-gpa">
                {a.major.gpa.toFixed(2)} <small>/ {scaleMax.toFixed(2)}</small>
              </p>
              <p className="muted small">
                {a.major.count} major{" "}
                {a.major.count === 1 ? "course" : "courses"} ·{" "}
                {fmtCr(a.major.credits)} credits
              </p>
            </div>
          )}
          {termCount > 1 && (
            <div className="cg-card">
              <p className="eyebrow muted">Semester breakdown</p>
              <ul className="cg-break">
                {semesters.map((s) => {
                  const st = a.semStats.get(s.id);
                  return (
                    <li key={s.id}>
                      <span>{s.name || "Untitled"}</span>
                      <span>{fmtCr(st.credits)} credits</span>
                      <strong>{st.gpa.toFixed(2)}</strong>
                    </li>
                  );
                })}
                {showPrev &&
                  previous
                    .filter((p) => p.gpa !== "" && Number(p.credits) > 0)
                    .map((p) => (
                      <li key={p.id}>
                        <span>{p.name || "Past term"}</span>
                        <span>{fmtCr(Number(p.credits))} credits</span>
                        <strong>{(Number(p.gpa) || 0).toFixed(2)}</strong>
                      </li>
                    ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {/* Report download */}
      <section className="cg-report" aria-label="Download report">
        <div className="cg-report-text">
          <h2 className="cg-report-title">Download your report</h2>
          <p>
            Save your cumulative GPA, every semester and the totals as a PDF or
            as a spreadsheet (CSV).
          </p>
        </div>
        <div className="cg-report-btns">
          <div className="cg-report-btns">
            <button
              type="button"
              className="cg-btn"
              onClick={() => {
                setReportErr("");
                setReportOpen(true);
              }}
              disabled={!canReport}
            >
              Download report
            </button>
          </div>
        </div>
        {reportErr && (
          <p className="cg-report-err" role="alert">
            {reportErr}
          </p>
        )}
        <ReportDialog
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          onPdf={onPdf}
          onCsv={onCsv}
          pdfBusy={pdfBusy}
          error={reportErr}
          gpa={a.overall.gpa}
          scaleMax={scaleMax}
          credits={fmtCr(a.overall.credits)}
          points={fmtPts(a.overall.points)}
        />
      </section>

      {/* 3. On This Page */}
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

      {/* 4. SEO content */}
      <article className="content cg-content">
        <section aria-labelledby="what-is-cumulative-gpa">
          <h2 id="what-is-cumulative-gpa">What is cumulative GPA?</h2>
          <p>
            <strong>Cumulative GPA</strong> is the average of all grades earned
            in your academic career, from the beginning of your studies until
            the present time.It is the single number that summarizes your
            academic performance across all courses and all semesters. It is
            calculated by dividing your total grade points earned by your total
            credit hours attempted.
          </p>

          <h3>Cumulative GPA vs. semester GPA</h3>
          <p>
            A semester GPA covers one term only. Your cumulative GPA combines
            all terms, which is why it moves slowly once you have many credits.
            To check a single term, use our{" "}
            <Link className="links" to="/college-gpa-calculator">
              College GPA Calculator
            </Link>
            .
          </p>
        </section>

        <section aria-labelledby="use-the-calculator">
          <h2 id="use-the-calculator">
            How to find the cumulative GPA with the calculator?
          </h2>
          <ol>
            <li>
              <strong>Add a semester.</strong> Press Add semester and name it
              Fall, Spring, Summer, or Semester 1, 2, 3.
            </li>
            <li>
              <strong>Enter your courses.</strong> Pick the grade and the credit
              hours, from 0.5 to 12 credits per course. Tick Major for courses
              in your major.
            </li>
            <li>
              <strong>Add past terms.</strong> If you only know the totals, open
              Add past terms and enter each earlier term&apos;s GPA and credit
              hours.
            </li>
            <li>
              <strong>Handle retakes.</strong> Open Retaking a class? and add
              the old attempt so it is removed from your totals.
            </li>
            <li>
              <strong>Set your grading scale.</strong> Open Customize grading
              scale to match your university.
            </li>
          </ol>
          <p>
            Your cumulative GPA, total credit hours and total quality points
            update instantly as you type.
          </p>
        </section>

        <section aria-labelledby="calculate-cumulative-gpa">
          <h2 id="calculate-cumulative-gpa">
            How to calculate cumulative GPA, with an example
          </h2>
          <p>
            Add up the quality points from every course, then divide by the
            total credit hours. Quality points are the grade points of a course
            multiplied by its credit hours.
          </p>
          <p className="formula">
            Cumulative GPA = Total quality points ÷ Total credit hours
          </p>

          <h3>Example with two semesters</h3>
          <p>The calculator above starts with this same example.</p>
          <div className="table-wrap wide">
            <table>
              <caption className="sr-only">
                Cumulative GPA example with two semesters
              </caption>
              <thead>
                <tr>
                  <th scope="col">Course</th>
                  <th scope="col" className="num">
                    Grade
                  </th>
                  <th scope="col" className="num">
                    Credits
                  </th>
                  <th scope="col" className="num">
                    Quality points
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="grp">
                  <th scope="rowgroup" colSpan={4}>
                    Semester 1
                  </th>
                </tr>
                <tr>
                  <td>Calculus I</td>
                  <td className="num">A (4.0)</td>
                  <td className="num">4</td>
                  <td className="num">16.0</td>
                </tr>
                <tr>
                  <td>English Composition</td>
                  <td className="num">B+ (3.3)</td>
                  <td className="num">3</td>
                  <td className="num">9.9</td>
                </tr>
                <tr>
                  <td>Intro to Psychology</td>
                  <td className="num">B (3.0)</td>
                  <td className="num">3</td>
                  <td className="num">9.0</td>
                </tr>
                <tr className="sub">
                  <td colSpan={2}>Semester 1 total</td>
                  <td className="num">10</td>
                  <td className="num">34.9</td>
                </tr>
                <tr className="grp">
                  <th scope="rowgroup" colSpan={4}>
                    Semester 2
                  </th>
                </tr>
                <tr>
                  <td>Statistics</td>
                  <td className="num">A- (3.7)</td>
                  <td className="num">3</td>
                  <td className="num">11.1</td>
                </tr>
                <tr>
                  <td>Biology</td>
                  <td className="num">B (3.0)</td>
                  <td className="num">4</td>
                  <td className="num">12.0</td>
                </tr>
                <tr>
                  <td>World History</td>
                  <td className="num">A (4.0)</td>
                  <td className="num">3</td>
                  <td className="num">12.0</td>
                </tr>
                <tr className="sub">
                  <td colSpan={2}>Semester 2 total</td>
                  <td className="num">10</td>
                  <td className="num">35.1</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colSpan={2}>
                    Both semesters
                  </th>
                  <td className="num">20</td>
                  <td className="num">70.0</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p>
            Semester 1 GPA = 34.9 ÷ 10 = 3.49 and Semester 2 GPA = 35.1 ÷ 10 =
            3.51. Cumulative GPA = (34.9 + 35.1) ÷ (10 + 10) = 70.0 ÷ 20 ={" "}
            <strong>3.50</strong>.
          </p>

          <h3>Why you cannot simply average semester GPAs</h3>
          <p>
            Semesters with more credits carry more weight. If you earned a 3.0
            over 12 credits and a 4.0 over 6 credits, the plain average of the
            two GPAs is 3.50. The correct cumulative GPA is (36 + 24) ÷ 18 ={" "}
            <strong>3.33</strong>.
          </p>
        </section>

        <section aria-labelledby="semester-impact">
          <h2 id="semester-impact">
            How much can one semester change your cumulative GPA?
          </h2>
          <p>
            It depends on how many credits you have already earned. The more
            credits behind your cumulative GPA, the less one semester can move
            it. The new cumulative GPA is (current quality points + new quality
            points) ÷ (current credits + new credits).
          </p>

          <h3>Example: starting from a 3.00 cumulative GPA</h3>
          <p>
            The table shows the cumulative GPA after one more 15-credit
            semester.
          </p>
          <div className="table-wrap wide">
            <table>
              <caption className="sr-only">
                Effect of one 15-credit semester on a 3.00 cumulative GPA
              </caption>
              <thead>
                <tr>
                  <th scope="col">Credits earned so far</th>
                  <th scope="col" className="num">
                    After a 4.0 semester
                  </th>
                  <th scope="col" className="num">
                    After a 2.0 semester
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>15</td>
                  <td className="num">3.50</td>
                  <td className="num">2.50</td>
                </tr>
                <tr>
                  <td>30</td>
                  <td className="num">3.33</td>
                  <td className="num">2.67</td>
                </tr>
                <tr>
                  <td>60</td>
                  <td className="num">3.20</td>
                  <td className="num">2.80</td>
                </tr>
                <tr>
                  <td>90</td>
                  <td className="num">3.14</td>
                  <td className="num">2.86</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            A perfect semester lifts a 3.00 by half a point after 15 credits,
            but by only about 0.14 after 90 credits.
          </p>

          <h3>How to calculate your target cumulative GPA?</h3>
          <p>
            To see what you need in the next term, rearrange the same formula:
          </p>
          <p className="formula">
            Required semester GPA = (Target × (Credits + New credits) − Current
            quality points) ÷ New credits
          </p>
          <p>
            Say you have a 3.20 on 60 credits and want a 3.40 with 15 new
            credits. You would need (3.40 × 75 − 192) ÷ 15 = 4.20, which is not
            possible on a 4.0 scale. Spread over 30 new credits, you need (3.40
            × 90 − 192) ÷ 30 = 3.80. To test your own plan, add a future
            semester above with the grades you expect and watch the cumulative
            GPA change.
          </p>
        </section>
      </article>

      {/* 5. FAQs */}
      <section
        className="faq cg-faq"
        id="cgpa-faqs"
        aria-labelledby="cgpa-faq-title"
      >
        <h2 id="cgpa-faq-title">Frequently asked questions</h2>
        {FAQS.map((f) => (
          <details key={f.q} className="faq-item">
            <summary>
              <h3>{f.q}</h3>
            </summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      {/* 6. Related calculators */}
      <section
        className="cg-related"
        id="related-calculators"
        aria-labelledby="related-title"
      >
        <h2 id="related-title">Related calculators</h2>
        <div className="cg-rel-grid">
          {RELATED.map((r) => {
            const body = (
              <>
                <h3>{r.name}</h3>
                <p>{r.desc}</p>
                <span className="cg-rel-go">
                  {r.ready ? "Open calculator" : "Coming soon"}
                </span>
              </>
            );
            return r.ready ? (
              <Link key={r.name} to={r.path} className="cg-rel">
                {body}
              </Link>
            ) : (
              <div key={r.name} className="cg-rel off">
                {body}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
