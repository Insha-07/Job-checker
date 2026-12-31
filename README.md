# Job Checker

A Chrome extension with a Python (Flask) backend that scans job postings for common scam warning signs and shows the result, with reasons, while you browse.

> **Important:** Job Checker is a risk-screening aid, not a verification service. A "Low risk" result means no red flags were found in the text. It does **not** prove that the job or employer is genuine. Always verify the company independently, and never pay to apply.

## Features

- **Automatic popup.** When a job posting is detected, a card appears in the top-right corner with a High, Medium or Low risk verdict.
- **Explained results.** Each warning sign found is listed on the card.
- **Scam-pattern detection.** Flags payment requests, "no interview" claims, urgency pressure, WhatsApp or Telegram contact, and unrealistic earnings promises.
- **Email checks.** Flags contact addresses that use free email services.
- **Company details.** For low-risk posts, shows whatever can be found: company name, employee count, LinkedIn page, website and contact email.
- **Company lookup.** Searches Wikidata for the company's official website, then checks that website for a contact email.
- **Manual check.** The toolbar button checks highlighted text or the current page on demand.

## How It Works

```
Job page --> Extension --> Flask backend --> Risk verdict --> Popup card
                                |
                                +--> Wikidata + company website (low-risk posts)
```

1. The extension detects a job posting and reads its text.
2. The backend applies its rules, adds up a risk score and returns a verdict with reasons.
3. The popup shows the result.
4. For low-risk posts, the backend looks up the company and the popup adds what it finds.

## Project Structure

```
Job-checker/
├── backend/
│   ├── app.py            # Flask routes and input validation
│   ├── checks.py         # Detection logic and verdict calculation
│   ├── lookup.py         # Company website and email lookup
│   ├── rules.py          # Scam patterns, weights and email domain list
│   ├── test_checks.py    # Automated tests
│   └── requirements.txt
└── extension/
    ├── manifest.json     # Extension configuration (Manifest V3)
    ├── background.js     # Sends requests to the backend
    ├── content.js        # Detects job posts and shows the popup card
    ├── extract.js        # Reads company details from the page
    ├── popup.html        # Toolbar popup interface
    └── popup.js          # Manual check
```

## Getting Started

### Prerequisites

- Python 3.10 or newer
- Google Chrome or another Chromium-based browser

### 1. Run the backend

```bash
git clone https://github.com/Insha-07/Job-checker.git
cd Job-checker/backend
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

- **Automatic:** open a job posting and wait a few seconds for the card.
- **Manual:** highlight the job text, click the Job Checker icon, then **Check this job**.

After changing extension files, reload the extension and refresh the job page.

## API

| Method | Route | Body | Returns |
|---|---|---|---|
| GET | `/health` | none | `{"status": "ok"}` |
| POST | `/check` | `{"text": "..."}` | `score`, `verdict`, `findings` |
| POST | `/company` | `{"name": "..."}` | `website`, `email`, `source` |

Example `/check` response:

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

Invalid input returns HTTP `400`. `/check` accepts up to 50,000 characters. `/company` returns `502` if the Wikidata request fails.

## Testing

```bash
cd backend
pytest
```

## Privacy

- The extension runs on all websites so that it can detect job postings.
- When it detects one, the text is sent **automatically** to the backend. Detection can be wrong, so text from a non-job page could occasionally be sent.
- With the default setup, the backend runs on your own computer (`127.0.0.1`).
- For low-risk posts, the company name is sent to Wikidata, and the backend visits the company's website.
- The backend does not store job text.

## Limitations

- Rule-based detection can miss well-written scams and can flag legitimate posts.
- Page reading depends on each site's layout, which can change without notice.
- Company matching is by name, so it can return a different organisation.
- Many companies are not listed in Wikidata or do not publish an email address.
- A contact email found on a website may not be a recruitment address.
- The backend is intended for local use and has no authentication or rate limiting.

## Roadmap

- [x] Rule-based scam detection with explained results
- [x] Automatic popup on job postings
- [x] Company website and contact lookup
- [ ] Separate strong and weak warning signs to reduce false alarms
- [ ] Improve company matching
- [ ] Domain age lookup (RDAP)
- [ ] Google Safe Browsing check
- [ ] Careers-page cross-check
- [ ] Deploy the backend and publish the extension

## Contributing

Suggestions and pull requests are welcome. If a scam post scores low or a genuine post scores high, please open an issue with the anonymised text.

## License

No license has been added yet.
