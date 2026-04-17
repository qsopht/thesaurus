const form = document.getElementById('wordForm');
const wordInput = document.getElementById('wordInput');
const responseSection = document.getElementById('responseSection');
const errorMessage = document.getElementById('errorMessage');
const spinner = document.getElementById('spinner');
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const word = wordInput.value.trim();

    // Validate single word
    if (word.split(/\s+/).length > 1) {
        showError('Please enter only a single word.');
        return;
    }

    if (!word) {
        showError('Please enter a word.');
        return;
    }

    // Show loading state
    showLoading(true);
    hideError();

    try {
        const response = await sendToLLM(word);
        displayResponse(response);
    } catch (error) {
        showError(`Error: ${error.message}`);
    } finally {
        showLoading(false);
    }
});

async function sendToLLM(word) {
    // Make request to local server endpoint
    const res = await fetch('/api/search', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ word: word })
    });

    if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || `API request failed: ${res.statusText}`);
    }

    const data = await res.json();
    return data.result;
}

function displayResponse(text) {
    const wordButtons = document.getElementById('wordButtons');
    const wordsSection = document.getElementById('wordsSection');
    
    // Parse the comma-separated list of words
    const words = text
        .split(',')
        .map(w => w.trim())
        .filter(w => w.length > 0);
    
    // Create buttons for each word
    wordButtons.innerHTML = words
        .map(w => `<button type="button" class="word-button" onclick="searchWord('${escapeHtml(w)}')">\n${escapeHtml(w)}\n</button>`)
        .join('');
    
    wordsSection.classList.add('show');
}

function searchWord(word) {
    wordInput.value = word;
    form.dispatchEvent(new Event('submit'));
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    responseSection.classList.add('show');
}

function hideError() {
    errorMessage.classList.remove('show');
    errorMessage.textContent = '';
}

function showLoading(isLoading) {
    submitButton.disabled = isLoading;
    if (isLoading) {
        spinner.classList.add('show');
    } else {
        spinner.classList.remove('show');
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
