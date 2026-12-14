const userInput = document.getElementById("userInput");

const sendBtn = document.getElementById("sendBtn");

const chatArea = document.getElementById("chatArea");

const welcome = document.getElementById("welcome");

const newChat = document.getElementById("newChat");

let history = [];


// Display message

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

    content.textContent = text;

    message.appendChild(content);

    chatArea.appendChild(message);

    chatArea.scrollTop = chatArea.scrollHeight;

}


// Send message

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

        const data = await response.json();

        loading.remove();

        if (!response.ok) {
            throw new Error(data.error || "Something went wrong.");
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
            "Error: " + error.message,
            "ai"
        );

    }

    finally {

        sendBtn.disabled = false;

        sendBtn.textContent = "➤";

        userInput.focus();

    }

}


// Button click

sendBtn.addEventListener("click", sendMessage);


// Enter key

userInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        sendMessage();

    }

});


// Auto resize

userInput.addEventListener("input", function () {

    this.style.height = "auto";

    this.style.height = this.scrollHeight + "px";

});


// Suggestion buttons

document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", function () {

        userInput.value = this.textContent.replace(/^[^\w]+/, "").trim();

        sendMessage();

    });

});


// New Chat

newChat.addEventListener("click", function () {

    history = [];

    chatArea.innerHTML = "";

    chatArea.style.display = "none";

    welcome.style.display = "block";

    userInput.value = "";

});