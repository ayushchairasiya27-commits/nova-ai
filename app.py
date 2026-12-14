from flask import Flask, render_template, request, jsonify
from google import genai
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError("Gemini API key missing. Check your .env file.")

client = genai.Client(api_key=API_KEY)

MODEL = "gemini-3.8-flash"


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():

    try:
        data = request.get_json()

        message = data.get("message", "").strip()
        history = data.get("history", [])

        if not message:
            return jsonify({"error": "Please enter a message."}), 400

        if len(message) > 10000:
            return jsonify({"error": "Message is too long."}), 400

        contents = []

        for item in history[-20:]:

            role = item.get("role")
            text = item.get("text", "")

            if role in ["user", "model"] and text:
                contents.append({
                    "role": role,
                    "parts": [{"text": text}]
                })

        contents.append({
            "role": "user",
            "parts": [{"text": message}]
        })

        response = client.models.generate_content(
            model=MODEL,
            contents=contents,
            config={
                "system_instruction": (
                    "You are NOVA AI, a friendly, intelligent and helpful "
                    "AI assistant. Give accurate, clear and useful answers. "
                    "Use simple language when explaining technical topics."
                )
            }
        )

        answer = response.text

        if not answer:
            answer = "Sorry, I couldn't generate a response."

        return jsonify({"reply": answer})

    except Exception as e:

        print("Gemini API Error:", str(e))

        return jsonify({
            "error": "Something went wrong. Please try again."
        }), 500


if __name__ == "__main__":
    app.run(debug=True)