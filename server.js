const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config(); // Load environment variables from .env file

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Configuration from environment variables
const LLM_CONFIG = {
    provider: 'anthropic',
    apiKey: process.env.LLM_API_KEY,
    endpoint: process.env.LLM_ENDPOINT,
    model: process.env.LLM_MODEL || 'claude-haiku-4-5'
};

// Validate required environment variables
if (!LLM_CONFIG.apiKey) {
    console.error('ERROR: LLM_API_KEY environment variable is not set.');
    console.error('Please set the LLM_API_KEY in your .env file or as an environment variable.');
    process.exit(1);
}

if (!LLM_CONFIG.endpoint) {
    console.error('ERROR: LLM_ENDPOINT environment variable is not set.');
    console.error('Please set the LLM_ENDPOINT in your .env file or as an environment variable.');
    process.exit(1);
}

console.log('LLM Configuration loaded successfully');
console.log(`Provider: ${LLM_CONFIG.provider}`);
console.log(`Model: ${LLM_CONFIG.model}`);
console.log(`Endpoint: ${LLM_CONFIG.endpoint}`);


// API endpoint for LLM requests
app.post('/api/search', async (req, res) => {
    try {
        const { word } = req.body;

        if (!word) {
            return res.status(400).json({ error: 'Word is required' });
        }

        const prompt = `Find 8-12 words that are similar to "${word}". Return ONLY a simple comma-separated list of words, with no additional text or explanations.`;

        const requestBody = {
            model: LLM_CONFIG.model,
            max_tokens: 150,
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ]
        };

        const headers = {
            'Content-Type': 'application/json',
            'api-key': LLM_CONFIG.apiKey,
            'Ocp-Apim-Subscription-Key': LLM_CONFIG.apiKey,
            'anthropic-version': '2023-06-01'
        };

        // Add subscription key as query parameter as well (some APIM configs require this)
        const url = new URL(LLM_CONFIG.endpoint);
        url.searchParams.append('subscription-key', LLM_CONFIG.apiKey);

        console.log('Sending request to:', url.toString());
        console.log('Headers:', headers);

        const response = await fetch(url.toString(), {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('API Error:', response.status, response.statusText, errorText);
            return res.status(response.status).json({ 
                error: `API request failed: ${response.statusText}`,
                details: errorText
            });
        }

        const data = await response.json();

        if (LLM_CONFIG.provider === 'anthropic') {
            return res.json({ result: data.content[0].text });
        }

    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Serve index.html for root path
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});
