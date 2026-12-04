const MARGIN = 20;
const PAGE_W = 210;
const PAGE_H = 297;

const num = (n) => String(+Number(n).toFixed(2)); // 16, 9.9, 3.7
const fix2 = (n) => Number(n).toFixed(2);
const dateText = (d) =>
  d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const stamp = (d) => d.toISOString().slice(0, 10);

/* ---------- CSV ---------- */
const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
// User ke likhe text ko spreadsheet formula ban'ne se rokta hai (=, +, -, @ se shuru hone par)
const textCell = (v) => {
  const t = String(v ?? "")
    .replace(/[\r\n]+/g, " ")
    .trim();
  return /^[=+\-@\t]/.test(t) ? `'${t}` : t;
};
const line = (...cells) => cells.map(csvCell).join(",");

export function buildCsv(r, now = new Date()) {
  const out = [];
  out.push(line("Cumulative GPA Report"));
  out.push(line("Generated", stamp(now)));
  out.push("");
  out.push(line("Summary"));
  out.push(line("Cumulative GPA", fix2(r.gpa)));
  out.push(line("GPA scale (out of)", fix2(r.scaleMax)));
  out.push(line("Total credit hours", num(r.credits)));
  out.push(line("Total quality points", num(r.points)));
  if (r.major) {
    out.push(line("Major GPA", fix2(r.major.gpa)));
    out.push(line("Major credit hours", num(r.major.credits)));
  }

  out.push("");
  out.push(line("Courses"));
  out.push(
    line(
      "Semester",
      "Course",
      "Grade",
      "Grade points",
      "Credit hours",
      "Quality points",
      "Major",
    ),
  );
  r.semesters.forEach((s) =>
    s.courses.forEach((c) =>
      out.push(
        line(
          textCell(s.name),
          textCell(c.name),
          textCell(c.grade),
          num(c.points),
          num(c.credits),
          num(c.points * c.credits),
          c.major ? "Yes" : "No",
        ),
      ),
    ),
  );

  out.push("");
  out.push(line("Semester summary"));
  out.push(
    line("Semester", "Courses", "Credit hours", "Quality points", "GPA"),
  );
  r.semesters.forEach((s) =>
    out.push(
      line(
        textCell(s.name),
        s.courses.length,
        num(s.credits),
        num(s.points),
        fix2(s.gpa),
      ),
    ),
  );

  if (r.past.length) {
    out.push("");
    out.push(line("Past terms (included in the totals)"));
    out.push(line("Past term", "GPA", "Credit hours", "Quality points"));
    r.past.forEach((p) =>
      out.push(
        line(
          textCell(p.name),
          fix2(p.gpa),
          num(p.credits),
          num(p.gpa * p.credits),
        ),
      ),
    );
  }

  if (r.retakes.length) {
    out.push("");
    out.push(line("Retaken classes (old attempts removed from the totals)"));
    out.push(
      line(
        "Class",
        "Old grade",
        "Grade points",
        "Credit hours",
        "Quality points removed",
      ),
    );
    r.retakes.forEach((c) =>
      out.push(
        line(
          textCell(c.name),
          textCell(c.grade),
          num(c.points),
          num(c.credits),
          num(c.points * c.credits),
        ),
      ),
    );
  }

  out.push("");
  out.push(line("Grade scale used"));
  out.push(line("Grade", "Grade points"));
  r.scale.forEach((g) => out.push(line(textCell(g.letter), num(g.points))));

  return out.join("\r\n") + "\r\n";
}

