
// MEMORY MASTER - SHARED JAVASCRIPT

const STORAGE_KEY = "memoryMasterStats";

const defaultStats = {
    bestScore: 0,
    gamesPlayed: 0,
    gamesCompleted: 0,
    totalMoves: 0
};

function getStats() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return { ...defaultStats, ...(saved || {}) };
    } catch {
        return { ...defaultStats };
    }
}

function saveStats(stats) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

// HOME PAGE

function loadHomeStats() {
    const stats = getStats();

    const elements = {
        bestScore: stats.bestScore,
        gamesPlayed: stats.gamesPlayed,
        gamesCompleted: stats.gamesCompleted,
        averageMoves: stats.gamesCompleted
            ? Math.round(stats.totalMoves / stats.gamesCompleted)
            : 0
    };

    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    });
}

function startGame() {
    const difficulty = document.getElementById("difficulty").value;

    localStorage.setItem("memoryDifficulty", difficulty);
    localStorage.setItem("memoryLevel", "1");

    sessionStorage.setItem("memoryNewGame", "true");

    window.location.href = "game.html";
}

// GAME SETTINGS

const symbols = [
    "🍎", "🚀", "🌙", "⭐", "🎯", "🎸",
    "🐱", "⚽", "🍕", "💎", "🔥", "🌈",
    "🦁", "🎮", "🚗", "🎁", "🍀", "👑"
];

const difficultySettings = {
    easy: { pairs: 8, columns: 4, label: "Easy Mode" },
    medium: { pairs: 10, columns: 5, label: "Medium Mode" },
    hard: { pairs: 12, columns: 6, label: "Hard Mode" }
};

let cards = [];
let firstCard = null;
let secondCard = null;
let locked = false;
let moves = 0;
let matches = 0;
let score = 0;
let seconds = 0;
let timerInterval = null;
let timerStarted = false;
let currentLevel = 1;
let totalPairs = 8;

// Format timer

function formatTime(value) {
    const minutes = Math.floor(value / 60);
    const remainingSeconds = value % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );
}

// Start timer

function startTimer() {
    if (timerStarted) return;

    timerStarted = true;

    timerInterval = setInterval(() => {
        seconds++;

        const timer = document.getElementById("timer");
        if (timer) timer.textContent = formatTime(seconds);
    }, 1000);
}

// Create a shuffled deck

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
}

// Initialize game

function initializeGame(countAsNewGame = false) {
    const difficulty =
        localStorage.getItem("memoryDifficulty") || "easy";

    const settings = difficultySettings[difficulty];

    currentLevel = Number(localStorage.getItem("memoryLevel")) || 1;

    // Each new level adds one pair, up to 18 pairs.
    totalPairs = Math.min(settings.pairs + currentLevel - 1, 18);

    moves = 0;
    matches = 0;
    score = 0;
    seconds = 0;

    firstCard = null;
    secondCard = null;
    locked = false;
    timerStarted = false;

    clearInterval(timerInterval);

    const timer = document.getElementById("timer");
    const level = document.getElementById("level");
    const difficultyLabel = document.getElementById("difficultyLabel");
    const board = document.getElementById("gameBoard");

    if (!board) return;

    timer.textContent = "00:00";
    level.textContent = currentLevel;
    difficultyLabel.textContent = settings.label;

    document.getElementById("moves").textContent = "0";
    document.getElementById("matched").textContent = `0/${totalPairs}`;
    document.getElementById("score").textContent = "0";
    document.getElementById("progressBar").style.width = "0%";

    document.getElementById("gameMessage").innerHTML =
        "<p>Find all matching pairs to complete the level.</p>";

    document.getElementById("winModal").classList.remove("show");

    if (countAsNewGame) {
        const stats = getStats();
        stats.gamesPlayed++;
        saveStats(stats);
    }

    const selectedSymbols = symbols.slice(0, totalPairs);

    cards = shuffle([...selectedSymbols, ...selectedSymbols]);

    board.style.gridTemplateColumns =
        `repeat(${settings.columns}, minmax(0, 1fr))`;

    board.innerHTML = "";

    cards.forEach((symbol, index) => {
        const card = document.createElement("button");

        card.className = "memory-card";
        card.type = "button";
        card.textContent = "?";
        card.dataset.symbol = symbol;
        card.dataset.index = index;
        card.setAttribute("aria-label", "Hidden memory card");

        card.addEventListener("click", () => flipCard(card));

        board.appendChild(card);
    });
}

// Flip a card

function flipCard(card) {
    if (
        locked ||
        card.classList.contains("flipped") ||
        card.classList.contains("matched")
    ) {
        return;
    }

    startTimer();

    card.classList.add("flipped");
    card.textContent = card.dataset.symbol;
    card.setAttribute("aria-label", `Card ${card.dataset.symbol}`);

    if (!firstCard) {
        firstCard = card;
        return;
    }

    secondCard = card;
    moves++;

    document.getElementById("moves").textContent = moves;

    checkMatch();
}

// Check whether cards match

function checkMatch() {
    if (firstCard.dataset.symbol === secondCard.dataset.symbol) {
        firstCard.classList.add("matched");
        secondCard.classList.add("matched");

        matches++;
        score += 100;

        firstCard = null;
        secondCard = null;

        updateGameStats();

        if (matches === totalPairs) {
            finishGame();
        }
    } else {
        locked = true;

        setTimeout(() => {
            firstCard.classList.remove("flipped");
            secondCard.classList.remove("flipped");

            firstCard.textContent = "?";
            secondCard.textContent = "?";

            firstCard.setAttribute("aria-label", "Hidden memory card");
            secondCard.setAttribute("aria-label", "Hidden memory card");

            firstCard = null;
            secondCard = null;
            locked = false;
        }, 850);
    }
}

// Update score and progress

function updateGameStats() {
    document.getElementById("matched").textContent =
        `${matches}/${totalPairs}`;

    document.getElementById("score").textContent = score;

    const percentage = (matches / totalPairs) * 100;

    document.getElementById("progressBar").style.width =
        percentage + "%";

    document.getElementById("gameMessage").innerHTML =
        `<p>${matches} of ${totalPairs} pairs found. Keep going!</p>`;
}

// Complete level

function finishGame() {
    clearInterval(timerInterval);

    // Award a bonus for fewer moves and faster completion.
    const moveBonus = Math.max(0, (totalPairs * 3 - moves) * 10);
    const timeBonus = Math.max(0, 300 - seconds);

    score += moveBonus + timeBonus;

    const stats = getStats();

    stats.gamesCompleted++;
    stats.totalMoves += moves;

    if (score > stats.bestScore) {
        stats.bestScore = score;
    }

    saveStats(stats);

    document.getElementById("finalScore").textContent = score;
    document.getElementById("finalMoves").textContent = moves;
    document.getElementById("finalTime").textContent = formatTime(seconds);

    document.getElementById("gameMessage").innerHTML =
        "<p>Congratulations! You completed this level.</p>";

    document.getElementById("winModal").classList.add("show");
}

// Move to next level

function nextLevel() {
    currentLevel++;

    localStorage.setItem("memoryLevel", currentLevel);

    initializeGame(false);
}

// Restart current level

function restartGame() {
    initializeGame(false);
}

// PAGE INITIALIZATION

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("bestScore")) {
        loadHomeStats();
    }

    if (document.getElementById("gameBoard")) {
        const isNewGame =
            sessionStorage.getItem("memoryNewGame") === "true";

        sessionStorage.removeItem("memoryNewGame");

        initializeGame(isNewGame);
    }
});
