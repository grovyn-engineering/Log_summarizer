// Escape user-controlled content to keep the HTML report safe.
function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Small KPI card used in the report header.
function card(title, value, color) {
  return `
  <div style="
    padding:20px;
    border-radius:8px;
    color:white;
    background:${color};
    width:200px;
    text-align:center;
    font-size:18px;
  ">
    <strong>${escapeHtml(title)}</strong>
    <div style="font-size:30px;margin-top:8px">${escapeHtml(value)}</div>
  </div>
  `;
}

// Per-service summary table.
function generateServiceTable(perFile) {
  const rows = Object.entries(perFile)
    .map(
      ([service, stats]) => `
    <tr>
      <td>${escapeHtml(service)}</td>
      <td>${escapeHtml(stats.ERROR)}</td>
      <td>${escapeHtml(stats.WARNING)}</td>
      <td>${escapeHtml(stats.INFO)}</td>
      <td>${escapeHtml(stats.SUCCESS)}</td>
    </tr>`,
    )
    .join("");

  return `
  <h2>Service Analytics</h2>
  <table border="1" cellpadding="8">
    <tr>
      <th>Service</th>
      <th>Errors</th>
      <th>Warnings</th>
      <th>Info</th>
      <th>Success</th>
    </tr>
    ${rows}
  </table>
  `;
}

// Assemble the final HTML report.
function generateHTML(summary, events, perFile, severity) {
  const criticalRows = events
    .filter((e) => e.level === "ERROR" || e.level === "WARNING")
    .slice(0, 50)
    .map(
      (e) => `
      <tr>
        <td>${escapeHtml(e.timestamp)}</td>
        <td>${escapeHtml(e.source)}</td>
        <td>${escapeHtml(e.level)}</td>
        <td>${escapeHtml(e.message)}</td>
      </tr>`,
    )
    .join("");

  return `
  <html>
  <body style="font-family:Arial">

  <h1>Daily Log Report</h1>

  <div style="display:flex;gap:20px;flex-wrap:wrap">

  ${card("Errors", summary.ERROR, "#e74c3c")}
  ${card("Warnings", summary.WARNING, "#f39c12")}
  ${card("Info", summary.INFO, "#3498db")}
  ${card("Success", summary.SUCCESS, "#2ecc71")}
  ${card("System Health", severity.status, "#8e44ad")}

  </div>

  <p style="margin-top:10px">
  <strong>Severity Score:</strong> ${escapeHtml(severity.score)}
  </p>

  <h2>Critical Events (Errors & Warnings)</h2>

  <table border="1" cellpadding="8">
    <tr>
      <th>Timestamp</th>
      <th>Source</th>
      <th>Level</th>
      <th>Message</th>
    </tr>

    ${criticalRows}

  </table>

  ${generateServiceTable(perFile)}

  </body>
  </html>
  `;
}

module.exports = generateHTML;
