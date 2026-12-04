import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SeoContent from "../components/Seocontent.jsx";
import ReportDialog from "../components/ReportDialog.jsx";

const GRADES = [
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

const SCALE_KEY = "mr-calculate-scale";
const SCALE_5 = [
  { letter: "A", points: 5 },
  { letter: "B", points: 4 },
  { letter: "C", points: 3 },
  { letter: "D", points: 2 },
  { letter: "E", points: 1 },
  { letter: "F", points: 0 },
];

const TOC = [
  ["what-is", "What is college GPA?"],
  ["how-to-use", "How to use the college GPA calculator"],
  ["semester-vs-cumulative-gpa", "Semester GPA vs cumulative GPA"],
  ["how-to-calc", "How to calculate college GPA"],
  ["semester-impact", "How do credit hours affect your college GPA?"],
  ["good-gpa", "What is a good GPA?"],
];
const fmtPts = (n) =>
  Number.isInteger(n) ? n.toFixed(1) : String(+n.toFixed(2));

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
  return GRADES;
}
const CREDITS = [
  0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 11, 12,
];
const STORAGE_KEY = "mr-calculate-courses";

let nextId = 100;
const newCourse = (name = "", grade = "A", credits = 3) => ({
  id: nextId++,
  name,
  grade,
  credits,
});

const DEFAULTS = [
  { id: 1, name: "Foundations of Biology", grade: "A", credits: 4 },
  { id: 2, name: "Applied Statistics", grade: "B", credits: 3 },
  { id: 3, name: "World Literature", grade: "A", credits: 3 },
];

function loadCourses() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {}
  return DEFAULTS;
}

const Chevron = () => (
  <span className="chev" aria-hidden="true">
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  </span>
);

const TrashIcon = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
  </svg>
);

