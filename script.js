// Game Configuration
const CONFIG = {
    canvasWidth: 400,
    canvasHeight: 600,
    roadWidth: 300,
    laneCount: 3,
    playerSpeed: 5,
    enemySpeedMin: 2,
    enemySpeedMax: 6,
    enemySpawnRate: 2000, // milliseconds
    scoreIncreaseRate: 100, // milliseconds
    scorePerTick: 1
};

// Game State
let gameState = {
    currentScreen: 'start', // 'start', 'game', 'over'
    score: 0,
    highScore: localStorage.getItem('highScore') || 0,
    gameSpeed: 1,
    isRunning: false,
    gear: 1, // Current gear (1-5)
    maxGear: 5,
    minGear: 1
};

// Canvas Setup
let canvas;
let ctx;

// Road Configuration
let roadCenter = 200;
let laneWidth = CONFIG.roadWidth / CONFIG.laneCount;
let roadOffset = 0;
const roadLineHeight = 50;
const roadLineGap = 30;

// Player Car
let playerCar = {
    x: 200,
    targetX: 200,
    y: 500,
    width: 50,
    height: 90,
    speed: CONFIG.playerSpeed,
    color: '#e74c3c',
    steeringSpeed: 0, // Current steering velocity
    maxSteeringSpeed: 8 // Maximum steering speed
};

// Keyboard State for Steering
let keys = {
    left: false,
    right: false
};

// Enemy Cars Array
let enemyCars = [];

// Mouse/Cursor Position
let mouseX = 200;

// Game Elements
let startScreen;
let gameScreen;
let gameOverScreen;
let startBtn;
let restartBtn;
let scoreValue;
let finalScore;
let highScore;
let speedValue;

// Set canvas size based on screen size
function resizeCanvas() {
    if (!canvas) return;
    
    const maxWidth = window.innerWidth - 40;
    const maxHeight = window.innerHeight - 100;
    const aspectRatio = CONFIG.canvasWidth / CONFIG.canvasHeight;
    
    if (maxWidth / maxHeight > aspectRatio) {
        canvas.height = maxHeight;
        canvas.width = maxHeight * aspectRatio;
    } else {
        canvas.width = maxWidth;
        canvas.height = maxWidth / aspectRatio;
    }
    
    // Update road width proportionally
    CONFIG.roadWidth = (canvas.width * 0.75);
    
    // Update road center and lane width
    roadCenter = canvas.width / 2;
    laneWidth = CONFIG.roadWidth / CONFIG.laneCount;
    
    // Update player car position
    playerCar.y = canvas.height - 100;
    playerCar.x = roadCenter - playerCar.width / 2;
    playerCar.targetX = roadCenter - playerCar.width / 2;
}

// Initialize Game
function initGame() {
    // Get canvas and context
    canvas = document.getElementById('gameCanvas');
    if (!canvas) {
        console.error('Canvas element not found!');
        return;
    }
    ctx = canvas.getContext('2d');
    
    // Get game elements
    startScreen = document.getElementById('startScreen');
    gameScreen = document.getElementById('gameScreen');
    gameOverScreen = document.getElementById('gameOverScreen');
    startBtn = document.getElementById('startBtn');
    restartBtn = document.getElementById('restartBtn');
    scoreValue = document.getElementById('scoreValue');
    finalScore = document.getElementById('finalScore');
    highScore = document.getElementById('highScore');
    speedValue = document.getElementById('speedValue');
    gearValue = document.getElementById('gearValue');
    
    // Check if all elements exist
    if (!startScreen || !gameScreen || !gameOverScreen || !startBtn || !restartBtn) {
        console.error('Some game elements are missing!');
        return;
    }
    
    // Initialize canvas size
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Initialize high score display
    if (highScore) {
        highScore.textContent = gameState.highScore;
    }
    
    // Initialize sounds
    initSounds();
    
    // Set up event listeners
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', startGame);
    
    // Mouse/Touch Movement Tracking
    canvas.addEventListener('mousemove', (e) => {
        if (gameState.isRunning && canvas) {
            const rect = canvas.getBoundingClientRect();
            mouseX = e.clientX - rect.left;
            // Clamp mouse position to road boundaries
            const roadLeft = (canvas.width - CONFIG.roadWidth) / 2;
            const roadRight = roadLeft + CONFIG.roadWidth;
            mouseX = Math.max(roadLeft + playerCar.width / 2, Math.min(roadRight - playerCar.width / 2, mouseX));
            playerCar.targetX = mouseX - playerCar.width / 2;
        }
    });
    
    // Touch Support for Mobile (alternative touch steering on canvas)
    canvas.addEventListener('touchstart', (e) => {
        if (gameState.isRunning && canvas) {
            e.preventDefault();
            handleCanvasTouch(e);
        }
    }, { passive: false });
    
    canvas.addEventListener('touchmove', (e) => {
        if (gameState.isRunning && canvas) {
            e.preventDefault();
            handleCanvasTouch(e);
        }
    }, { passive: false });
    
    canvas.addEventListener('touchend', (e) => {
        if (gameState.isRunning && canvas) {
            e.preventDefault();
        }
    }, { passive: false });
}

