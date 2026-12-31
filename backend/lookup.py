import re
from urllib.parse import urljoin, urlparse

import requests

API = "https://www.wikidata.org/w/api.php"
HEADERS = {"User-Agent": "JobChecker/1.0 (student project)"}
EMAIL = r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+"


def find_website(name):
    params = {
        "action": "wbsearchentities",
        "format": "json",
        "language": "en",
        "search": name,
        "type": "item"
    }
    data = requests.get(API, params=params, headers=HEADERS, timeout=5).json()

    if not data.get("search"):
        return None
    company_id = data["search"][0]["id"]

    params = {"action": "wbgetentities", "format": "json", "ids": company_id, "props": "claims"}
    data = requests.get(API, params=params, headers=HEADERS, timeout=5).json()

    claims = data.get("entities", {}).get(company_id, {}).get("claims", {})
    if "P856" not in claims:
        return None
    return claims["P856"][0]["mainsnak"].get("datavalue", {}).get("value")


def find_email(website):
    domain = urlparse(website).hostname.removeprefix("www.")
    pages = [website] + [urljoin(website, p) for p in ("contact", "contact-us", "careers")]
    found = {}  # email -> page where we saw it

    for page in pages:
        try:
            r = requests.get(page, headers=HEADERS, timeout=5)
        except requests.RequestException:
            continue  # site blocked us or timed out
        if not r.ok:
            continue  # page doesn't exist or is refused
        for email in re.findall(EMAIL, r.text):
            email = email.lower()
            host = email.split("@")[1]
            # keep only the company's own addresses
            if host == domain or host.endswith("." + domain):
                found.setdefault(email, page)

    if not found:
        return None, None
    hiring = [e for e in found if re.match(r"(careers?|jobs|hr|recruit|talent)", e)]
    best = (hiring or list(found))[0]  # prefer a hiring address
    return best, found[best]


if __name__ == "__main__":
    for name in ["Labcorp", "NVIDIA", "NatWest Group", "qzxvfakecompany"]:
        site = find_website(name)
        email = find_email(site) if site else (None, None)
        print(name, "->", site, email)