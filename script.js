const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const chatArea = document.getElementById("chatArea");
const welcome = document.getElementById("welcome");
const newChat = document.getElementById("newChat");

let history = [];


// Markdown Renderer

function renderMarkdown(text) {

    if (typeof marked === "undefined") {
        return document.createTextNode(text);
    }

    const html = marked.parse(text);

    const template = document.createElement("template");
    template.innerHTML = html;

    // Remove unsafe HTML elements
    template.content.querySelectorAll(
        "script, iframe, object, embed, form"
    ).forEach(element => element.remove());

    // Remove dangerous attributes and URLs
    template.content.querySelectorAll("*").forEach(element => {

        [...element.attributes].forEach(attribute => {

            const name = attribute.name.toLowerCase();
            const value = attribute.value.trim().toLowerCase();

            if (name.startsWith("on")) {
                element.removeAttribute(attribute.name);
            }

            if (
                ["href", "src", "xlink:href"].includes(name) &&
                value.startsWith("javascript:")
            ) {
                element.removeAttribute(attribute.name);
            }

        });

    });

    return template.content;
}


// Display Message

function addMessage(text, sender) {

    const message = document.createElement("div");

    message.className = sender === "user"
        ? "message user-message"
        : "message ai-message";

    if (sender === "ai") {

        const icon = document.createElement("div");

        icon.className = "ai-icon";
        icon.textContent = "✦";

        message.appendChild(icon);

    }

    const content = document.createElement("div");

    content.className = "message-content";

    if (sender === "ai") {

        content.appendChild(renderMarkdown(text));

    } else {

        content.textContent = text;

    }

    message.appendChild(content);

    chatArea.appendChild(message);

    chatArea.scrollTop = chatArea.scrollHeight;

}


// Send Message

async function sendMessage() {

    const message = userInput.value.trim();

    if (!message || sendBtn.disabled) return;

    welcome.style.display = "none";
    chatArea.style.display = "block";

    addMessage(message, "user");

    userInput.value = "";
    userInput.style.height = "auto";

    sendBtn.disabled = true;
    sendBtn.textContent = "…";

    const loading = document.createElement("div");

    loading.className = "message ai-message";
    loading.textContent = "✦ NOVA AI is thinking...";

    chatArea.appendChild(loading);

    chatArea.scrollTop = chatArea.scrollHeight;

    try {

        const response = await fetch("/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message,
                history: history
            })

        });

        const responseText = await response.text();

        let data;

        try {

            data = JSON.parse(responseText);

        } catch {

            throw new Error(
                "Server returned an invalid response. Check Render logs."
            );

        }

        loading.remove();

        if (!response.ok) {

            throw new Error(
                data.error || "Something went wrong."
            );

        }

        if (!data.reply) {

            throw new Error("AI response is empty.");

        }

        addMessage(data.reply, "ai");

        history.push(
            { role: "user", text: message },
            { role: "model", text: data.reply }
        );

        history = history.slice(-20);

    }

    catch (error) {

        loading.remove();

        addMessage(
            "⚠️ " + error.message,
            "ai"
        );

        console.error("NOVA AI Error:", error);

    }

    finally {

        sendBtn.disabled = false;
        sendBtn.textContent = "➤";

        userInput.focus();

    }

}


// Button Click

sendBtn.addEventListener("click", sendMessage);


// Enter Key

userInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendMessage();

    }

});


// Auto Resize

userInput.addEventListener("input", function() {

    this.style.height = "auto";

    this.style.height = this.scrollHeight + "px";

});


// Suggestion Buttons

document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", function() {

        userInput.value = this.textContent.replace(/^[^\w]+/, "").trim();

        sendMessage();

    });

});


// New Chat

newChat.addEventListener("click", function() {

    history = [];

    chatArea.innerHTML = "";

    chatArea.style.display = "none";

    welcome.style.display = "block";

    userInput.value = "";

    userInput.style.height = "auto";

});

