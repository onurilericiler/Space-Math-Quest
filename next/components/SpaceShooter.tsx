/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef, useState } from 'react';
import StarBackground from './StarBackground';

interface GameState {
    score: number;
    lives: number;
    isPlaying: boolean;
    gameOver: boolean;
}

interface Entity {
    x: number;
    y: number;
    width: number;
    height: number;
    speed?: number;
}

interface Projectile extends Entity {
    active: boolean;
}

interface Asteroid extends Entity {
    active: boolean;
}

export const SpaceShooter: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<GameState>({
        score: 0,
        lives: 3,
        isPlaying: true,
        gameOver: false
    });
    const [restartTrigger, setRestartTrigger] = useState(0);

    // Game constants
    const CANVAS_WIDTH = 800;
    const CANVAS_HEIGHT = 600;
    const PLAYER_SIZE = 40;
    const PROJECTILE_WIDTH = 6;
    const PROJECTILE_HEIGHT = 20;
    const PROJECTILE_SPEED = 8;
    const ASTEROID_SIZE = 40;
    const ASTEROID_SPEED_BASE = 2;
    const FIRE_RATE = 250; // ms between shots

    // Limits matching mobile optimization
    const MAX_PROJECTILES = 5;
    const MAX_ASTEROIDS = 8;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Load SVG images
        const spaceshipImg = new Image();
        const asteroidImg = new Image();
        const projectileImg = new Image();

        let imagesLoaded = 0;
        const totalImages = 3;

        const onImageLoad = () => {
            imagesLoaded++;
            if (imagesLoaded === totalImages) {
                startGame();
            }
        };

        spaceshipImg.onload = onImageLoad;
        asteroidImg.onload = onImageLoad;
        projectileImg.onload = onImageLoad;

        spaceshipImg.src = '/assets/spaceship.svg';
        asteroidImg.src = '/assets/asteroid.svg';
        projectileImg.src = '/assets/projectile.svg';

        const startGame = () => {
            // Game state
            let player = { x: CANVAS_WIDTH / 2 - PLAYER_SIZE / 2, y: CANVAS_HEIGHT - 80, width: PLAYER_SIZE, height: PLAYER_SIZE };
            let projectiles: Projectile[] = [];
            let asteroids: Asteroid[] = [];
            let score = 0;
            let lives = 3;
            let isPlaying = true;
            let lastFireTime = 0;
            let asteroidSpawnTimer = 0;
            let difficulty = 1;

            // State tracking for optimization
            let lastRenderScore = 0;
            let lastRenderLives = 3;

            // Input handling
            const keys: { [key: string]: boolean } = {};
            let mouseX = player.x;

            const handleKeyDown = (e: KeyboardEvent) => {
                keys[e.key] = true;
            };

            const handleKeyUp = (e: KeyboardEvent) => {
                keys[e.key] = false;
            };

            const handleMouseMove = (e: MouseEvent) => {
                const rect = canvas.getBoundingClientRect();
                mouseX = e.clientX - rect.left;
            };

            window.addEventListener('keydown', handleKeyDown);
            window.addEventListener('keyup', handleKeyUp);
            canvas.addEventListener('mousemove', handleMouseMove);

            // Collision detection (AABB)
            const checkCollision = (a: Entity, b: Entity): boolean => {
                return (
                    a.x < b.x + b.width &&
                    a.x + a.width > b.x &&
                    a.y < b.y + b.height &&
                    a.y + a.height > b.y
                );
            };

            // Spawn asteroid
            const spawnAsteroid = () => {
                if (asteroids.length >= MAX_ASTEROIDS) return;

                const size = ASTEROID_SIZE + Math.random() * 20;
                asteroids.push({
                    x: Math.random() * (CANVAS_WIDTH - size),
                    y: -size,
                    width: size,
                    height: size,
                    speed: ASTEROID_SPEED_BASE + difficulty * 0.5,
                    active: true
                });
            };

            // Fire projectile
            const fireProjectile = () => {
                if (projectiles.length >= MAX_PROJECTILES) return;

                projectiles.push({
                    x: player.x + player.width / 2 - PROJECTILE_WIDTH / 2,
                    y: player.y,
                    width: PROJECTILE_WIDTH,
                    height: PROJECTILE_HEIGHT,
                    active: true
                });
            };

            // Game Loop
            let animationFrameId: number;
            let lastTime = performance.now();

            const render = (currentTime: number) => {
                if (!isPlaying) return;

                const deltaTime = currentTime - lastTime;
                lastTime = currentTime;

                // Clear canvas (StarBackground handles the background)
                // We clear with transparent black to ensure previous frame is gone 
                // but let the CSS background show through? 
                // No, Canvas sits ON TOP of StarBackground. 
                // So Canvas should be TRANSPARENT where there are no objects?
                // The original code had `ctx.fillStyle = '#0f172a'; ctx.fillRect...`.
                // If we want to see the StarBackground DIV behind the canvas, the canvas needs to be cleared to transparent.
                ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

                // If we want a dark overlay on top of stars but below game:
                // StarBackground component has opacity 0.8 on container.
                // It is fixed inset-0.

                // Update player position
                if (keys['ArrowLeft'] || keys['a']) {
                    player.x = Math.max(0, player.x - 6);
                }
                if (keys['ArrowRight'] || keys['d']) {
                    player.x = Math.min(CANVAS_WIDTH - player.width, player.x + 6);
                }
                // Mouse control
                // player.x = mouseX - player.width / 2; // Mouse overrides keys? Let's keep existing logic but maybe prioritize keys if pressed? 
                // Actually existing code overwrote player.x with mouseX immediately.
                // Keep it consistent.
                if (mouseX !== player.x + player.width / 2) {
                    // Simple check if mouse moved? 
                    // The original code unconditionally set player.x = mouseX...
                    // Let's stick to original logic but respect boundaries
                    player.x = mouseX - player.width / 2;
                }
                player.x = Math.max(0, Math.min(CANVAS_WIDTH - player.width, player.x));

                // Auto-fire projectiles
                if (currentTime - lastFireTime > FIRE_RATE) {
                    fireProjectile();
                    lastFireTime = currentTime;
                }

                // Update projectiles
                projectiles.forEach(proj => {
                    if (proj.active) {
                        proj.y -= PROJECTILE_SPEED;
                        if (proj.y < -proj.height) proj.active = false;
                    }
                });

                // Spawn asteroids
                asteroidSpawnTimer += deltaTime;
                if (asteroidSpawnTimer > 1000 - difficulty * 50) {
                    spawnAsteroid();
                    asteroidSpawnTimer = 0;
                }

                // Update asteroids
                asteroids.forEach(ast => {
                    if (ast.active) {
                        ast.y += ast.speed!;
                        if (ast.y > CANVAS_HEIGHT) {
                            ast.active = false;
                            lives--;
                            if (lives <= 0) {
                                isPlaying = false;
                                setGameState({ score, lives: 0, isPlaying: false, gameOver: true });
                            }
                        }
                    }
                });

                // Check collisions
                projectiles.forEach(proj => {
                    if (!proj.active) return;
                    asteroids.forEach(ast => {
                        if (!ast.active) return;
                        if (checkCollision(proj, ast)) {
                            proj.active = false;
                            ast.active = false;
                            score += 10;
                            difficulty = Math.min(10, 1 + Math.floor(score / 100));
                        }
                    });
                });

                // Check player-asteroid collision
                asteroids.forEach(ast => {
                    if (!ast.active) return;
                    if (checkCollision(player, ast)) {
                        ast.active = false;
                        lives--;
                        if (lives <= 0) {
                            isPlaying = false;
                            setGameState({ score, lives: 0, isPlaying: false, gameOver: true });
                        }
                    }
                });

                // Clean up inactive entities
                projectiles = projectiles.filter(p => p.active);
                asteroids = asteroids.filter(a => a.active);

                // Draw player
                ctx.drawImage(spaceshipImg, player.x, player.y, player.width, player.height);

                // Draw projectiles
                projectiles.forEach(proj => {
                    if (proj.active) {
                        ctx.drawImage(projectileImg, proj.x, proj.y, proj.width, proj.height);
                    }
                });

                // Draw asteroids
                asteroids.forEach(ast => {
                    if (ast.active) {
                        ctx.drawImage(asteroidImg, ast.x, ast.y, ast.width, ast.height);
                    }
                });

                // Optimization: Update UI state only if changed
                if (isPlaying && (score !== lastRenderScore || lives !== lastRenderLives)) {
                    setGameState({ score, lives, isPlaying, gameOver: false });
                    lastRenderScore = score;
                    lastRenderLives = lives;
                }

                animationFrameId = requestAnimationFrame(render);
            };

            animationFrameId = requestAnimationFrame(render);

            return () => {
                cancelAnimationFrame(animationFrameId);
                window.removeEventListener('keydown', handleKeyDown);
                window.removeEventListener('keyup', handleKeyUp);
                canvas.removeEventListener('mousemove', handleMouseMove);
            };
        };
    }, [restartTrigger]);

    const restartGame = () => {
        setGameState({ score: 0, lives: 3, isPlaying: true, gameOver: false });
        setRestartTrigger(prev => prev + 1);
    };

    return (
        <div className="fixed inset-0 bg-[#0f172a] z-50 flex flex-col items-center justify-center">
            {/* Star Background component */}
            <StarBackground />

            {/* HUD */}
            <div className="absolute top-4 left-4 text-white z-10">
                <div className="text-2xl font-bold mb-2">Score: {gameState.score}</div>
                <div className="text-xl">Lives: {'❤️'.repeat(gameState.lives)}</div>
            </div>

            {/* Canvas */}
            <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                // Removed border/background from canvas class as it is handled by container/StarBackground
                className="relative z-10 rounded-lg shadow-2xl w-full max-w-4xl max-h-[80vh] aspect-[4/3]"
            // Removed bg-black/border to let stars show through (cleared in render)
            />

            {/* Exit Button */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 bg-red-500 hover:bg-red-600 px-6 py-3 rounded-lg text-white font-bold transition-colors z-10"
            >
                Exit Game
            </button>

            {/* Game Over Overlay */}
            {gameState.gameOver && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20">
                    <h2 className="text-6xl font-bold text-red-500 mb-4">💥 Game Over! 💥</h2>
                    <p className="text-4xl text-white mb-8">Final Score: {gameState.score}</p>
                    <div className="flex gap-4">
                        <button
                            onClick={restartGame}
                            className="px-8 py-4 bg-green-500 hover:bg-green-600 rounded-lg text-white text-xl font-bold transition-colors"
                        >
                            🎮 Play Again
                        </button>
                        <button
                            onClick={onClose}
                            className="px-8 py-4 bg-cyan-500 hover:bg-cyan-600 rounded-lg text-white text-xl font-bold transition-colors"
                        >
                            Return to Base
                        </button>
                    </div>
                </div>
            )}

            {/* Instructions */}
            <div className="absolute bottom-4 text-white text-sm text-center z-10">
                <p>Use Arrow Keys or Mouse to move • Auto-fire enabled</p>
            </div>
        </div>
    );
};
