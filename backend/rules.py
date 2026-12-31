RULES = [
    {
        "name": "Asks for money",
        "pattern": r"registration fee|security deposit|advance payment|processing fee",
        "points": 40,
    },
    {
        "name": "No interview",
        "pattern": r"no interview",
        "points": 30,
    },
    {
        "name": "Urgency pressure",
        "pattern": r"urgent|immediately|limited slots|apply today",
        "points": 15,
    },
    {
        "name": "WhatsApp/Telegram contact",
        "pattern": r"whatsapp|telegram",
        "points": 20,
    },
    {
        "name": "Easy money promise",
        "pattern": r"easy money|earn \$?\d+ (a|per) day|work from home and earn",
        "points": 30,
    },
]

FREE_EMAIL_DOMAINS = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com"}