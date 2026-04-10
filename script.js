// State
let currentMode = 'chat';
let chatHistory = [];

// DOM Elements
const apiKeyInput = document.getElementById('apiKey');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const modeBtns = document.querySelectorAll('.mode-btn');
const activeModeTitle = document.getElementById('activeModeTitle');
const messagesContainer = document.getElementById('messagesContainer');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const generateImgBtn = document.getElementById('generateImgBtn');
const typingIndicator = document.getElementById('typingIndicator');

// Load API key from local storage
if (localStorage.getItem('hf_nexus_api_key')) {
    apiKeyInput.value = localStorage.getItem('hf_nexus_api_key');
}

// Event Listeners
saveKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (key) {
        localStorage.setItem('hf_nexus_api_key', key);
        saveKeyBtn.textContent = 'Saved!';
        setTimeout(() => saveKeyBtn.textContent = 'Save Key', 2000);
    }
});

modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Update active class
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // Update state
        currentMode = btn.dataset.mode;
        
        // Update UI
        if (currentMode === 'chat') {
            activeModeTitle.textContent = 'AI Assistant';
            sendBtn.classList.remove('hidden');
            generateImgBtn.classList.add('hidden');
            userInput.placeholder = "Type your message here...";
        } else {
            activeModeTitle.textContent = 'Image Generator';
            sendBtn.classList.add('hidden');
            generateImgBtn.classList.remove('hidden');
            userInput.placeholder = "Describe the image you want to generate...";
        }
    });
});

userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        if (currentMode === 'chat') {
            handleChat();
        } else {
            handleImageGeneration();
        }
    }
});

sendBtn.addEventListener('click', handleChat);
generateImgBtn.addEventListener('click', handleImageGeneration);

// Helper Functions
function addMessage(role, content, isImage = false) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    
    if (role === 'user') {
        messageDiv.classList.add('user-message');
        messageDiv.innerHTML = `
            <div class="avatar user-avatar">U</div>
            <div class="bubble glass-panel"></div>
        `;
    } else {
        messageDiv.classList.add('ai-message');
        messageDiv.innerHTML = `
            <div class="avatar ai-avatar">AI</div>
            <div class="bubble glass-panel"></div>
        `;
    }
    
    const bubble = messageDiv.querySelector('.bubble');
    
    if (isImage) {
        const img = document.createElement('img');
        img.src = content;
        img.classList.add('generated-image');
        bubble.appendChild(img);
    } else {
        bubble.textContent = content;
    }
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showTypingIndicator() {
    typingIndicator.classList.remove('hidden');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
    typingIndicator.classList.add('hidden');
}

function getApiKey() {
    const token = apiKeyInput.value.trim();
    if (!token) {
        alert('Please save your API key in the configuration panel first.');
        return null;
    }
    return token;
}

// Chat Implementation
async function queryChat(data) {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("Missing API Key");
    
    // We try OpenRouter if using standard structure, but since the user provided HF token
    // We will construct this to be compatible with Hugging Face Serverless endpoint
    // OR we will use HuggingFace inference text generation endpoint for flexibility.
    
    const isHuggingFace = apiKey.startsWith("hf_");
    
    // Note: The assignment specifies openrouter, but works with HF text generation too.
    const endpoint = isHuggingFace ? 
        "https://router.huggingface.co/v1/chat/completions" : 
        "https://openrouter.ai/api/v1/chat/completions";
        
    let bodyData;
    
    if (isHuggingFace) {
        // Standard OpenAI/OpenRouter payload works with Hugging Face router v1 API
        bodyData = JSON.stringify({
            model: "deepseek-ai/DeepSeek-R1:fastest",
            messages: data.messages
        });
    } else {
        // Standard OpenAI/OpenRouter payload
        bodyData = JSON.stringify(data);
    }

    const response = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: bodyData,
    });
    
    const result = await response.json();
    return { result, isHuggingFace };
}

async function handleChat() {
    const text = userInput.value.trim();
    if (!text) return;
    
    const apiKey = getApiKey();
    if (!apiKey) return;
    
    // UI Update - User msg
    addMessage('user', text);
    userInput.value = '';
    
    // Update state
    chatHistory.push({ role: 'user', content: text });
    
    // Loading state
    showTypingIndicator();
    sendBtn.disabled = true;
    
    try {
        const responseCtx = await queryChat({
            model: "google/gemini-2.5-flash", // Used for OpenRouter 
            messages: chatHistory,
        });
        
        let reply = "";
        
        if (responseCtx.isHuggingFace) {
             const resObj = responseCtx.result;
             if (resObj && resObj.choices && resObj.choices.length > 0) {
                 reply = resObj.choices[0].message.content;
                 // Remove reasoning content wrapper like <think>...</think> if present
                 reply = reply.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
             } else if (responseCtx.result.error) {
                 reply = "Error: " + responseCtx.result.error;
             }
        } else {
            reply = responseCtx.result.choices[0].message.content;
        }
        
        chatHistory.push({ role: 'assistant', content: reply });
        addMessage('ai', reply);
        
    } catch (error) {
        console.error("Chat error:", error);
        addMessage('ai', "Sorry, I couldn't connect to the AI model. Check your API key and connection.");
    } finally {
        hideTypingIndicator();
        sendBtn.disabled = false;
        userInput.focus();
    }
}

// Image Generation Implementation
async function generateImage(prompt) {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("Missing API Key");

    const response = await fetch(
        "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
        {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ inputs: prompt }),
        }
    );
    
    if (!response.ok) {
        throw new Error("Failed to generate image.");
    }
    
    return await response.blob();
}

async function handleImageGeneration() {
    const prompt = userInput.value.trim();
    if (!prompt) return;
    
    const apiKey = getApiKey();
    if (!apiKey) return;
    
    addMessage('user', prompt);
    userInput.value = '';
    
    showTypingIndicator();
    generateImgBtn.disabled = true;
    
    try {
        const blob = await generateImage(prompt);
        const imageUrl = URL.createObjectURL(blob);
        addMessage('ai', imageUrl, true);
    } catch (error) {
        console.error("Image gen error:", error);
        addMessage('ai', "Image generation failed. The model might be loading or the prompt was blocked.");
    } finally {
        hideTypingIndicator();
        generateImgBtn.disabled = false;
        userInput.focus();
    }
}
