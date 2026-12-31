from flask import Flask , jsonify , request
from checks import check_text , check_email , get_verdict
import requests
from lookup import find_website, find_email
app = Flask(__name__)

MAX_LENGTH = 50000

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


@app.route("/check",methods=["POST"])
def check():
    data = request.get_json(silent=True)
    if not isinstance (data,dict):
        return jsonify({"error": "Body must be in JSON format"}), 400
    text = data.get("text")
    if text is None:
        return jsonify({"error": "Missing 'text' field"}), 400
    if not isinstance(text, str) or not text.strip():
        return jsonify({"error": "'text' field must be a string"}), 400
    if len(text) > MAX_LENGTH:
        return jsonify({"error":"field exceeds maximum length of characters (max 50000 characters)"}), 400
    findings = check_text(text) + check_email(text)
    score = sum(f["points"] for f in findings)
    return jsonify({"score": score, "verdict": get_verdict(score), "findings": findings})

@app.route("/company", methods=["POST"])
def company():
    data = request.get_json(silent=True)
    name = data.get("name") if isinstance(data, dict) else None
    if not isinstance(name, str) or not name.strip():
        return jsonify({"error": "'name' is required"}), 400
    try:
        website = find_website(name.strip())
        email, source = find_email(website) if website else (None, None)
    except requests.RequestException:
        return jsonify({"error": "Lookup failed"}), 502
    return jsonify({"website": website, "email": email, "source": source})