// Handle Canvas Touch (alternative steering method)
function handleCanvasTouch(e) {
    if (!canvas || !e.touches || e.touches.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;
    const touchY = e.touches[0].clientY - rect.top;
    
    // Only use touch steering if touch is in the upper 70% of canvas (avoid button area)
    if (touchY < canvas.height * 0.7) {
        const roadLeft = (canvas.width - CONFIG.roadWidth) / 2;
        const roadRight = roadLeft + CONFIG.roadWidth;
        const clampedX = Math.max(roadLeft + playerCar.width / 2, Math.min(roadRight - playerCar.width / 2, touchX));
        playerCar.targetX = clampedX - playerCar.width / 2;
    }
}

// Setup Mobile On-Screen Controls
function setupMobileControls() {
    const btnLeft = document.getElementById('btnLeft');
    const btnRight = document.getElementById('btnRight');
    const btnGearUp = document.getElementById('btnGearUp');
    const btnGearDown = document.getElementById('btnGearDown');
    
    if (!btnLeft || !btnRight || !btnGearUp || !btnGearDown) return;
    
    // Left button
    btnLeft.addEventListener('touchstart', (e) => {
        e.preventDefault();
        keys.left = true;
        btnLeft.classList.add('active');
    });
    btnLeft.addEventListener('touchend', (e) => {
        e.preventDefault();
        keys.left = false;
        btnLeft.classList.remove('active');
    });
    btnLeft.addEventListener('mousedown', (e) => {
        e.preventDefault();
        keys.left = true;
        btnLeft.classList.add('active');
    });
    btnLeft.addEventListener('mouseup', (e) => {
        e.preventDefault();
        keys.left = false;
        btnLeft.classList.remove('active');
    });
    btnLeft.addEventListener('mouseleave', () => {
        keys.left = false;
        btnLeft.classList.remove('active');
    });
    
    // Right button
    btnRight.addEventListener('touchstart', (e) => {
        e.preventDefault();
        keys.right = true;
        btnRight.classList.add('active');
    });
    btnRight.addEventListener('touchend', (e) => {
        e.preventDefault();
        keys.right = false;
        btnRight.classList.remove('active');
    });
    btnRight.addEventListener('mousedown', (e) => {
        e.preventDefault();
        keys.right = true;
        btnRight.classList.add('active');
    });
    btnRight.addEventListener('mouseup', (e) => {
        e.preventDefault();
        keys.right = false;
        btnRight.classList.remove('active');
    });
    btnRight.addEventListener('mouseleave', () => {
        keys.right = false;
        btnRight.classList.remove('active');
    });
    
    // Gear Up button
    btnGearUp.addEventListener('touchstart', (e) => {
        e.preventDefault();
        shiftGearUp();
        btnGearUp.classList.add('active');
        setTimeout(() => btnGearUp.classList.remove('active'), 150);
    });
    btnGearUp.addEventListener('click', (e) => {
        e.preventDefault();
        shiftGearUp();
        btnGearUp.classList.add('active');
        setTimeout(() => btnGearUp.classList.remove('active'), 150);
    });
    
    // Gear Down button
    btnGearDown.addEventListener('touchstart', (e) => {
        e.preventDefault();
        shiftGearDown();
        btnGearDown.classList.add('active');
        setTimeout(() => btnGearDown.classList.remove('active'), 150);
    });
    btnGearDown.addEventListener('click', (e) => {
        e.preventDefault();
        shiftGearDown();
        btnGearDown.classList.add('active');
        setTimeout(() => btnGearDown.classList.remove('active'), 150);
    });
}

// Handle Keyboard Input
function handleKeyPress(e) {
    if (!gameState.isRunning) return;
    
    // Prevent default behavior for arrow keys
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
    }
    
    // Steering Controls
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keys.left = true;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keys.right = true;
    }
    
    // Gear Controls
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        shiftGearUp();
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        shiftGearDown();
    }
}