function GpaCalculator() {
  const [courses, setCourses] = useState(loadCourses);
  const [reportOpen, setReportOpen] = useState(false);
  const [hidden_result, setHidden_result] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
    } catch {}
  }, [courses]);
  const [scale, setScale] = useState(loadScale);
  useEffect(() => {
    try {
      localStorage.setItem(SCALE_KEY, JSON.stringify(scale));
    } catch {}
  }, [scale]);

  const pointsOf = (letter) =>
    Number(scale.find((g) => g.letter === letter)?.points) || 0;
  const scaleMax = Math.max(0, ...scale.map((g) => Number(g.points) || 0)) || 4;
  const orderIssue = scale.find(
    (g, i) => i > 0 && Number(g.points) > Number(scale[i - 1].points),
  );
  const orderPrev = orderIssue ? scale[scale.indexOf(orderIssue) - 1] : null;

  useEffect(() => {
    const first = scale[0]?.letter;
    setCourses((cs) => {
      let changed = false;
      const next = cs.map((c) => {
        if (scale.some((g) => g.letter === c.grade)) return c;
        changed = true;
        return { ...c, grade: first };
      });
      return changed ? next : cs;
    });
  }, [scale]);
  useEffect(() => {
    setHidden_result(courses.length === 0);
  }, [courses]);
  const [newGrade, setNewGrade] = useState({ letter: "", points: "" });
  const [scaleMsg, setScaleMsg] = useState("");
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
        (a, b) => Number(b.points) - Number(a.points),
      ),
    );
    setNewGrade({ letter: "", points: "" });
    setScaleMsg("");
  };

  const { gpa, totalCredits, totalPoints } = useMemo(() => {
    const totalCredits = courses.reduce((s, c) => s + c.credits, 0);
    const totalPoints = courses.reduce(
      (s, c) => s + pointsOf(c.grade) * c.credits,
      0,
    );
    return {
      totalCredits,
      totalPoints,
      gpa: totalCredits ? totalPoints / totalCredits : 0,
    };
  }, [courses, scale]);

  const reportData = {
    courses: courses.map((c) => ({
      name: c.name,
      grade: c.grade,
      points: pointsOf(c.grade),
      credits: c.credits,
    })),
    gpa,
    totalCredits,
    totalPoints,
    scale: scale.map((g) => ({
      letter: g.letter,
      points: Number(g.points) || 0,
    })),
    scaleMax,
  };

  const update = (id, field, value) =>
    setCourses((cs) =>
      cs.map((c) => (c.id === id ? { ...c, [field]: value } : c)),
    );
  const remove = (id) => setCourses((cs) => cs.filter((c) => c.id !== id));
  const add = () => setCourses((cs) => [...cs, newCourse()]);
  const clearAll = () => setCourses([]);

  const n = courses.length;
  const courseLabel = `${n} ${n === 1 ? "course" : "courses"}`;

  function loadResults() {
    clearAll();
    setHidden_result(true);
  }

  return (
    <>
      <main className="page">
        <section className="hero" aria-labelledby="hero-title">
          <h1 id="hero-title" className="hero-title">
            College GPA Calculator
          </h1>
          <p className="hero-text">
            Calculate your college GPA quickly and easily with the{" "}
            <strong>College GPA Calculator</strong>. Enter your course grades
            and credit hours to find your Grade Point Average (GPA).
          </p>
        </section>
        <section className="panel">
          <header className="panel-head">
            <div>
              <p className="eyebrow">Your semester</p>
              <h2>Your courses</h2>
            </div>
            <div className="head-actions">
              <span className="count">
                <i className="dot-ring" /> {courseLabel}
              </span>
              <button className="ghost" onClick={loadResults} disabled={!n}>
                <TrashIcon size={18} /> Clear all
              </button>
            </div>
          </header>

          <div className="cols">
            <span>Course (optional)</span>
            <span>Letter grade</span>
            <span>Credit hours</span>
            <span className="center">Remove</span>
          </div>

          <div className="rows">
            {n === 0 && (
              <p className="empty">
                No courses yet. Add a course to start calculating.
              </p>
            )}
            {courses.map((c) => (
              <div className="row" key={c.id}>
                <input
                  className="field"
                  type="text"
                  value={c.name}
                  placeholder="Course name"
                  aria-label="Course name"
                  onChange={(e) => update(c.id, "name", e.target.value)}
                />
                <label className="select">
                  <select
                    value={c.grade}
                    aria-label="Letter grade"
                    onChange={(e) => update(c.id, "grade", e.target.value)}
                  >
                    {scale.map((g) => (
                      <option key={g.letter} value={g.letter}>
                        {g.letter} · {fmtPts(Number(g.points))} pts
                      </option>
                    ))}
                  </select>
                  <Chevron />
                </label>
                <label className="select">
                  <select
                    value={c.credits}
                    aria-label="Credit hours"
                    onChange={(e) =>
                      update(c.id, "credits", Number(e.target.value))
                    }
                  >
                    {CREDITS.map((cr) => (
                      <option key={cr} value={cr}>
                        {cr} {cr === 1 ? "credit" : "credits"}
                      </option>
                    ))}
                  </select>
                  <Chevron />
                </label>
                <button
                  className="icon-btn"
                  onClick={() => {
                    remove(c.id);
                  }}
                  aria-label={`Remove ${c.name || "course"}`}
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </div>

          <button
            className="add"
            onClick={() => {
              add();
              setHidden_result(false);
            }}
          >
            <span className="plus">+</span> Add Course
          </button>

          <footer className="panel-foot">
            <span>Changes calculate instantly</span>
            <span className="caps">GPA · out of {scaleMax.toFixed(2)}</span>
          </footer>
        </section>

        <details className="scale-editor">
          <summary>Customize grading scale</summary>
          <div className="se-body">
            <p className="se-help">
              Change the grade points to match your university. Your GPA is
              shown out of the highest grade point in this list.
            </p>
            <div className="se-presets">
              <button
                type="button"
                className="se-btn"
                onClick={() => setScale(GRADES)}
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
                "{orderIssue.letter}" ({orderIssue.points}) has more points than
                "{orderPrev.letter}" ({orderPrev.points}). GPA is shown out of
                the highest value, so a typo here changes the scale. Fix the
                value or press "Standard 4.0" to reset.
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

        {/* Results  */}
        <section className={hidden_result ? "results hide" : "results"}>
          <div className="gpa-card">
            <div className="gpa-top">
              <span className="eyebrow">Current GPA</span>
              <span className="live">
                <i className="dot" /> Live
              </span>
            </div>
            <div className="gpa-value">
              {gpa.toFixed(2)} <small>/ {scaleMax.toFixed(2)}</small>
            </div>
            <div
              className="bar"
              role="progressbar"
              aria-valuenow={gpa}
              aria-valuemin={0}
              aria-valuemax={scaleMax}
            >
              <div
                className="bar-fill"
                style={{ width: `${(gpa / scaleMax) * 100}%` }}
              />
            </div>
            <p className="gpa-note">Credit-hour weighted · updates instantly</p>
          </div>

          <div className="totals-card">
            <div className="totals-top">
              <span className="eyebrow muted">Semester totals</span>
              <span className="muted small">{courseLabel}</span>
            </div>
            <div className="totals-grid">
              <div>
                <p className="muted">Total Credit Hours</p>
                <strong>{totalCredits}</strong>
              </div>
              <div>
                <p className="muted">Total Quality Points</p>
                <strong>{fmtPts(totalPoints)}</strong>
              </div>
            </div>
            <p className="muted small">
              Every course contributes according to its credit hours.
            </p>
          </div>
        </section>

        {/* Report  */}
        <div className="report-bar">
          <button
            className="btn btn-dark"
            onClick={() => setReportOpen(true)}
            disabled={n === 0}
          >
            Download PDF report
          </button>
          <p>
            Get a simple report with your GPA, credit hours and course details,
            ready to print or share.
          </p>
        </div>

        <ReportDialog
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          data={reportData}
        />

        {/* onthispage  */}
        <nav
          className={tocOpen ? "otp" : "otp closed"}
          aria-label="On this page"
        >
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

        <SeoContent />
      </main>
    </>
  );
}
export default GpaCalculator;
