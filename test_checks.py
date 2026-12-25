from checks import check_text, check_email, get_verdict
def score_of(text):
    findings = check_text(text) + check_email(text)
    return sum(f["points"] for f in findings)

# ---------- fake-looking jobs: should be High Risk ----------
def test_fake_1():
    text = "Pay a registration fee. No interview needed. Mail hr@gmail.com"
    assert get_verdict(score_of(text)) == "High risk"


def test_fake_2():
    text = "Earn $500 per day from home. No interview. Message us on WhatsApp."
    assert get_verdict(score_of(text)) == "High risk"

##  write test_fake_3, test_fake_4, test_fake_5


# ---------- real-looking jobs: should have no red flags ----------
def test_real_1():
    text = "We are hiring a Python developer. Apply with your resume to hr@outlook.com"
    assert score_of(text) == 0

# TODO: write test_real_2 to test_real_5 (copy from real company career pages)
REAL_JOBS = [
    "Software Engineer at Acme Tech, Pune. 2+ years of Python experience. "
    "Responsibilities: build APIs, write tests, review code. "
    "Selection: online assessment, two technical interviews, HR round. "
    "Apply at careers.acmetech.com",

    "Data Analyst, Mumbai. Requirements: SQL, Excel, basic statistics. "
    "Our team works on sales reports and dashboards. "
    "Send your resume to hiring@acmetech.com. Shortlisted candidates will be contacted for interviews.",

    "Customer Support Executive, Bengaluru. Graduate in any stream. "
    "Rotational shifts, health insurance, and paid leave. "
    "Process: written test, voice assessment, manager interview.",

    "Marketing Intern, remote. 3-month paid internship with a stipend. "
    "You will help with social media calendars and email campaigns. "
    "Apply through our careers page. Last date to apply: 30 January.",
]

# ---------- edge cases ----------
def test_empty_text():
    assert check_text("") == []


def test_capital_letters():
    assert len(check_email("Contact career@tcs.COM")) == 1


def test_repeated_emails():
    assert len(check_email("career@tcs.com and career@tcs.com")) == 1