// Handle Keyboard Release
function handleKeyRelease(e) {
    if (!gameState.isRunning) return;
    
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keys.left = false;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keys.right = false;
    }
}

// Shift Gear Up
function shiftGearUp() {
    if (gameState.gear < gameState.maxGear) {
        gameState.gear++;
        updateGearDisplay();
        playGearShiftSound('up');
        updateSpeedFromGear();
    }
}

// Shift Gear Down
function shiftGearDown() {
    if (gameState.gear > gameState.minGear) {
        gameState.gear--;
        updateGearDisplay();
        playGearShiftSound('down');
        updateSpeedFromGear();
    }
}

// Update Gear Display
function updateGearDisplay() {
    if (gearValue) {
        gearValue.textContent = gameState.gear;
    }
}

// Update Speed Based on Gear
function updateSpeedFromGear() {
    // Base speed multiplier based on gear
    // Gear 1 = 0.6x, Gear 2 = 0.8x, Gear 3 = 1.0x, Gear 4 = 1.3x, Gear 5 = 1.6x
    const gearMultipliers = [0.6, 0.8, 1.0, 1.3, 1.6];
    const baseSpeed = gearMultipliers[gameState.gear - 1];
    
    // Add slight bonus from score
    const scoreBonus = Math.min(gameState.score / 2000, 0.3);
    gameState.gameSpeed = baseSpeed + scoreBonus;
    gameState.gameSpeed = Math.min(gameState.gameSpeed, 2.0); // Cap at 2x
    
    // Update engine sound
    updateEngineSound();
}

// Wait for DOM to load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    // DOM already loaded
    initGame();
}

