/**
 * VOYAGER - Core Engine
 * Agent A Implementation
 */

// --- Constants & Configuration ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const BASE_SPEED = 2.5;
const BOOST_MULTIPLIER = 2.0;
const BRAKE_MULTIPLIER = 0.5;

const GameState = {
    START: 'START',
    PLAYING: 'PLAYING',
    FAIL: 'FAIL',
    WIN: 'WIN',
    LEADERBOARD: 'LEADERBOARD'
};

// --- Constellation Data ---
// Normalized coordinates (0-100) scaled to canvas size
const CONSTELLATIONS = [
    {
        name: "Aries",
        stars: [{ x: 20, y: 30 }, { x: 40, y: 25 }, { x: 60, y: 40 }, { x: 70, y: 60 }],
        timeLimit: 30
    },
    {
        name: "Taurus",
        stars: [{ x: 80, y: 20 }, { x: 60, y: 30 }, { x: 50, y: 50 }, { x: 40, y: 40 }, { x: 20, y: 45 }],
        timeLimit: 28
    },
    {
        name: "Gemini",
        stars: [{ x: 30, y: 20 }, { x: 30, y: 70 }, { x: 50, y: 20 }, { x: 50, y: 70 }, { x: 40, y: 45 }],
        timeLimit: 26
    },
    {
        name: "Cancer",
        stars: [{ x: 50, y: 30 }, { x: 50, y: 50 }, { x: 40, y: 65 }, { x: 60, y: 65 }],
        timeLimit: 24
    },
    {
        name: "Leo",
        stars: [{ x: 20, y: 60 }, { x: 40, y: 60 }, { x: 50, y: 40 }, { x: 70, y: 35 }, { x: 80, y: 50 }, { x: 75, y: 70 }],
        timeLimit: 22
    },
    {
        name: "Virgo",
        stars: [{ x: 30, y: 30 }, { x: 40, y: 50 }, { x: 60, y: 50 }, { x: 70, y: 30 }, { x: 80, y: 60 }, { x: 50, y: 80 }],
        timeLimit: 20
    },
    {
        name: "Libra",
        stars: [{ x: 40, y: 30 }, { x: 60, y: 30 }, { x: 50, y: 60 }, { x: 30, y: 80 }, { x: 70, y: 80 }],
        timeLimit: 18
    },
    {
        name: "Scorpio",
        stars: [{ x: 70, y: 20 }, { x: 60, y: 30 }, { x: 50, y: 40 }, { x: 45, y: 60 }, { x: 55, y: 75 }, { x: 70, y: 80 }],
        timeLimit: 16
    },
    {
        name: "Sagittarius",
        stars: [{ x: 30, y: 40 }, { x: 50, y: 40 }, { x: 40, y: 20 }, { x: 60, y: 60 }, { x: 40, y: 80 }, { x: 20, y: 60 }],
        timeLimit: 14
    },
    {
        name: "Capricorn",
        stars: [{ x: 20, y: 30 }, { x: 50, y: 20 }, { x: 80, y: 30 }, { x: 70, y: 60 }, { x: 30, y: 60 }],
        timeLimit: 12
    },
    {
        name: "Aquarius",
        stars: [{ x: 20, y: 50 }, { x: 35, y: 40 }, { x: 50, y: 55 }, { x: 65, y: 40 }, { x: 80, y: 50 }, { x: 50, y: 80 }],
        timeLimit: 10
    },
    {
        name: "Pisces",
        stars: [{ x: 10, y: 20 }, { x: 30, y: 30 }, { x: 50, y: 50 }, { x: 70, y: 70 }, { x: 90, y: 80 }, { x: 60, y: 90 }],
        timeLimit: 8
    }
];

// --- Global State ---
let canvas, ctx;
let currentState = GameState.START;
let keys = {};
let ship = {
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    angle: 0,
    radius: 10
};
let currentLevel = 0;
let connectedStars = []; // Indices of stars connected in current level
let levelStartTime = 0;
let totalScore = 0;

// --- Initialization ---
function init() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    window.addEventListener('keydown', (e) => {
        keys[e.key] = true;
        handleGlobalInputs(e);
    });
    window.addEventListener('keyup', (e) => keys[e.key] = false);

    // Communication Bridge
    window.Voyager = window.Voyager || {};
    window.Voyager.resetGame = resetGame;

    requestAnimationFrame(gameLoop);
}

function handleGlobalInputs(e) {
    if (e.key === 'Enter') {
        if (currentState === GameState.START || currentState === GameState.FAIL) {
            startLevel(0);
        } else if (currentState === GameState.WIN) {
            showLeaderboard();
        } else if (currentState === GameState.LEADERBOARD) {
            resetGame();
        }
    }

    // Dev Shortcut: Shift + D
    if (e.shiftKey && e.key === 'D' && currentState === GameState.PLAYING) {
        totalScore = 1200; // Award fixed score for dev shortcut
        winGame();
    }
}

function resetGame() {
    currentLevel = 0;
    totalScore = 0;
    startLevel(0);
}

function startLevel(levelIndex) {
    if (levelIndex >= CONSTELLATIONS.length) {
        winGame();
        return;
    }
    currentLevel = levelIndex;
    connectedStars = [0]; // Start with the first star "found"
    levelStartTime = Date.now();
    currentState = GameState.PLAYING;

    // Position ship at the first star
    const firstStar = getStarCoords(CONSTELLATIONS[currentLevel].stars[0]);
    ship.x = firstStar.x;
    ship.y = firstStar.y;

    updateOverlays();
}

