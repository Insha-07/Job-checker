function getCompany(jobText) {
  let job;
  function walk(n) {
    if (job || !n || typeof n !== "object") return;
    if ([].concat(n["@type"]).includes("JobPosting")) { job = n; return; }
    Object.values(n).forEach(walk);
  }
  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try { walk(JSON.parse(s.textContent)); } catch (e) { /* ignore bad JSON */ }
  });

  const org = job?.hiringOrganization || {};
  const links = [].concat(org.sameAs || [], org.url || [])
    .filter(u => typeof u === "string" && /^https?:\/\/\w/.test(u));
  const notOwnSite = /linkedin|naukri|indeed|internshala|facebook|twitter|instagram|youtube/;
  const size = org.numberOfEmployees;

  let name = typeof org === "string" ? org : org.name;
  let website = links.find(u => !notOwnSite.test(new URL(u).hostname));
  let linkedin = links.find(u => u.includes("linkedin.com/company/"));
  const host = location.hostname;

  if (host.endsWith("linkedin.com")) {
    const a = [...document.querySelectorAll('a[href*="/company/"]')]
      .find(el => el.innerText.trim());
    name = name || a?.innerText.trim().split("\n")[0];
    linkedin = linkedin || a?.href.match(/^https:\/\/[^/]+\/company\/[^/?#]+/)?.[0];
  }
   if (host.endsWith("indeed.com")) {
    // the company name in the job panel links to its Indeed company page
    const link = [...document.querySelectorAll('a[href*="/cmp/"]')]
      .find(a => a.innerText.trim());
    name = name || link?.innerText.trim();
  }
  if (host === "www.google.com" && location.pathname.startsWith("/about/careers")) {
    name = name || "Google";
    website = website || "https://www.google.com";
  }

  return {
    name, website, linkedin,
    email: jobText.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0],
    employees: size?.value || (typeof size === "number" ? size : null)
      || jobText.match(/[\d,]+(\s*-\s*[\d,]+|\+)?\s+employees/i)?.[0]
  };
}