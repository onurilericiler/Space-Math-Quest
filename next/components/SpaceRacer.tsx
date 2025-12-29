/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef, useState } from 'react';
import StarBackground from './StarBackground';

interface GameState {
    score: number;
    speed: number;
    fuel: number;
    gameOver: boolean;
}

interface Obstacle {
    id: number;
    x: number; // 0 to canvas width
    y: number; // negative to canvas height
    width: number;
    height: number;
    speed: number;
}

interface FuelCell {
    id: number;
    x: number;
    y: number;
    size: number;
    speed: number;
}

export const SpaceRacer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<GameState>({
        score: 0,
        speed: 3,
        fuel: 100,
        gameOver: false
    });
    const [highScore, setHighScore] = useState(0);

    // Game refs
    const stateRef = useRef(gameState);
    const playerXRef = useRef(400); // Center of 800px canvas
    const obstaclesRef = useRef<Obstacle[]>([]);
    const fuelCellsRef = useRef<FuelCell[]>([]);
    const scoreRef = useRef(0);
    const speedRef = useRef(3);
    const fuelRef = useRef(100);
    const gameOverRef = useRef(false);
    const keysRef = useRef({ left: false, right: false });

    // Assets
    const shipImg = useRef<HTMLImageElement>(new Image());
    const asteroidImg = useRef<HTMLImageElement>(new Image());
    const fuelImg = useRef<HTMLImageElement>(new Image());

    useEffect(() => {
        stateRef.current = gameState;
    }, [gameState]);

    useEffect(() => {
        // Load Assets
        shipImg.current.src = '/assets/spaceship.svg';
        asteroidImg.current.src = '/assets/asteroid.svg';
        fuelImg.current.src = '/assets/fuel.svg';

        // Retrieve high score
        const saved = localStorage.getItem('spaceracer_highscore');
        if (saved) setHighScore(parseInt(saved));

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let lastTime = performance.now();
        let spawnTimer = 0;
        let fuelSpawnTimer = 0;

        const PLAYER_WIDTH = 60;
        const PLAYER_HEIGHT = 60;
        const CANVAS_WIDTH = canvas.width;
        const CANVAS_HEIGHT = canvas.height;

        const render = (time: number) => {
            if (gameOverRef.current) {
                animationFrameId = requestAnimationFrame(render);
                return;
            }

            const dt = Math.min(time - lastTime, 100); // Cap delta time
            lastTime = time;

            // Clear Canvas
            ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

            // Draw road/track effect
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.5;

            // Left border
            ctx.beginPath();
            ctx.moveTo(100, 0);
            ctx.lineTo(100, CANVAS_HEIGHT);
            ctx.stroke();

            // Right border
            ctx.beginPath();
            ctx.moveTo(CANVAS_WIDTH - 100, 0);
            ctx.lineTo(CANVAS_WIDTH - 100, CANVAS_HEIGHT);
            ctx.stroke();

            // Center line (dashed)
            ctx.setLineDash([20, 20]);
            ctx.beginPath();
            ctx.moveTo(CANVAS_WIDTH / 2, 0);
            ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1.0;

            // Update Player Position
            const PLAYER_SPEED = 0.5 * dt;
            if (keysRef.current.left) {
                playerXRef.current = Math.max(120, playerXRef.current - PLAYER_SPEED);
            }
            if (keysRef.current.right) {
                playerXRef.current = Math.min(CANVAS_WIDTH - 120, playerXRef.current + PLAYER_SPEED);
            }

            // Update Speed and Fuel
            speedRef.current += 0.0001 * dt;
            scoreRef.current += 0.1 * dt;
            fuelRef.current -= 0.008 * dt; // Fuel depletes over time (slower rate)

            // Check fuel game over
            if (fuelRef.current <= 0) {
                gameOverRef.current = true;
                setGameState(prev => ({ ...prev, gameOver: true }));
                updateHighScore();
            }

            // Spawn Obstacles
            spawnTimer += dt;
            const spawnRate = 1500 - (speedRef.current * 50);
            if (spawnTimer > Math.max(800, spawnRate)) {
                spawnTimer = 0;
                const obstacleWidth = 40 + Math.random() * 40;
                const minX = 120;
                const maxX = CANVAS_WIDTH - 120 - obstacleWidth;
                obstaclesRef.current.push({
                    id: Date.now() + Math.random(),
                    x: minX + Math.random() * (maxX - minX),
                    y: -60,
                    width: obstacleWidth,
                    height: 40 + Math.random() * 40,
                    speed: speedRef.current
                });
            }

            // Spawn Fuel Cells
            fuelSpawnTimer += dt;
            if (fuelSpawnTimer > 2500) { // Spawn every 2.5 seconds
                fuelSpawnTimer = 0;
                const minX = 140;
                const maxX = CANVAS_WIDTH - 140;
                fuelCellsRef.current.push({
                    id: Date.now() + Math.random(),
                    x: minX + Math.random() * (maxX - minX),
                    y: -40,
                    size: 35,
                    speed: speedRef.current * 0.8 // Slightly slower than obstacles
                });
            }

            // Update & Draw Obstacles
            obstaclesRef.current.forEach(obs => {
                obs.y += obs.speed * (dt / 16);

                // Draw
                ctx.drawImage(asteroidImg.current, obs.x, obs.y, obs.width, obs.height);

                // Collision Detection
                const playerY = CANVAS_HEIGHT - 100;
                if (
                    obs.y + obs.height > playerY &&
                    obs.y < playerY + PLAYER_HEIGHT &&
                    obs.x + obs.width > playerXRef.current - PLAYER_WIDTH / 2 &&
                    obs.x < playerXRef.current + PLAYER_WIDTH / 2
                ) {
                    // CRASH
                    gameOverRef.current = true;
                    setGameState(prev => ({ ...prev, gameOver: true }));
                    updateHighScore();
                }
            });

            // Cleanup
            obstaclesRef.current = obstaclesRef.current.filter(o => o.y < CANVAS_HEIGHT + 100);

            // Update & Draw Fuel Cells
            fuelCellsRef.current.forEach(fuel => {
                fuel.y += fuel.speed * (dt / 16);

                // Draw
                ctx.drawImage(fuelImg.current, fuel.x - fuel.size / 2, fuel.y, fuel.size, fuel.size);

                // Collection Detection
                const playerY = CANVAS_HEIGHT - 100;
                const collectRadius = 40; // Collection radius
                const dx = fuel.x - playerXRef.current;
                const dy = fuel.y + fuel.size / 2 - (playerY + PLAYER_HEIGHT / 2);
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < collectRadius) {
                    // Collect fuel
                    fuelRef.current = Math.min(100, fuelRef.current + 25);
                    fuel.y = CANVAS_HEIGHT + 100; // Mark for removal
                }
            });

            // Cleanup fuel cells
            fuelCellsRef.current = fuelCellsRef.current.filter(f => f.y < CANVAS_HEIGHT + 100);

            // Draw Player
            const playerY = CANVAS_HEIGHT - 100;
            ctx.drawImage(
                shipImg.current,
                playerXRef.current - PLAYER_WIDTH / 2,
                playerY,
                PLAYER_WIDTH,
                PLAYER_HEIGHT
            );

            // Update UI (throttled)
            if (Math.floor(time / 100) % 2 === 0) {
                setGameState(prev => ({
                    ...prev,
                    score: Math.floor(scoreRef.current),
                    speed: speedRef.current,
                    fuel: Math.max(0, fuelRef.current)
                }));
            }

            animationFrameId = requestAnimationFrame(render);
        };

        const updateHighScore = () => {
            const current = Math.floor(scoreRef.current);
            const saved = parseInt(localStorage.getItem('spaceracer_highscore') || '0');
            if (current > saved) {
                localStorage.setItem('spaceracer_highscore', current.toString());
                setHighScore(current);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') keysRef.current.left = true;
            if (e.key === 'ArrowRight') keysRef.current.right = true;
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') keysRef.current.left = false;
            if (e.key === 'ArrowRight') keysRef.current.right = false;
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        animationFrameId = requestAnimationFrame(render);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    const restartGame = () => {
        scoreRef.current = 0;
        speedRef.current = 3;
        fuelRef.current = 100;
        obstaclesRef.current = [];
        fuelCellsRef.current = [];
        playerXRef.current = 400;
        gameOverRef.current = false;

        setGameState({
            score: 0,
            speed: 3,
            fuel: 100,
            gameOver: false
        });
    };

    return (
        <div className="fixed inset-0 bg-[#0f172a] z-50 flex flex-col items-center justify-center">
            {/* Background */}
            <StarBackground />

            {/* HUD */}
            <div className="absolute top-4 left-4 z-20 text-white font-mono">
                <div className="text-2xl font-bold text-yellow-500">DISTANCE: {gameState.score}</div>
                <div className="text-sm text-yellow-500/50">BEST: {highScore}</div>
                <div className="text-sm text-blue-400 mt-2">SPEED: {gameState.speed.toFixed(1)}x</div>
            </div>

            {/* Fuel Gauge */}
            <div className="absolute top-4 right-16 z-20 w-48 h-6 bg-slate-800 rounded-full border border-slate-600 overflow-hidden">
                <div
                    className={`h-full transition-all duration-300 ${gameState.fuel < 20 ? 'bg-red-500 animate-pulse' :
                        gameState.fuel < 50 ? 'bg-yellow-500' :
                            'bg-green-500'
                        }`}
                    style={{ width: `${Math.max(0, gameState.fuel)}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow-md">
                    FUEL {Math.floor(gameState.fuel)}%
                </div>
            </div>

            <button
                onClick={onClose}
                className="absolute top-4 right-4 bg-red-500 hover:bg-red-600 w-10 h-10 rounded text-white font-bold transition-colors z-20 flex items-center justify-center text-xl"
            >
                ✕
            </button>

            <canvas
                ref={canvasRef}
                width={800}
                height={600}
                className="relative z-10 w-full max-w-4xl max-h-[80vh] aspect-[4/3] rounded-xl shadow-2xl border-2 border-slate-700 bg-black/20 backdrop-blur-sm"
            />

            {/* Instructions */}
            {!gameState.gameOver && gameState.score === 0 && (
                <div className="absolute bottom-20 z-20 text-white text-center">
                    <p className="text-lg font-bold mb-2">Use ← → Arrow Keys to Move</p>
                    <p className="text-sm text-slate-400">Dodge asteroids and collect fuel cells!</p>
                    <p className="text-xs text-green-400 mt-1">⚡ Green orbs restore 25% fuel</p>
                </div>
            )}

            {gameState.gameOver && (
                <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center">
                    <h2 className="text-5xl font-bold text-red-500 mb-2">
                        {fuelRef.current <= 0 ? 'OUT OF FUEL!' : 'CRASHED!'}
                    </h2>
                    <p className="text-2xl text-white mb-2">Distance: {gameState.score}</p>
                    {gameState.score === highScore && highScore > 0 && (
                        <p className="text-xl text-yellow-400 mb-8">🏆 NEW RECORD!</p>
                    )}
                    <div className="flex gap-4">
                        <button
                            onClick={restartGame}
                            className="px-8 py-4 bg-green-600 rounded-xl text-white font-bold text-xl hover:scale-105 transition-transform"
                        >
                            Race Again
                        </button>
                        <button
                            onClick={onClose}
                            className="px-8 py-4 bg-slate-600 rounded-xl text-white font-bold text-xl hover:scale-105 transition-transform"
                        >
                            Exit
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