function updateOverlays() {
    document.querySelectorAll('.overlay').forEach(el => el.classList.remove('active'));
    if (currentState === GameState.START) document.getElementById('start-screen').classList.add('active');
    if (currentState === GameState.FAIL) document.getElementById('fail-screen').classList.add('active');
    if (currentState === GameState.WIN) document.getElementById('win-screen').classList.add('active');
    if (currentState === GameState.LEADERBOARD) document.getElementById('leaderboard-screen').classList.add('active');
}

function failGame() {
    currentState = GameState.FAIL;
    updateOverlays();
}

function winGame() {
    currentState = GameState.WIN;
    updateOverlays();
}

function showLeaderboard() {
    currentState = GameState.LEADERBOARD;
    updateOverlays();
    if (window.Voyager && typeof window.Voyager.showLeaderboard === 'function') {
        window.Voyager.showLeaderboard(totalScore);
    } else {
        console.warn("Leaderboard logic (Agent B) not found.");
    }
}

// --- Physics & Logic ---
function update() {
    if (currentState !== GameState.PLAYING) return;

    const constellation = CONSTELLATIONS[currentLevel];
    const elapsed = (Date.now() - levelStartTime) / 1000;

    if (elapsed > constellation.timeLimit) {
        failGame();
        return;
    }

    // Movement logic
    let dx = 0;
    let dy = 0;
    if (keys['ArrowUp']) dy -= 1;
    if (keys['ArrowDown']) dy += 1;
    if (keys['ArrowLeft']) dx -= 1;
    if (keys['ArrowRight']) dx += 1;

    if (dx !== 0 || dy !== 0) {
        // Normalize
        const mag = Math.sqrt(dx * dx + dy * dy);
        dx /= mag;
        dy /= mag;

        // Apply Speed
        let speed = BASE_SPEED;
        if (keys['Shift']) speed *= BOOST_MULTIPLIER;
        if (keys['z'] || keys['Z']) speed *= BRAKE_MULTIPLIER;

        ship.x += dx * speed;
        ship.y += dy * speed;

        // Rotation
        ship.angle = Math.atan2(dy, dx);

        // Boundaries
        ship.x = Math.max(0, Math.min(CANVAS_WIDTH, ship.x));
        ship.y = Math.max(0, Math.min(CANVAS_HEIGHT, ship.y));
    }

    // Check Star Connection
    const nextStarIndex = connectedStars.length;
    if (nextStarIndex < constellation.stars.length) {
        const nextStar = getStarCoords(constellation.stars[nextStarIndex]);
        const dist = Math.sqrt((ship.x - nextStar.x) ** 2 + (ship.y - nextStar.y) ** 2);

        if (dist < ship.radius + 5) {
            connectedStars.push(nextStarIndex);

            // Check if level complete
            if (connectedStars.length === constellation.stars.length) {
                totalScore += Math.floor(constellation.timeLimit - elapsed);
                setTimeout(() => startLevel(currentLevel + 1), 500);
            }
        }
    }
}

function getStarCoords(star) {
    return {
        x: (star.x / 100) * CANVAS_WIDTH,
        y: (star.y / 100) * CANVAS_HEIGHT
    };
}

// --- Rendering ---
function draw() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (currentState === GameState.PLAYING) {
        drawStars();
        drawShip();
        drawUI();
    }
}

function drawStars() {
    const constellation = CONSTELLATIONS[currentLevel];

    // Draw connections
    for (let i = 0; i < constellation.stars.length - 1; i++) {
        const p1 = getStarCoords(constellation.stars[i]);
        const p2 = getStarCoords(constellation.stars[i + 1]);

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);

        if (connectedStars.includes(i) && connectedStars.includes(i + 1)) {
            // Solid Neon Line
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.setLineDash([]);
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#00ffff';
        } else {
            // Dotted Guide Line
            ctx.strokeStyle = 'rgba(255, 0, 187, 0.5)';
            ctx.lineWidth = 1;
            ctx.setLineDash([5, 5]);
            ctx.shadowBlur = 0;
        }
        ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    // Draw Stars
    constellation.stars.forEach((star, index) => {
        const coords = getStarCoords(star);
        ctx.beginPath();
        ctx.arc(coords.x, coords.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = connectedStars.includes(index) ? '#00ffff' : '#ff00bb';
        if (connectedStars.includes(index)) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#00ffff';
        }
        ctx.fill();
        ctx.shadowBlur = 0;
    });
}

function drawShip() {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);

    // Triangle Ship
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-10, 10);
    ctx.closePath();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#ffffff';
    ctx.stroke();

    // Engine Trail (if moving)
    if (keys['ArrowUp'] || keys['ArrowDown'] || keys['ArrowLeft'] || keys['ArrowRight']) {
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-20, 0);
        ctx.strokeStyle = keys['Shift'] ? '#ff00bb' : '#00ffff';
        ctx.stroke();
    }

    ctx.restore();
}

function drawUI() {
    const constellation = CONSTELLATIONS[currentLevel];
    const elapsed = (Date.now() - levelStartTime) / 1000;
    const remaining = Math.max(0, constellation.timeLimit - elapsed).toFixed(1);

    ctx.fillStyle = '#00ffff';
    ctx.font = '16px "Press Start 2P"';
    ctx.textAlign = 'left';
    ctx.fillText(constellation.name.toUpperCase(), 20, 40);

    ctx.textAlign = 'right';
    ctx.fillStyle = remaining < 5 ? '#ff00bb' : '#00ffff';
    ctx.fillText(`TIME: ${remaining}s`, CANVAS_WIDTH - 20, 40);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px Courier New';
    ctx.fillText(`Stars: ${connectedStars.length}/${constellation.stars.length}`, CANVAS_WIDTH / 2, 40);
}

// --- Main Loop ---
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Launch
window.onload = init;