// Draw Road
function drawRoad() {
    const roadLeft = (canvas.width - CONFIG.roadWidth) / 2;
    const roadRight = roadLeft + CONFIG.roadWidth;
    
    // Draw road background (dark gray)
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(roadLeft, 0, CONFIG.roadWidth, canvas.height);
    
    // Draw road borders
    ctx.fillStyle = '#fff';
    ctx.fillRect(roadLeft - 5, 0, 5, canvas.height);
    ctx.fillRect(roadRight, 0, 5, canvas.height);
    
    // Draw center dashed lines
    ctx.strokeStyle = '#ffff00';
    ctx.lineWidth = 3;
    ctx.setLineDash([roadLineHeight, roadLineGap]);
    ctx.lineDashOffset = -roadOffset;
    
    for (let i = 1; i < CONFIG.laneCount; i++) {
        const x = roadLeft + (i * laneWidth);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    ctx.setLineDash([]);
    roadOffset += 3 * gameState.gameSpeed;
    if (roadOffset > roadLineHeight + roadLineGap) {
        roadOffset = 0;
    }
}

// Draw Player Car
function drawPlayerCar() {
    ctx.save();
    ctx.translate(playerCar.x + playerCar.width / 2, playerCar.y + playerCar.height / 2);
    
    // Car body (main rectangle)
    ctx.fillStyle = playerCar.color || '#e74c3c';
    ctx.fillRect(-playerCar.width / 2, -playerCar.height / 2, playerCar.width, playerCar.height);
    
    // Car windows
    ctx.fillStyle = '#3498db';
    ctx.fillRect(-playerCar.width / 2 + 5, -playerCar.height / 2 + 10, playerCar.width - 10, 25);
    ctx.fillRect(-playerCar.width / 2 + 5, playerCar.height / 2 - 35, playerCar.width - 10, 25);
    
    // Car details
    ctx.fillStyle = '#fff';
    ctx.fillRect(-playerCar.width / 2 + 8, -playerCar.height / 2 + 15, 12, 15);
    ctx.fillRect(playerCar.width / 2 - 20, -playerCar.height / 2 + 15, 12, 15);
    ctx.fillRect(-playerCar.width / 2 + 8, playerCar.height / 2 - 30, 12, 15);
    ctx.fillRect(playerCar.width / 2 - 20, playerCar.height / 2 - 30, 12, 15);
    
    // Wheels
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(-playerCar.width / 2 - 5, -playerCar.height / 2 + 15, 8, 20);
    ctx.fillRect(playerCar.width / 2 - 3, -playerCar.height / 2 + 15, 8, 20);
    ctx.fillRect(-playerCar.width / 2 - 5, playerCar.height / 2 - 35, 8, 20);
    ctx.fillRect(playerCar.width / 2 - 3, playerCar.height / 2 - 35, 8, 20);
    
    ctx.restore();
}

// Draw Enemy Car
function drawEnemyCar(car) {
    ctx.save();
    ctx.translate(car.x + car.width / 2, car.y + car.height / 2);
    
    // Car body
    ctx.fillStyle = car.color;
    ctx.fillRect(-car.width / 2, -car.height / 2, car.width, car.height);
    
    // Car windows
    ctx.fillStyle = '#3498db';
    ctx.fillRect(-car.width / 2 + 5, -car.height / 2 + 10, car.width - 10, 25);
    ctx.fillRect(-car.width / 2 + 5, car.height / 2 - 35, car.width - 10, 25);
    
    // Car details
    ctx.fillStyle = '#fff';
    ctx.fillRect(-car.width / 2 + 8, -car.height / 2 + 15, 12, 15);
    ctx.fillRect(car.width / 2 - 20, -car.height / 2 + 15, 12, 15);
    ctx.fillRect(-car.width / 2 + 8, car.height / 2 - 30, 12, 15);
    ctx.fillRect(car.width / 2 - 20, car.height / 2 - 30, 12, 15);
    
    // Wheels
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(-car.width / 2 - 5, -car.height / 2 + 15, 8, 20);
    ctx.fillRect(car.width / 2 - 3, -car.height / 2 + 15, 8, 20);
    ctx.fillRect(-car.width / 2 - 5, car.height / 2 - 35, 8, 20);
    ctx.fillRect(car.width / 2 - 3, car.height / 2 - 35, 8, 20);
    
    ctx.restore();
}

// Create Enemy Car
function createEnemyCar() {
    const roadLeft = (canvas.width - CONFIG.roadWidth) / 2;
    const lane = Math.floor(Math.random() * CONFIG.laneCount);
    const x = roadLeft + (lane * laneWidth) + (laneWidth / 2) - 25;
    
    const colors = ['#3498db', '#9b59b6', '#1abc9c', '#f39c12', '#95a5a6'];
    
    return {
        x: x,
        y: -100,
        width: 50,
        height: 90,
        speed: CONFIG.enemySpeedMin + Math.random() * (CONFIG.enemySpeedMax - CONFIG.enemySpeedMin),
        color: colors[Math.floor(Math.random() * colors.length)]
    };
}

// Update Player Car Position (Smooth Movement with Keyboard Steering)
function updatePlayerCar() {
    const roadLeft = (canvas.width - CONFIG.roadWidth) / 2;
    const roadRight = roadLeft + CONFIG.roadWidth;
    
    // Handle keyboard steering
    if (keys.left || keys.right) {
        // Calculate steering speed based on gear (higher gear = faster steering response)
        const steeringResponse = 0.3 + (gameState.gear - 1) * 0.1; // Faster at higher gears
        
        if (keys.left) {
            playerCar.steeringSpeed = Math.max(-playerCar.maxSteeringSpeed, 
                playerCar.steeringSpeed - steeringResponse * 2);
        }
        if (keys.right) {
            playerCar.steeringSpeed = Math.min(playerCar.maxSteeringSpeed, 
                playerCar.steeringSpeed + steeringResponse * 2);
        }
        
        // Apply steering
        playerCar.x += playerCar.steeringSpeed;
        
        // Clamp to road boundaries
        playerCar.x = Math.max(roadLeft, Math.min(roadRight - playerCar.width, playerCar.x));
        playerCar.targetX = playerCar.x; // Sync target with current position
    } else {
        // Apply friction when no keys are pressed
        playerCar.steeringSpeed *= 0.85;
        playerCar.x += playerCar.steeringSpeed;
        
        // Clamp to road boundaries
        playerCar.x = Math.max(roadLeft, Math.min(roadRight - playerCar.width, playerCar.x));
        playerCar.targetX = playerCar.x;
    }
    
    // Smooth interpolation towards target position (for mouse control)
    const diff = playerCar.targetX - playerCar.x;
    playerCar.x += diff * 0.2; // Improved responsiveness (was 0.15)
    
    // Ensure car stays within road boundaries
    playerCar.x = Math.max(roadLeft, Math.min(roadRight - playerCar.width, playerCar.x));
}

// Update Enemy Cars
function updateEnemyCars() {
    // Move existing enemy cars
    for (let i = enemyCars.length - 1; i >= 0; i--) {
        enemyCars[i].y += enemyCars[i].speed * gameState.gameSpeed;
        
        // Remove cars that are off screen
        if (enemyCars[i].y > canvas.height) {
            enemyCars.splice(i, 1);
        }
    }
}

// Collision Detection
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Check Collisions
function checkCollisions() {
    const playerRect = {
        x: playerCar.x,
        y: playerCar.y,
        width: playerCar.width,
        height: playerCar.height
    };
    
    for (let enemyCar of enemyCars) {
        const enemyRect = {
            x: enemyCar.x,
            y: enemyCar.y,
            width: enemyCar.width,
            height: enemyCar.height
        };
        
        if (checkCollision(playerRect, enemyRect)) {
            return true;
        }
    }
    return false;
}

// Spawn Enemy Cars
let lastEnemySpawn = 0;
function spawnEnemyCars(timestamp) {
    if (timestamp - lastEnemySpawn > CONFIG.enemySpawnRate / gameState.gameSpeed) {
        enemyCars.push(createEnemyCar());
        lastEnemySpawn = timestamp;
    }
}

// Update Score
let lastScoreUpdate = 0;
let lastWhooshSound = 0;
function updateScore(timestamp) {
    if (timestamp - lastScoreUpdate > CONFIG.scoreIncreaseRate) {
        const oldScore = gameState.score;
        gameState.score += CONFIG.scorePerTick * Math.floor(gameState.gameSpeed);
        scoreValue.textContent = gameState.score;
        
        // Play score sound every 100 points
        if (Math.floor(gameState.score / 100) > Math.floor(oldScore / 100)) {
            playScoreSound();
        }
        
        // Update speed based on gear (speed is now controlled by gear)
        updateSpeedFromGear();
        
        // Update speed display
        const baseSpeed = 60;
        speedValue.textContent = Math.floor(baseSpeed * gameState.gameSpeed);
        
        // Update engine sound with new speed
        updateEngineSound();
        
        lastScoreUpdate = timestamp;
    }
    
    // Play whoosh sound when enemy cars pass (every 2 seconds)
    if (timestamp - lastWhooshSound > 2000 && enemyCars.length > 0) {
        playWhooshSound();
        lastWhooshSound = timestamp;
    }
}

// Game Loop
function gameLoop(timestamp) {
    if (!gameState.isRunning) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Update game elements
    updatePlayerCar();
    spawnEnemyCars(timestamp);
    updateEnemyCars();
    updateScore(timestamp);
    
    // Draw game elements
    drawRoad();
    drawPlayerCar();
    
    // Draw enemy cars
    for (let enemyCar of enemyCars) {
        drawEnemyCar(enemyCar);
    }
    
    // Check collisions
    if (checkCollisions()) {
        endGame();
        return;
    }
    
    requestAnimationFrame(gameLoop);
}

// Start Game
function startGame() {
    // Reset game state
    gameState.score = 0;
    gameState.gear = 1;
    gameState.gameSpeed = 0.6; // Start at gear 1 speed
    gameState.isRunning = true;
    enemyCars = [];
    roadOffset = 0;
    lastEnemySpawn = 0;
    lastScoreUpdate = 0;
    lastWhooshSound = 0;
    
    // Reset player car position and steering
    roadCenter = canvas.width / 2;
    playerCar.y = canvas.height - 100;
    playerCar.x = roadCenter - playerCar.width / 2;
    playerCar.targetX = roadCenter - playerCar.width / 2;
    playerCar.steeringSpeed = 0;
    
    // Reset keyboard state
    keys.left = false;
    keys.right = false;
    
    // Show game screen
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    
    // Reset canvas size
    resizeCanvas();
    
    // Update score display
    scoreValue.textContent = 0;
    speedValue.textContent = 36; // 60 * 0.6 (gear 1)
    updateGearDisplay();
    
    // Play engine sound
    playEngineSound();
    
    // Start game loop
    requestAnimationFrame(gameLoop);
}

// End Game
function endGame() {
    gameState.isRunning = false;
    
    // Stop engine sound
    stopEngineSound();
    
    // Play crash sound
    playCrashSound();
    
    // Update high score
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('highScore', gameState.highScore);
        highScore.textContent = gameState.highScore;
    }
    
    // Show game over screen
    finalScore.textContent = gameState.score;
    gameScreen.classList.add('hidden');
    gameOverScreen.classList.remove('hidden');
}

