import os
import json
import re

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai

load_dotenv()

app = Flask(__name__)

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

client = genai.Client(api_key=API_KEY) if API_KEY else None


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/analyze", methods=["POST"])
def analyze_request():
    data = request.get_json(silent=True) or {}
    original_request = data.get("project_request", "").strip()

    if len(original_request) < 15:
        return jsonify({
            "error": "Please enter a project request containing at least 15 characters."
        }), 400

    if not client:
        return jsonify({
            "error": "Gemini API key is missing. Add it to your .env file."
        }), 500

    prompt = f"""
You are BriefReady, an AI assistant that reviews project requests.

Analyze the user's project request carefully.

IMPORTANT RULES:
1. Never invent requirements.
2. Separate confirmed, unclear and missing information.
3. Preserve the exact original phrases as evidence.
4. Treat vague words such as modern, simple, quickly and user-friendly as unclear.
5. Do not convert assumptions into confirmed requirements.
6. Mark unknown details as "To be confirmed".
7. Generate practical questions for the client.

Return ONLY valid JSON using this exact structure:

{{
  "summary": "Short project summary",
  "confirmed": [
    {{"requirement": "Requirement", "evidence": "Exact original phrase"}}
  ],
  "unclear": [
    {{"requirement": "Unclear detail", "evidence": "Exact original phrase", "reason": "Why clarification is needed"}}
  ],
  "missing": [
    {{"requirement": "Missing information", "reason": "Why it is needed"}}
  ],
  "vague_words": [
    {{"word": "Vague word", "evidence": "Original phrase", "clarification": "What should be specified"}}
  ],
  "project_brief": {{
    "project_title": "Title or To be confirmed",
    "objective": "Objective",
    "scope": ["Confirmed scope items only"],
    "timeline": "Confirmed timeline or To be confirmed",
    "constraints": ["Confirmed constraints only"],
    "acceptance_criteria": ["Confirmed criteria only"]
  }},
  "deliverables": [
    {{"item": "Deliverable", "status": "Confirmed or To be confirmed"}}
  ],
  "client_questions": [
    {{"question": "Question for the client", "priority": "High, Medium or Low"}}
  ]
}}

If a category has no findings, return an empty array.

USER PROJECT REQUEST:
{original_request}
"""

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )

        raw_text = response.text or ""
        cleaned_text = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            raw_text.strip(),
            flags=re.IGNORECASE
        )

        result = json.loads(cleaned_text)

        return jsonify({
            "original_request": original_request,
            "analysis": result
        })

    except json.JSONDecodeError:
        return jsonify({
            "error": "The AI returned an invalid result. Please try again."
        }), 502

    except Exception as error:
        print("Analysis error:", error)
        return jsonify({
            "error": "Unable to analyse the request. Check your API key and internet connection."
        }), 500


if __name__ == "__main__":
    app.run(debug=True)