let lastUrl = "",
  tries = 0,
  banner = null;

function findJob(node) {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) return node.map(findJob).find(Boolean) || null;
  if ([].concat(node["@type"]).includes("JobPosting")) return node;
  return findJob(node["@graph"]);
}

function getJob() {
    // LinkedIn: read the job details panel
  if (location.hostname.endsWith("linkedin.com")) {
    const panel = document.querySelector('[data-sdui-screen*="JobDetails"]');
    const text = panel?.innerText || "";
    const start = text.toLowerCase().indexOf("about the job");
    if (start === -1) return null; // description not loaded yet
    return { text: text.slice(start), company: "", website: "" };
  }
  if (location.hostname.endsWith("indeed.com")) {
    // look on the page, and inside any frame we're allowed to read
    const docs = [document, ...[...document.querySelectorAll("iframe")]
      .map(f => f.contentDocument).filter(Boolean)];
    let box = docs.map(d => d.querySelector("#jobDescriptionText")).find(Boolean);

    if (!box) { // otherwise start from the heading and move outwards
      const heading = [...document.querySelectorAll("h1, h2, h3")]
        .find(h => /job post details|job description/i.test(h.textContent));
      box = heading?.parentElement;
      while (box && box.innerText.length < 500) box = box.parentElement;
    }
    return box ? { text: box.innerText, company: "", website: "" } : null;
  }

  for (const s of document.querySelectorAll(
    'script[type="application/ld+json"]',
  )) {
    try {
      const job = findJob(JSON.parse(s.textContent));
      if (!job?.description) continue;
      const org = job.hiringOrganization || {};
      const desc = new DOMParser().parseFromString(job.description, "text/html")
        .body.textContent;
      return {
        text: [job.title, org.name, desc].filter(Boolean).join("\n"),
        company: org.name || "",
        website: org.sameAs || org.url || "",
      };
    } catch (e) {
      /* ignore bad JSON */
    }
  }

  // No structured data: only guess on job-like URLs
  if (!/job|career|vacanc|internship/i.test(location.href)) return null;
  const words = [
    "responsibilit",
    "qualification",
    "requirement",
    "experience",
    "skills",
    "apply",
    "salary",
    "stipend",
  ];
  const match = [...document.querySelectorAll("main, article, section, div")]
    .slice(0, 1500)
    .map((el) => el.innerText || "")
    .filter(
      (t) =>
        t.length > 600 &&
        t.length < 20000 &&
        words.filter((w) => t.toLowerCase().includes(w)).length >= 4,
    )
    .sort((a, b) => a.length - b.length)[0];
  return match ? { text: match, company: "", website: "" } : null;
}

// ---------- the popup card ----------

const STYLE = `
  .card { position: fixed; top: 16px; right: 16px; z-index: 2147483647;
    width: 340px; max-width: calc(100vw - 32px); max-height: calc(100vh - 32px);
    overflow: auto; background: #fff; color: #1d2433; border-radius: 14px;
    border: 1px solid #d9dde5; box-shadow: 0 12px 32px rgba(20, 30, 60, .22);
    font: 14px/1.45 "Segoe UI", system-ui, sans-serif; text-align: left;
    animation: drop .3s ease-out; }
  @keyframes drop { from { transform: translateY(-24px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .card { animation: none; } }
  header { display: flex; gap: 12px; padding: 14px 16px; background: var(--tint);
    border-top: 6px solid var(--accent); }
  .icon { flex: none; width: 32px; height: 32px; border-radius: 50%;
    background: var(--accent); color: #fff; display: grid; place-items: center;
    font-weight: 700; font-size: 18px; }
  .title { flex: 1; font-size: 16px; font-weight: 700; }
  .sub { font-size: 12px; font-weight: 400; color: #4a5368; }
  button { align-self: flex-start; border: 0; background: none; cursor: pointer;
    font-size: 16px; color: #4a5368; padding: 2px 6px; border-radius: 6px; }
  button:hover, button:focus-visible { background: rgba(0, 0, 0, .08); }
  .rows { padding: 6px 16px 10px; }
  .row { display: grid; grid-template-columns: 82px 1fr; gap: 10px;
    padding: 7px 0; border-bottom: 1px solid #eef0f4; }
  .row:last-child { border-bottom: 0; }
  .label { color: #6b7388; }
  .value { overflow-wrap: anywhere; font-weight: 600; }
  .note { display: block; font-size: 12px; font-weight: 400; color: #6b7388; }
  a { color: #1a5fd0; }
  footer { padding: 9px 16px; font-size: 12px; color: #6b7388; background: #f6f7f9; }
`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Adds (or updates) one "label: value" line in the card
function setRow(rows, label, value, note) {
  let row = rows.querySelector(`[data-label="${label}"]`);
  if (!row) {
    row = el("div", "row");
    row.dataset.label = label;
    rows.appendChild(row);
  }
  const box = el("span", "value");
  if (/^https?:\/\//.test(value)) {
    const a = el(
      "a",
      "",
      value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
    );
    a.href = value;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    box.appendChild(a);
  } else {
    box.textContent = value;
  }
  if (note) box.appendChild(el("span", "note", note));
  row.replaceChildren(el("span", "label", label), box);
}

