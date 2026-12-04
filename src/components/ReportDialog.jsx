import { useEffect, useRef, useState } from "react";

const FIELDS = [
  {
    key: "name",
    label: "Student Name",
    required: true,
    autoComplete: "name",
    placeholder: "e.g. James",
  },
  { key: "rollNumber", label: "Roll Number", placeholder: "e.g. 21-CS-045" },
  {
    key: "college",
    label: "College/University",
    required: true,
    placeholder: "e.g. Example College/University",
  },
  {
    key: "department",
    label: "Department",
    required: true,
    placeholder: "e.g. Computer Science",
  },
  {
    key: "degree",
    label: "Degree",
    required: true,
    list: "rd-degrees",
    placeholder: "e.g. BS Computer Science",
  },
  {
    key: "semester",
    label: "Semester",
    required: true,
    placeholder: "e.g. 3rd Semester or Fall 2026",
  },
];

const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.key, ""]));
const DEGREES = [
  "BS",
  "BSc",
  "BE",
  "BTech",
  "BBA",
  "BCom",
  "MBBS",
  "BDS",
  "MS",
  "MSc",
  "MBA",
  "PhD",
];

export default function ReportDialog({
  open,
  onClose,
  onPdf,
  onCsv,
  pdfBusy,
  error,
}) {
  const ref = useRef(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: "" }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const er = {};
    FIELDS.filter((f) => f.required).forEach((f) => {
      if (!values[f.key].trim())
        er[f.key] = `Please enter ${f.label.toLowerCase()}.`;
    });
    setErrors(er);
    if (Object.keys(er).length) return;

    const student = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, v.trim()]),
    );
    onPdf(student); // parent PDF banata hai aur success par dialog band karta hai
  };

  return (
    <dialog
      ref={ref}
      className="rd"
      aria-labelledby="rd-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && !pdfBusy && onClose()}
    >
      <form className="rd-form" onSubmit={onSubmit} noValidate>
        <div className="rd-head">
          <h2 id="rd-title">Download report</h2>
          <button
            type="button"
            className="rd-x"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <p className="rd-note">
          Student details are printed on the PDF. The CSV downloads without
          them.
        </p>

        <div className="rd-grid">
          {FIELDS.map((f) => (
            <div key={f.key} className="rd-field">
              <label htmlFor={`rd-${f.key}`}>
                {f.label}
                {f.required ? (
                  <span aria-hidden="true"> *</span>
                ) : (
                  <em> (optional)</em>
                )}
              </label>
              <input
                id={`rd-${f.key}`}
                name={f.key}
                type="text"
                maxLength={80}
                list={f.list}
                autoComplete={f.autoComplete || "off"}
                placeholder={f.placeholder}
                value={values[f.key]}
                onChange={onChange}
                aria-required={f.required || undefined}
                aria-invalid={!!errors[f.key]}
                aria-describedby={errors[f.key] ? `rd-${f.key}-err` : undefined}
              />
              {errors[f.key] && (
                <span id={`rd-${f.key}-err`} className="rd-error">
                  {errors[f.key]}
                </span>
              )}
            </div>
          ))}
        </div>

        <datalist id="rd-degrees">
          {DEGREES.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>

        {error && (
          <p className="rd-alert" role="alert">
            {error}
          </p>
        )}

        <div className="rd-actions">
          <button
            type="button"
            className="btn btn-soft"
            onClick={onClose}
            disabled={pdfBusy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-soft"
            onClick={onCsv}
            disabled={pdfBusy}
          >
            Download CSV
          </button>
          <button type="submit" className="btn btn-dark" disabled={pdfBusy}>
            {pdfBusy ? "Creating PDF..." : "Download PDF"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