// Sound Effects using Web Audio API
let audioContext;
let engineOscillator = null;
let engineGainNode = null;
let soundsEnabled = true;

// Initialize Audio Context
function initAudioContext() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
        console.warn('Web Audio API not supported, sounds disabled');
        soundsEnabled = false;
    }
}

// Play Engine Sound (continuous low rumble)
function playEngineSound() {
    if (!soundsEnabled || !audioContext) return;
    
    try {
        // Create oscillator for engine sound
        engineOscillator = audioContext.createOscillator();
        engineGainNode = audioContext.createGain();
        
        // Configure engine sound (low frequency rumble)
        engineOscillator.type = 'sawtooth';
        engineOscillator.frequency.setValueAtTime(80, audioContext.currentTime);
        engineGainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
        
        // Create filter for realistic engine sound
        const filter = audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        
        // Connect nodes
        engineOscillator.connect(filter);
        filter.connect(engineGainNode);
        engineGainNode.connect(audioContext.destination);
        
        // Start sound
        engineOscillator.start();
    } catch (e) {
        console.warn('Could not play engine sound:', e);
    }
}

// Stop Engine Sound
function stopEngineSound() {
    if (engineOscillator) {
        try {
            engineOscillator.stop();
            engineOscillator.disconnect();
            engineOscillator = null;
            engineGainNode = null;
        } catch (e) {
            console.warn('Error stopping engine sound:', e);
        }
    }
}

