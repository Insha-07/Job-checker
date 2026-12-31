const API_URL = "http://127.0.0.1:5000/check";
async function getPageText() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      // 1. Highlighted text wins
      const selected = window.getSelection().toString().trim();
      if (selected) return { text: selected, source: "selected text" };

      // 2. Structured job data (schema.org JobPosting)
      function findJob(node) {
        if (!node) return null;
        if (Array.isArray(node)) {
          for (const n of node) { const r = findJob(n); if (r) return r; }
          return null;
        }
        if (typeof node === "object") {
          const t = node["@type"];
          if (t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"))) return node;
          if (node["@graph"]) return findJob(node["@graph"]);
        }
        return null;
      }
      const scripts = document.querySelectorAll('script[type="application/ld+json"]');
      for (const s of scripts) {
        try {
          const job = findJob(JSON.parse(s.textContent));
          if (job && job.description) {
            const desc = new DOMParser()
              .parseFromString(job.description, "text/html").body.textContent;
            const company = job.hiringOrganization && job.hiringOrganization.name;
            const text = [job.title, company, desc].filter(Boolean).join("\n");
            return { text, source: "structured job data" };
          }
        } catch (e) { /* ignore bad JSON */ }
      }

      // 3. Smart guess: smallest section that looks like a job description
      const WORDS = ["responsibilit", "qualification", "requirement", "experience",
                     "skills", "apply", "job description", "benefits", "salary", "stipend"];
      let best = null;
      let bestLen = Infinity;
      const els = document.querySelectorAll("main, article, section, div");
      for (const el of Array.from(els).slice(0, 1500)) {
        const t = (el.innerText || "").toLowerCase();
        if (t.length < 600 || t.length > 20000) continue;
        const hits = WORDS.filter(w => t.includes(w)).length;
        if (hits >= 4 && t.length < bestLen) { best = el; bestLen = t.length; }
      }
      if (best) return { text: best.innerText, source: "detected job section" };

      // 4. Fallback
      return { text: document.body.innerText, source: "whole page" };
    }
  });
  return results[0].result;
}

function colorFor(verdict) {
  if (verdict === "High Risk") return "#d93025";
  if (verdict === "Medium Risk") return "#f9ab00";
  return "#188038";
}

document.getElementById("checkBtn").addEventListener("click", async () => {
  const box = document.getElementById("result");
  box.textContent = "Checking...";

  try {
    const page = await getPageText();
// send page.text to the server (not page)
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: page.text })
    });

    if (!response.ok) {
      box.textContent = "Server error: " + response.status;
      return;
    }

    const data = await response.json();
    box.textContent = "";
    let label = data.verdict;
    let color = colorFor(data.verdict);

    if (page.source === "whole page") {
    label = "Could not find a job post";
    color = "#5f6368"; // grey
}
    const badge = document.createElement("div");
    badge.textContent = label;
    badge.style.cssText = "background:" + color +
      ";color:white;padding:10px;margin:10px 0;border-radius:6px;font-weight:bold;";
    box.appendChild(badge);

    const list = document.createElement("ul");
    for (const f of data.findings) {
      const li = document.createElement("li");
      li.textContent = f.message;
      list.appendChild(li);
    }
    box.appendChild(list);

    const sourceNote = document.createElement("p");
    sourceNote.style.fontSize = "12px";
    sourceNote.textContent = "Checked: " + page.source;
    box.appendChild(sourceNote);
    if (page.source === "whole page") {
    const tip = document.createElement("p");
    tip.style.fontSize = "12px";
    tip.textContent = "Could not find the job section. Highlight the job text for a more accurate result.";
    box.appendChild(tip);
}
 } catch (err) {
  console.error(err);
  box.textContent = "Error: " + err.message;
}
});