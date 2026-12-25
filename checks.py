import re
from rules import RULES , FREE_EMAIL_DOMAINS

EMAIL_PATTERN = r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+"

def check_text(text):
    findings = []
    for rule in RULES:
        if re.search(rule["pattern"], text, re.IGNORECASE):   
            findings.append({
                "message": rule["name"],                    
                "points": rule["points"],
            })
    return findings


def check_email(text):
    findings = []
    emails = {e.lower() for e in re.findall(EMAIL_PATTERN, text)}
    for email in emails:
        domain = email.split("@")[-1] # selects the part after the @ symbol
        if domain not in FREE_EMAIL_DOMAINS:
            findings.append({
                "message": f"Suspicious email domain: {domain}",
                "points": 10,
            })
    return findings


def get_verdict(score):
    if score >= 50:
        return "High risk"
    elif score >= 30:
        return "Medium risk"
    else:
        return "Low risk"