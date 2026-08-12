/* ============================================================
   HealPoint — shared lightweight Print / PDF helper.
   ------------------------------------------------------------
   Follows the same "open a clean, HealPoint-branded printable
   window" pattern already used by the admin panel. It renders
   ONLY the real report data passed to it (no navigation / sidebar
   / buttons), so both a clean Print and a clean Save-as-PDF
   (browser dialog) are available without adding a PDF library.
   Used by the Appointment page and the User profile page so the
   project keeps ONE print/report system instead of duplicates.
   ============================================================ */

const escapeHtml = (value) => {
  const str = value == null ? "" : String(value);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const renderBlock = (block) => {
  if (!block) return "";

  if (block.fields && block.fields.length) {
    const fields = block.fields
      .map(
        (field) => `
          <div class="kv">
            <span>${escapeHtml(field.label)}</span>
            <strong>${escapeHtml(field.value)}</strong>
          </div>`
      )
      .join("");
    return `
      ${block.heading ? `<h2>${escapeHtml(block.heading)}</h2>` : ""}
      <div class="kv-grid">${fields}</div>`;
  }

  if (block.table && block.table.columns && block.table.columns.length) {
    const head = `<thead><tr>${block.table.columns
      .map((column) => `<th>${escapeHtml(column)}</th>`)
      .join("")}</tr></thead>`;
    const body = `<tbody>${(block.table.rows || [])
      .map(
        (row) =>
          `<tr>${row
            .map((cell) => `<td>${escapeHtml(cell)}</td>`)
            .join("")}</tr>`
      )
      .join("")}</tbody>`;
    return `
      ${block.heading ? `<h2>${escapeHtml(block.heading)}</h2>` : ""}
      <table>${head}${body}</table>`;
  }

  return "";
};

/**
 * Open a clean HealPoint-branded printable window with the real report data.
 *
 * @param {object} options
 * @param {string} options.title       Main report title (e.g. "Appointments Report").
 * @param {string} options.docTitle    Browser window / Save-as-PDF title.
 * @param {string} [options.owner]     Name the report belongs to (e.g. patient name).
 * @param {Array}  options.blocks      Report sections ({ heading, table } or { heading, fields }).
 * @param {string} [options.footNote]  Footer note shown under the report.
 */
export const openPrintReport = ({
  title,
  docTitle = "HealPoint Report",
  owner = "",
  blocks = [],
  footNote = "Confidential — for authorised use only.",
}) => {
  const reportWindow = window.open("", "_blank", "width=1200,height=800");
  if (!reportWindow) {
    window.print();
    return;
  }

  const generated = new Date().toLocaleString("en-IN");
  const ownerLine = owner ? `<strong>${escapeHtml(owner)}</strong>` : "—";
  const content = blocks.map(renderBlock).join("");

  reportWindow.document.write(`<!doctype html>
<html>
  <head>
    <title>${escapeHtml(docTitle)}</title>
    <style>
      * { box-sizing: border-box; }
      body { color: #111827; font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 28px; }
      .brand { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 3px solid #0d9488; padding-bottom: 12px; margin-bottom: 14px; }
      .brand .hp-logo { color: #0d9488; font-size: 20px; font-weight: 900; letter-spacing: 0.5px; }
      .brand .hp-logo small { display: block; color: #64748b; font-size: 11px; font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 2px; }
      .brand h1 { font-size: 21px; margin: 0; color: #0f172a; }
      .brand p { color: #4b5563; margin: 4px 0 0; font-size: 12px; }
      .meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; color: #4b5563; font-size: 12px; margin: 0 0 18px; }
      .meta strong { color: #0f172a; }
      h2 { color: #0f766e; font-size: 14px; margin: 22px 0 10px; text-transform: uppercase; letter-spacing: 0.4px; }
      table { border-collapse: collapse; width: 100%; page-break-inside: auto; margin-bottom: 6px; }
      thead { display: table-header-group; }
      tr { page-break-inside: avoid; }
      th, td { border: 1px solid #cbd5e1; font-size: 12px; padding: 9px; text-align: left; vertical-align: top; }
      th { background: #0d9488; color: #ffffff; font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; }
      tr:nth-child(even) td { background: #f4fbf9; }
      .kv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: #e2e8f0; border: 1px solid #e2e8f0; }
      .kv { display: flex; justify-content: space-between; gap: 12px; padding: 12px 14px; background: #ffffff; }
      .kv span { color: #64748b; font-size: 12px; }
      .kv strong { color: #0f172a; font-size: 13px; text-align: right; }
      .foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; margin-top: 24px; padding-top: 12px; border-top: 1px solid #cbd5e1; color: #6b7280; font-size: 11px; }
      @media print { body { padding: 10px; } @page { margin: 12mm; } }
    </style>
  </head>
  <body>
    <div class="brand">
      <div>
        <div class="hp-logo">HealPoint <small>Doctor Appointment Management</small></div>
      </div>
      <div style="text-align: right;">
        <h1>${escapeHtml(title)}</h1>
      </div>
    </div>
    <div class="meta">
      <span>Generated: <strong>${escapeHtml(generated)}</strong></span>
      <span>For: ${ownerLine}</span>
    </div>
    ${content}
    <div class="foot">
      <span>${escapeHtml(footNote)}</span>
      <span>HealPoint · Patient care at its heart</span>
    </div>
  </body>
</html>`);

  reportWindow.document.close();
  reportWindow.focus();
  setTimeout(() => reportWindow.print(), 300);
};