export function downloadCsv(r, now = new Date()) {
  // BOM: Excel UTF-8 text sahi padhe
  const blob = new Blob(["\uFEFF" + buildCsv(r, now)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cumulative-gpa-report-${stamp(now)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- PDF ---------- */
// Built-in PDF fonts sirf Latin characters support karte hain
const clean = (s) =>
  String(s ?? "")
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?")
    .replace(/\s+/g, " ")
    .trim();

export async function buildPdf(r, now = new Date()) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

  const base = {
    theme: "grid",
    margin: { left: MARGIN, right: MARGIN, bottom: 22 },
    styles: {
      font: "helvetica",
      fontSize: 9.5,
      textColor: 0,
      lineColor: [130, 130, 130],
      lineWidth: 0.2,
      cellPadding: 2,
    },
    headStyles: { fillColor: [235, 235, 235], textColor: 0, fontStyle: "bold" },
    footStyles: { fillColor: [235, 235, 235], textColor: 0, fontStyle: "bold" },
  };
  const heading = (text, y) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(0);
    doc.text(text, MARGIN, y);
  };
  const ensureSpace = (y, needed) => {
    if (y + needed > PAGE_H - 22) {
      doc.addPage();
      return MARGIN;
    }
    return y;
  };
  const after = () => doc.lastAutoTable.finalY;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(0);
  doc.text("Cumulative GPA Report", PAGE_W / 2, 24, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(`Generated on ${dateText(now)}`, PAGE_W / 2, 30, {
    align: "center",
  });
  doc.setDrawColor(0);
  doc.setLineWidth(0.4);
  doc.line(MARGIN, 34, PAGE_W - MARGIN, 34);

  /* Summary */
  /* Student details */
  let top = 44;
  if (r.student) {
    const s = r.student;
    const rows = [
      ["Student Name", clean(s.name)],
      ["Roll Number", clean(s.rollNumber)],
      ["College/University", clean(s.college)],
      ["Department", clean(s.department)],
      ["Degree", clean(s.degree)],
      ["Semester", clean(s.semester)],
    ].filter(([, v]) => v);
    autoTable(doc, {
      ...base,
      startY: 39,
      body: rows,
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 55, fillColor: [245, 245, 245] },
      },
    });
    top = after() + 10;
  }

  /* Summary */
  heading("Result Summary", top);
  const summary = [
    ["Cumulative GPA", `${fix2(r.gpa)} / ${fix2(r.scaleMax)}`],
    ["Total Credit Hours", num(r.credits)],
    ["Total Quality Points", num(r.points)],
    ["Semesters", String(r.semesters.length + r.past.length)],
  ];
  if (r.major)
    summary.push([
      "Major GPA",
      `${fix2(r.major.gpa)} / ${fix2(r.scaleMax)}  (${r.major.count} courses, ${num(r.major.credits)} credits)`,
    ]);
  autoTable(doc, {
    ...base,
    startY: top + 3,
    body: summary,
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 55, fillColor: [245, 245, 245] },
    },
    didParseCell: (d) => {
      if (d.section === "body" && d.row.index === 0) {
        d.cell.styles.fontStyle = "bold";
        d.cell.styles.fontSize = 12;
      }
    },
  });
  /* Semesters */
  r.semesters.forEach((s) => {
    const y = ensureSpace(after() + 10, 40);
    heading(
      `${clean(s.name) || "Semester"} | GPA ${fix2(s.gpa)} | ${s.courses.length} ${s.courses.length === 1 ? "course" : "courses"} | ${num(s.credits)} credits`,
      y,
    );
    autoTable(doc, {
      ...base,
      startY: y + 3,
      head: [
        [
          "Course",
          "Grade",
          "Grade Points",
          "Credit Hours",
          "Quality Points",
          "Major",
        ],
      ],
      body: s.courses.map((c, i) => [
        clean(c.name) || `Course ${i + 1}`,
        clean(c.grade),
        num(c.points),
        num(c.credits),
        num(c.points * c.credits),
        c.major ? "Yes" : "",
      ]),
      foot: [["Total", "", "", num(s.credits), num(s.points), ""]],
      showFoot: "lastPage",
      columnStyles: {
        1: { halign: "center", cellWidth: 20 },
        2: { halign: "center", cellWidth: 26 },
        3: { halign: "center", cellWidth: 26 },
        4: { halign: "center", cellWidth: 28 },
        5: { halign: "center", cellWidth: 16 },
      },
      didParseCell: (d) => {
        if (
          (d.section === "head" || d.section === "foot") &&
          d.column.index > 0
        )
          d.cell.styles.halign = "center";
      },
    });
  });

  /* Past terms */
  if (r.past.length) {
    const y = ensureSpace(after() + 10, 35);
    heading("Past Terms (included in the totals)", y);
    autoTable(doc, {
      ...base,
      startY: y + 3,
      head: [["Past Term", "GPA", "Credit Hours", "Quality Points"]],
      body: r.past.map((p) => [
        clean(p.name) || "Past term",
        fix2(p.gpa),
        num(p.credits),
        num(p.gpa * p.credits),
      ]),
      columnStyles: {
        1: { halign: "center" },
        2: { halign: "center" },
        3: { halign: "center" },
      },
      didParseCell: (d) => {
        if (d.section === "head" && d.column.index > 0)
          d.cell.styles.halign = "center";
      },
    });
  }

  /* Retakes */
  if (r.retakes.length) {
    const y = ensureSpace(after() + 10, 35);
    heading("Retaken Classes (old attempts removed from the totals)", y);
    autoTable(doc, {
      ...base,
      startY: y + 3,
      head: [
        [
          "Class",
          "Old Grade",
          "Grade Points",
          "Credit Hours",
          "Quality Points Removed",
        ],
      ],
      body: r.retakes.map((c, i) => [
        clean(c.name) || `Class ${i + 1}`,
        clean(c.grade),
        num(c.points),
        num(c.credits),
        num(c.points * c.credits),
      ]),
      columnStyles: {
        1: { halign: "center" },
        2: { halign: "center" },
        3: { halign: "center" },
        4: { halign: "center" },
      },
      didParseCell: (d) => {
        if (d.section === "head" && d.column.index > 0)
          d.cell.styles.halign = "center";
      },
    });
  }

  /* Notes */
  const y = ensureSpace(after() + 10, 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(60);
  const notes = [
    "Cumulative GPA = Total Quality Points ÷ Total Credit Hours, where quality points are grade points multiplied by credit hours.",
    `Grade scale used: ${r.scale.map((g) => `${clean(g.letter)} = ${num(g.points)}`).join(", ")}.`,
    "This report is generated from the values entered by the student. It is for reference only and is not an official transcript. Please confirm results with your institution.",
  ];
  doc.text(
    doc.splitTextToSize(notes.join("\n"), PAGE_W - MARGIN * 2),
    MARGIN,
    y,
  );

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text("Generated with Mr Calculate", MARGIN, PAGE_H - 10);
    doc.text(`Page ${i} of ${pages}`, PAGE_W - MARGIN, PAGE_H - 10, {
      align: "right",
    });
  }
  return doc;
}

export async function downloadPdf(r, now = new Date()) {
  const doc = await buildPdf(r, now);
  doc.save(`cumulative-gpa-report-${stamp(now)}.pdf`);
}