// Update engine sound based on game speed
function updateEngineSound() {
    if (!soundsEnabled || !engineOscillator || !audioContext) return;
    
    try {
        // Increase frequency slightly with speed for more intense sound
        const speedFactor = gameState.gameSpeed || 1;
        const baseFreq = 80;
        const targetFreq = baseFreq + (speedFactor - 1) * 20;
        engineOscillator.frequency.setValueAtTime(targetFreq, audioContext.currentTime);
        
        // Slightly increase volume with speed
        const targetVolume = 0.15 + (speedFactor - 1) * 0.05;
        engineGainNode.gain.setValueAtTime(Math.min(targetVolume, 0.25), audioContext.currentTime);
    } catch (e) {
        // Ignore errors
    }
}

// Play Crash Sound
function playCrashSound() {
    if (!soundsEnabled || !audioContext) return;
    
    try {
        const duration = 0.3;
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        // Create harsh crash sound
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(150, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + duration);
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        console.warn('Could not play crash sound:', e);
    }
}

// Play Score Sound (pleasant beep)
function playScoreSound() {
    if (!soundsEnabled || !audioContext) return;
    
    try {
        const duration = 0.1;
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        // Create pleasant beep
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        // Ignore errors
    }
}

// Play Whoosh Sound (when passing enemy cars)
function playWhooshSound() {
    if (!soundsEnabled || !audioContext) return;
    
    try {
        const duration = 0.2;
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + duration);
        
        gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        // Ignore errors
    }
}

// Play Gear Shift Sound
function playGearShiftSound(direction) {
    if (!soundsEnabled || !audioContext) return;
    
    try {
        const duration = 0.15;
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        if (direction === 'up') {
            // Upward pitch for gear up
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(500, audioContext.currentTime + duration);
        } else {
            // Downward pitch for gear down
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + duration);
        }
        
        gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        // Ignore errors
    }
}

// Initialize sounds
function initSounds() {
    initAudioContext();
}

// Prevent scrolling on mobile
document.addEventListener('touchmove', (e) => {
    if (gameState.isRunning) {
        e.preventDefault();
    }
}, { passive: false });
