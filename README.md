# Job Checker

A Chrome extension with a Python (Flask) backend that scans a job posting for common scam warning signs and shows a simple risk badge with the reasons behind it.

> **Important:** Job Checker is a risk-screening aid, not a verification service. It can flag warning signs, but it cannot prove that a job is real. A "Low risk" result means no red flags were found in the text, not that the employer is genuine. Always verify the company independently.

---

## Features

- **Smart text capture.** The extension reads the job text in this order:
  1. Text the user has highlighted
  2. Structured `JobPosting` data embedded in the page (used by many job sites and career pages)
  3. A detected job-description section of the page
  4. The whole page, as a last resort
- **Scam-pattern detection.** Flags payment requests, "no interview" claims, urgency pressure, WhatsApp/Telegram-only contact, and unrealistic earnings promises.
- **Email checks.** Looks at the contact email addresses found in the posting.
- **Transparent results.** Every badge comes with the reasons behind it and a note showing which text was checked.
- **Honest wording.** The extension never labels a post as "real"; it only reports whether red flags were found.

## How It Works

```
Job page  -->  Chrome extension  -->  Flask backend  -->  Chrome extension
              (reads the text)       (runs the checks)    (shows the badge)
```

1. The user clicks **Check this job** on a job page.
2. The extension extracts the job text and sends it to the backend.
3. The backend applies its rules, adds up a risk score, and returns a verdict with reasons.
4. The extension displays the verdict.

## Project Structure

```
job-checker/
├── backend/
│   ├── app.py            # Flask routes (request handling and validation)
│   ├── checks.py         # Detection logic and verdict calculation
│   ├── rules.py          # Scam patterns, weights, and email domain lists
│   ├── test_checks.py    # Automated tests
│   └── requirements.txt
└── extension/
    ├── manifest.json     # Chrome extension configuration (Manifest V3)
    ├── popup.html        # Popup interface
    └── popup.js          # Text extraction and result display
```

## Getting Started

### Prerequisites

- Python 3.10 or newer
- Google Chrome (or another Chromium-based browser)

### 1. Run the backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
flask --app app run
```

The server runs at `http://127.0.0.1:5000`. Open `http://127.0.0.1:5000/health` to confirm it responds with `{"status": "ok"}`.

### 2. Load the extension

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension` folder.
4. Pin **Job Checker** to the toolbar.

### 3. Use it

1. Open a job posting.
2. Optionally, highlight the job text for the most accurate result.
3. Click the Job Checker icon, then **Check this job**.

## API

### `GET /health`

Returns `{"status": "ok"}`.

### `POST /check`

**Request**

```json
{ "text": "The job posting text" }
```

**Response**

```json
{
  "score": 70,
  "verdict": "High risk",
  "findings": [
    { "message": "Asks for money", "points": 40 },
    { "message": "No interview", "points": 30 }
  ]
}
```

**Errors** return HTTP `400` with an `error` message when the body is not JSON, `text` is missing, empty, not a string, or longer than 50,000 characters.

## Testing

```bash
cd backend
pytest
```

## Privacy

- The extension only reads the active tab when the user clicks the button (`activeTab` permission).
- The job text is sent only to the backend you run. In the default setup, that is your own computer (`127.0.0.1`).
- No text is stored by the backend.
- If you deploy the backend online, tell your users exactly what is sent and avoid logging job text.

## Limitations

- Rule-based detection can miss well-written scams and can occasionally flag legitimate posts.
- Text extraction depends on page structure, and sites change their layouts. Highlighting the text always works.
- Risk scores use fixed weights that are still being tuned.

## Roadmap

- [x] Rule-based scam-pattern detection with explained results
- [x] Selected text, structured data, and section detection
- [ ] Detect whether the text looks like a job post at all
- [ ] Separate strong and weak warning signs to reduce false alarms
- [ ] Free-email vs company-email checks
- [ ] Domain age lookup (RDAP)
- [ ] Email domain vs company website match
- [ ] Google Safe Browsing check
- [ ] Careers-page cross-check (does the job exist on the company's own site?)
- [ ] Deploy the backend and publish the extension

## Contributing

Suggestions and pull requests are welcome. If you find a scam post that scores low, or a genuine post that scores high, please open an issue with the (anonymized) text so the rules can be improved.

## License

Add a license of your choice (for example, MIT) before making the repository public.
