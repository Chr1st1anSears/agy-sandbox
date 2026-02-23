/**
 * Agent B: Social & Persistence Layer
 * Responsible for Firebase initialization, Firestore queries, and high-score UI management.
 */

// Initialize Firebase App, Firestore, and Auth
const app = firebase.app();
const db = app.firestore();
const auth = firebase.auth();

// Ensure Voyager namespace exists
window.Voyager = window.Voyager || {};

/**
 * Reveal the leaderboard and handle logic.
 * @param {number} score - The player's final score.
 */
window.Voyager.showLeaderboard = async function (score) {
    const screen = document.getElementById('leaderboard-screen');
    const container = document.getElementById('leaderboard-container');

    // Switch to Leaderboard screen
    document.querySelectorAll('.overlay').forEach(el => el.classList.remove('active'));
    screen.classList.add('active');

    // Anonymous Sign-In
    try {
        if (!auth.currentUser) {
            await auth.signInAnonymously();
        }
    } catch (error) {
        console.error("Auth failed:", error);
    }

    // Render submission UI or just the list
    if (score >= 0) {
        renderSubmissionUI(score, container);
    } else {
        fetchAndRenderScores(container);
    }
};

/**
 * Handle score submission UI.
 */
function renderSubmissionUI(score, container) {
    container.innerHTML = `
        <p>YOUR SCORE: ${score}</p>
        <p>ENTER INITIALS (3 LETTERS):</p>
        <div style="margin: 20px 0;">
            <input type="text" id="initials-input" maxlength="3" autofocus 
                   style="background: transparent; color: #00ffff; border: 2px solid #ff00bb; 
                          padding: 10px; font-family: 'Press Start 2P', cursive; text-align: center;
                          width: 100px; text-transform: uppercase;">
        </div>
        <div id="submit-status" style="font-size: 10px; color: #ff00bb;"></div>
    `;

    const input = document.getElementById('initials-input');
    input.focus();

    input.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter') {
            e.stopPropagation(); // Prevent global restart trigger
            const initials = input.value.toUpperCase().trim();
            if (initials.length === 3) {
                input.disabled = true;
                document.getElementById('submit-status').innerText = 'SAVING...';
                await saveScore(initials, score);
                fetchAndRenderScores(container);
            } else {
                document.getElementById('submit-status').innerText = 'MUST BE 3 LETTERS';
            }
        }
    });
}

/**
 * Save score to Firestore.
 */
async function saveScore(name, score) {
    try {
        await db.collection('scores').add({
            name: name,
            score: score,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            uid: auth.currentUser?.uid || 'anon'
        });
    } catch (error) {
        console.error("Error saving score:", error);
    }
}

/**
 * Fetch top 10 scores and render to container.
 */
async function fetchAndRenderScores(container) {
    container.innerHTML = '<p>FETCHING TOP PILOTS...</p>';

    try {
        const snapshot = await db.collection('scores')
            .orderBy('score', 'desc')
            .limit(10)
            .get();

        let html = '<table style="width: 100%; font-family: Courier New; border-spacing: 10px 5px;">';
        html += '<tr><th style="text-align: left; color: #00ffff;">RANK</th><th style="text-align: left; color: #00ffff;">PILOT</th><th style="text-align: right; color: #00ffff;">SCORE</th></tr>';

        let rank = 1;
        snapshot.forEach(doc => {
            const data = doc.data();
            html += `<tr>
                <td>#${rank++}</td>
                <td style="font-family: 'Press Start 2P', cursive; font-size: 10px;">${data.name}</td>
                <td style="text-align: right;">${data.score}</td>
            </tr>`;
        });

        if (snapshot.empty) {
            html = '<p>NO SCORES RECORDED YET.</p>';
        } else {
            html += '</table>';
        }

        container.innerHTML = html;
    } catch (error) {
        console.error("Error fetching scores:", error);
        container.innerHTML = '<p>COULD NOT LOAD SCORES.</p>';
    }
}

// Global keyboard listener for restart on Enter
window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const screen = document.getElementById('leaderboard-screen');
        // Only restart if the leaderboard is active and we're NOT focused on the input
        const input = document.getElementById('initials-input');
        if (screen.classList.contains('active') && document.activeElement !== input) {
            if (window.Voyager.resetGame) {
                window.Voyager.resetGame();
                screen.classList.remove('active');
            }
        }
    }
});