function showBanner(data, jobText) {
  banner?.remove();
  banner = el("div");
  const root = banner.attachShadow({ mode: "open" }); // keeps the site's styles out
  root.appendChild(el("style", "", STYLE));

  const looks = {
    "High risk": ["#c5221f", "#fdecea", "!", "Warning signs found"],
    "Medium risk": [
      "#a86400",
      "#fff4dc",
      "!",
      "Check carefully before applying",
    ],
    "Low risk": ["#137a3f", "#e7f5ec", "✓", "No red flags found in the text"],
  };
  const [accent, tint, icon, sub] = data.error
    ? ["#5f6368", "#eef0f2", "?", data.error]
    : looks[data.verdict];

  const card = el("div", "card");
  card.style.setProperty("--accent", accent);
  card.style.setProperty("--tint", tint);

  const header = el("header");
  const title = el(
    "div",
    "title",
    data.error ? "Could not check this job" : data.verdict,
  );
  title.appendChild(el("div", "sub", sub));
  const close = el("button", "", "✕");
  close.setAttribute("aria-label", "Close");
  close.onclick = () => banner.remove();
  header.append(el("span", "icon", icon), title, close);
  card.appendChild(header);

  if (!data.error) {
    const rows = el("div", "rows");
    card.appendChild(rows);
    data.findings.forEach((f, i) => setRow(rows, "Flag " + (i + 1), f.message));
    if (data.verdict === "Low risk") showCompany(rows, jobText);
    card.appendChild(
      el(
        "footer",
        "",
        "This is not proof the job is real. Never pay to apply.",
      ),
    );
  }

  root.appendChild(card);
  document.documentElement.appendChild(banner);
}

async function showCompany(rows, jobText) {
  const c = getCompany(jobText);
  setRow(rows, "Company", c.name || "Unverified");
  if (c.employees) setRow(rows, "Employees", String(c.employees));
  if (c.linkedin) setRow(rows, "LinkedIn", c.linkedin);
  if (c.website) setRow(rows, "Website", c.website, "From the job post");
  if (c.email) setRow(rows, "Email", c.email, "From the job post");

  if (c.email && c.website) {
    const site = new URL(c.website).hostname.replace(/^www\./, "");
    const domain = c.email.split("@")[1].toLowerCase();
    const same = domain === site || domain.endsWith("." + site);
    setRow(
      rows,
      "Email match",
      same ? "Matches the website" : "Does not match, be careful",
    );
  }

  if (!c.name) return;
  if (!c.website) setRow(rows, "Website", "Searching…");
  const r = await chrome.runtime.sendMessage({ type: "lookup", name: c.name });

  if (!c.website) {
    if (!r || r.error) setRow(rows, "Website", "Lookup failed");
    else if (!r.website) setRow(rows, "Website", "Not found");
    else setRow(rows, "Website", r.website, "Matched by company name");
  }
  if (!c.email && r?.email) {
    setRow(rows, "Email", r.email, "General contact from " + r.source);
  }
}

// Job portals often change jobs without reloading, so watch the URL
setInterval(async () => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    tries = 0;
    banner?.remove();
    return; // give the new page time to load
  }
  if (tries >= 15) return;
  if (!/(linkedin|indeed)\.com$/.test(location.hostname)) tries++;
  const job = getJob();
  if (!job) return;
  tries = 15;
  const url = lastUrl;
  job.text = job.text.slice(0, 50000);
  const data = await chrome.runtime.sendMessage(job);
  if (url === location.href) showBanner(data, job.text);
}, 1500);
