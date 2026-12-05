import { renderQuantLab, bindQuantLab, v4RegimeGateLabel } from "./quant-lab.mjs";
bindQuantLab();
let generation = 0;
async function load() {
  const request = ++generation;
  const status = document.querySelector("#ql-load-status");
  const button = document.querySelector("#ql-retry");
  button.disabled = true;
  status.textContent = "Loading dated research…";
  const results = await Promise.allSettled(
    ["v4-research", "quant-audit"].map(async (name) => {
      const response = await fetch(`data/${name}.json`, { cache: "no-store" });
      if (!response.ok) throw Error(name);
      return response.json();
    }),
  );
  const branchLog = await scanLogFromBranch();
  if (request !== generation) return;
  const [report, audit] = results.map((r) =>
    r.status === "fulfilled" ? r.value : null,
  );
  if (report && branchLog) report.scan_log = branchLog;
  document.querySelector("#ql-content").innerHTML = renderQuantLab(
    report,
    audit,
  );
  const regimeNote = document.querySelector("#ql-v4-regime-note");
  if (regimeNote) regimeNote.hidden = !v4RegimeGateLabel(report);
  status.textContent = results.some((r) => r.status === "rejected")
    ? "Some research datasets are unavailable. Reload to retry; original baseline dashboards remain accessible above."
    : "Published research loaded. Dates and coverage are shown with each source.";
  button.disabled = false;
}
async function scanLogFromBranch() {
  if (!/(^|\.)github\.io$/.test(location.hostname)) return null;
  try {
    const response = await fetch(
      "data/v4-scan-log.jsonl",
      { headers: { Accept: "application/vnd.github.raw" }, cache: "no-store" },
    );
    if (!response.ok) return null;
    const rows = [];
    for (const line of (await response.text()).split("\n")) {
      if (!line.trim()) continue;
      try {
        const row = JSON.parse(line);
        if (row && typeof row === "object" && !Array.isArray(row)) rows.push(row);
      } catch {
        // A corrupt line is skipped. Raw text is not shown.
      }
    }
    return rows;
  } catch {
    return null;
  }
}
document.querySelector("#ql-retry").addEventListener("click", load);
document.querySelector("#ql-theme").addEventListener("click", (event) => {
  const light = document.body.classList.toggle("light");
  event.target.setAttribute("aria-pressed", String(light));
  event.target.textContent = light ? "Dark mode" : "Light mode";
});
load();
