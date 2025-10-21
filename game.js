const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const scoreDisplay = document.getElementById('score');
const finalScoreDisplay = document.getElementById('finalScore');
const bestScoreDisplay = document.getElementById('bestScore');

// Game constants
const GRAVITY = 0.5;
const JUMP_STRENGTH = -9;
const PIPE_SPEED = 2;
const PIPE_GAP = 150;
const PIPE_WIDTH = 60;
const PIPE_FREQUENCY = 90; // frames between pipes

// Game state
let gameState = 'start'; // 'start', 'playing', 'gameOver'
let score = 0;
let bestScore = localStorage.getItem('flappyBirdBest') || 0;
let frameCount = 0;

// Bird object
const bird = {
    x: 100,
    y: canvas.height / 2,
    width: 30,
    height: 30,
    velocity: 0,

    draw() {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
        ctx.fill();

        // Eye
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2 + 5, this.y + this.height / 2 - 5, 3, 0, Math.PI * 2);
        ctx.fill();

        // Beak
        ctx.fillStyle = '#FF6347';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width, this.y + this.height / 2);
        ctx.lineTo(this.x + this.width + 10, this.y + this.height / 2 - 5);
        ctx.lineTo(this.x + this.width + 10, this.y + this.height / 2 + 5);
        ctx.closePath();
        ctx.fill();
    },

    update() {
        this.velocity += GRAVITY;
        this.y += this.velocity;

        // Keep bird in bounds
        if (this.y + this.height > canvas.height) {
            this.y = canvas.height - this.height;
            this.velocity = 0;
            if (gameState === 'playing') {
                endGame();
            }
        }

        if (this.y < 0) {
            this.y = 0;
            this.velocity = 0;
        }
    },

    jump() {
        this.velocity = JUMP_STRENGTH;
    },

    reset() {
        this.y = canvas.height / 2;
        this.velocity = 0;
    }
};

// Pipes array
const pipes = [];

class Pipe {
    constructor() {
        this.x = canvas.width;
        this.width = PIPE_WIDTH;

        // Random gap position
        const minGapY = 100;
        const maxGapY = canvas.height - PIPE_GAP - 100;
        this.gapY = Math.random() * (maxGapY - minGapY) + minGapY;

        this.scored = false;
    }

    draw() {
        // Top pipe
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(this.x, 0, this.width, this.gapY);
        ctx.strokeStyle = '#2E7D32';
        ctx.lineWidth = 3;
        ctx.strokeRect(this.x, 0, this.width, this.gapY);

        // Top pipe cap
        ctx.fillRect(this.x - 5, this.gapY - 20, this.width + 10, 20);
        ctx.strokeRect(this.x - 5, this.gapY - 20, this.width + 10, 20);

        // Bottom pipe
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(this.x, this.gapY + PIPE_GAP, this.width, canvas.height - this.gapY - PIPE_GAP);
        ctx.strokeRect(this.x, this.gapY + PIPE_GAP, this.width, canvas.height - this.gapY - PIPE_GAP);

        // Bottom pipe cap
        ctx.fillRect(this.x - 5, this.gapY + PIPE_GAP, this.width + 10, 20);
        ctx.strokeRect(this.x - 5, this.gapY + PIPE_GAP, this.width + 10, 20);
    }

    update() {
        this.x -= PIPE_SPEED;
    }

    collidesWith(bird) {
        // Check if bird is in horizontal range of pipe
        if (bird.x + bird.width > this.x && bird.x < this.x + this.width) {
            // Check if bird hits top or bottom pipe
            if (bird.y < this.gapY || bird.y + bird.height > this.gapY + PIPE_GAP) {
                return true;
            }
        }
        return false;
    }

    isOffScreen() {
        return this.x + this.width < 0;
    }

    isPassed(bird) {
        return !this.scored && this.x + this.width < bird.x;
    }
}

// Input handling
function handleInput() {
    if (gameState === 'start') {
        startGame();
    } else if (gameState === 'playing') {
        bird.jump();
    } else if (gameState === 'gameOver') {
        resetGame();
    }
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        handleInput();
    }
});

canvas.addEventListener('click', handleInput);

// Game functions
function startGame() {
    gameState = 'playing';
    startScreen.classList.add('hidden');
    scoreDisplay.classList.remove('hidden');
}

function endGame() {
    gameState = 'gameOver';

    // Update best score
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('flappyBirdBest', bestScore);
    }

    finalScoreDisplay.textContent = score;
    bestScoreDisplay.textContent = bestScore;
    gameOverScreen.classList.remove('hidden');
    scoreDisplay.classList.add('hidden');
}

function resetGame() {
    gameState = 'start';
    score = 0;
    frameCount = 0;
    pipes.length = 0;
    bird.reset();
    gameOverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
}

function updateScore() {
    scoreDisplay.textContent = score;
}

// Game loop
function gameLoop() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background (already set in CSS, but we can add clouds/ground)
    drawBackground();

    if (gameState === 'playing') {
        frameCount++;

        // Spawn pipes
        if (frameCount % PIPE_FREQUENCY === 0) {
            pipes.push(new Pipe());
        }

        // Update and draw pipes
        for (let i = pipes.length - 1; i >= 0; i--) {
            pipes[i].update();
            pipes[i].draw();

            // Check collision
            if (pipes[i].collidesWith(bird)) {
                endGame();
            }

            // Check if pipe is passed for scoring
            if (pipes[i].isPassed(bird)) {
                pipes[i].scored = true;
                score++;
                updateScore();
            }

            // Remove off-screen pipes
            if (pipes[i].isOffScreen()) {
                pipes.splice(i, 1);
            }
        }

        // Update and draw bird
        bird.update();
    }

    bird.draw();

    requestAnimationFrame(gameLoop);
}

function drawBackground() {
    // Draw some clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(100, 100, 30, 0, Math.PI * 2);
    ctx.arc(130, 100, 40, 0, Math.PI * 2);
    ctx.arc(160, 100, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(300, 150, 35, 0, Math.PI * 2);
    ctx.arc(335, 150, 45, 0, Math.PI * 2);
    ctx.arc(375, 150, 35, 0, Math.PI * 2);
    ctx.fill();

    // Draw ground
    const groundHeight = canvas.height * 0.3;
    ctx.fillStyle = '#8B7355';
    ctx.fillRect(0, canvas.height - groundHeight, canvas.width, groundHeight);

    // Ground grass
    ctx.fillStyle = '#7CFC00';
    ctx.fillRect(0, canvas.height - groundHeight, canvas.width, 20);
}

// Initialize best score display
bestScoreDisplay.textContent = bestScore;

// Start game loop
gameLoop();
