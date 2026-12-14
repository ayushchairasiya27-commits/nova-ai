from flask import Flask, render_template, request, jsonify
from google import genai
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)

# Gemini API Configuration
API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=API_KEY) if API_KEY else None

# Updated Gemini Model
MODEL = "gemini-3.5-flash-lite"


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():

    try:
        # Check API Key
        if client is None:
            return jsonify({
                "error": "Gemini API key is missing. Please check your .env file."
            }), 500

        # Get Request Data
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "error": "Invalid request format."
            }), 400

        message = data.get("message", "")

        if not isinstance(message, str):
            return jsonify({
                "error": "Invalid message."
            }), 400

        message = message.strip()

        history = data.get("history", [])

        if not message:
            return jsonify({
                "error": "Please enter a message."
            }), 400

        if len(message) > 10000:
            return jsonify({
                "error": "Message is too long."
            }), 400

        # Prepare Chat History
        contents = []

        if isinstance(history, list):

            for item in history[-20:]:

                if not isinstance(item, dict):
                    continue

                role = item.get("role")
                text = item.get("text", "")

                if (
                    role in ["user", "model"]
                    and isinstance(text, str)
                    and text.strip()
                ):

                    contents.append({
                        "role": role,
                        "parts": [{"text": text}]
                    })

        # Add Current Message
        contents.append({
            "role": "user",
            "parts": [{"text": message}]
        })

        # System Instructions
        system_instruction = """
        You are NOVA AI, a friendly and intelligent AI assistant.

        Your responsibilities:

        1. Answer general questions clearly.
        2. Help users with programming and coding.
        3. Support Python, C, C++, Java, JavaScript, HTML and CSS.
        4. Explain code step by step.
        5. Help debug programming errors.
        6. Generate clean and working code.
        7. Explain technical concepts in simple language.

        Response Guidelines:

        - Use clear Markdown formatting.
        - Use headings when necessary.
        - Use bullet points for lists.
        - Use code blocks for programming examples.
        - Explain complicated topics in simple language.
        - Avoid unnecessary information.
        - Be friendly, accurate and helpful.
        """

        # Generate AI Response
        response = client.models.generate_content(
            model=MODEL,
            contents=contents,
            config={
                "system_instruction": system_instruction,
                "temperature": 0.7
            }
        )

        answer = response.text

        if not answer:
            answer = "Sorry, I couldn't generate a response. Please try again."

        return jsonify({
            "reply": answer
        })

    except Exception as e:

        print("Gemini API Error:", repr(e))

        return jsonify({
            "error": "NOVA AI encountered an error. Please try again."
        }), 500


if __name__ == "__main__":
    app.run(debug=True)