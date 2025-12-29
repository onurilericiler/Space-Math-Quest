/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef, useState } from 'react';
import StarBackground from './StarBackground';

interface GameState {
    height: number;
    oxygen: number;
    gameOver: boolean;
}

interface Platform {
    id: number;
    x: number;
    y: number;
    width: number;
    hasOxygen?: boolean;
    oxygenCollected?: boolean;
}

export const GravityJumper: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<GameState>({
        height: 0,
        oxygen: 100,
        gameOver: false
    });
    const [highScore, setHighScore] = useState(0);

    // Game refs
    const playerRef = useRef({ x: 400, y: 500, vx: 0, vy: 0, width: 40, height: 50 });
    const platformsRef = useRef<Platform[]>([]);
    const cameraYRef = useRef(0);
    const heightRef = useRef(0);
    const oxygenRef = useRef(100);
    const gameOverRef = useRef(false);
    const keysRef = useRef({ left: false, right: false, space: false, spacePressed: false });

    // Assets
    const astronautImg = useRef<HTMLImageElement>(new Image());
    const platformImg = useRef<HTMLImageElement>(new Image());
    const oxygenImg = useRef<HTMLImageElement>(new Image());

    // Constants
    const GRAVITY = 0.5;
    const JUMP_VELOCITY = -12;
    const HORIZONTAL_SPEED = 6; // Reduced from 8 to prevent over-jumping
    const CANVAS_WIDTH = 800;
    const CANVAS_HEIGHT = 600;

    useEffect(() => {
        // Load Assets
        astronautImg.current.src = '/assets/astronaut.svg';
        platformImg.current.src = '/assets/platform.svg';
        oxygenImg.current.src = '/assets/oxygen_tank.svg';

        // Retrieve high score
        const saved = localStorage.getItem('gravityjumper_highscore');
        if (saved) setHighScore(parseInt(saved));

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Initialize platforms - first platform at ground level
        platformsRef.current = [];

        // First platform - ground level where player starts
        const firstPlatform = {
            id: 0,
            x: CANVAS_WIDTH / 2 - 60, // Center platform
            y: 550,
            width: 120,
            hasOxygen: false
        };
        platformsRef.current.push(firstPlatform);

        // Initialize player on first platform
        playerRef.current = {
            x: firstPlatform.x + firstPlatform.width / 2 - 20, // Center on platform
            y: firstPlatform.y - 50, // On top of platform
            vx: 0,
            vy: 0,
            width: 40,
            height: 50
        };

        // Generate additional platforms above
        const maxVerticalGap = 90;
        const maxHorizontalGap = 280;

        for (let i = 1; i < 15; i++) {
            const width = 120 - (i * 3); // Platforms get smaller
            const spacing = 50 + Math.random() * maxVerticalGap;

            const prevPlatform = platformsRef.current[i - 1];

            // Zig-Zag logic
            const isLeft = prevPlatform.x + prevPlatform.width / 2 < CANVAS_WIDTH / 2;
            const minOffset = 80;
            const direction = isLeft ? 1 : -1;
            const offset = direction * (minOffset + Math.random() * (maxHorizontalGap - minOffset));

            let x = prevPlatform.x + prevPlatform.width / 2 + offset;

            // Smart clamping
            if (x < 0) x = Math.abs(x) + 20;
            if (x + width > CANVAS_WIDTH) x = CANVAS_WIDTH - width - (x - (CANVAS_WIDTH - width)) - 20;
            x = Math.max(0, Math.min(CANVAS_WIDTH - width, x));

            platformsRef.current.push({
                id: i,
                x,
                y: prevPlatform.y - spacing,
                width: Math.max(60, width),
                hasOxygen: Math.random() < 0.15 // Reduced from 0.3
            });
        }

        let animationFrameId: number;
        let lastTime = performance.now();

        const generatePlatform = (lowestY: number) => {
            const maxVerticalGap = 90;
            const maxHorizontalGap = 280;

            const spacing = 50 + Math.random() * maxVerticalGap;
            const width = 60 + Math.random() * 60;
            const newY = lowestY - spacing;

            // Find reachable platforms
            const reachablePlatforms = platformsRef.current.filter(p =>
                Math.abs(p.y - newY) < maxVerticalGap * 1.5
            );

            let x: number;

            if (reachablePlatforms.length > 0) {
                const targetPlatform = reachablePlatforms[Math.floor(Math.random() * reachablePlatforms.length)];

                // Force horizontal variation (Zig-Zag logic)
                const isLeft = targetPlatform.x + targetPlatform.width / 2 < CANVAS_WIDTH / 2;

                // Determine min offset to avoid stacking directly above
                const minOffset = 80; // Minimum horizontal jump

                // Prefer jumping towards center/opposite side
                let direction = isLeft ? 1 : -1;

                // Random variation to make it less predictable
                const offset = direction * (minOffset + Math.random() * (maxHorizontalGap - minOffset));

                x = targetPlatform.x + targetPlatform.width / 2 + offset;

                // Smart clamping: prevent getting stuck at edges
                if (x < 0) x = Math.abs(x) + 20;
                if (x + width > CANVAS_WIDTH) x = CANVAS_WIDTH - width - (x - (CANVAS_WIDTH - width)) - 20;

                // Final safety clamp
                x = Math.max(0, Math.min(CANVAS_WIDTH - width, x));
            } else {
                // Fallback: spawn with large offset
                const lowest = platformsRef.current.reduce((l, p) => p.y < l.y ? p : l);
                const direction = lowest.x < CANVAS_WIDTH / 2 ? 1 : -1;
                x = lowest.x + direction * 150;
                x = Math.max(0, Math.min(CANVAS_WIDTH - width, x));
            }

            platformsRef.current.push({
                id: Date.now() + Math.random(),
                x,
                y: newY,
                width,
                hasOxygen: Math.random() < 0.15 // Reduced from 0.3
            });
        };

        const render = (time: number) => {
            if (gameOverRef.current) {
                animationFrameId = requestAnimationFrame(render);
                return;
            }

            const dt = Math.min(time - lastTime, 100);
            lastTime = time;

            // Clear Canvas
            ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

            const player = playerRef.current;

            // Handle Input with Inertia/Momentum
            // This allows the "bounce" velocity to have an effect before being overridden
            const ACCELERATION = 0.5; // Reduced from 0.8
            const FRICTION = 0.85; // Increased friction (lower value) from 0.9

            if (keysRef.current.left) {
                player.vx -= ACCELERATION;
            } else if (keysRef.current.right) {
                player.vx += ACCELERATION;
            } else {
                player.vx *= FRICTION; // Slow down when no key pressed
            }

            // Limit max horizontal speed
            player.vx = Math.max(-HORIZONTAL_SPEED, Math.min(HORIZONTAL_SPEED, player.vx));

            // Jump
            if (keysRef.current.space && !keysRef.current.spacePressed && player.vy === 0) {
                player.vy = JUMP_VELOCITY;
                keysRef.current.spacePressed = true;
            }
            if (!keysRef.current.space) {
                keysRef.current.spacePressed = false;
            }

            // Apply Physics
            player.vy += GRAVITY;
            player.vy = Math.min(player.vy, 15); // Terminal velocity

            player.x += player.vx;
            player.y += player.vy;

            // Wall Bounce
            if (player.x < 0) {
                player.x = 0;
                player.vx = Math.abs(player.vx) * 0.8; // Bounce with damping
                // If using direct input-velocity, this might be overridden next frame by Input
                // But since Input sets vx directly, we need to handle "bounce" differently
                // For a simple game where input sets velocity directly, "bouncing" is tricky 
                // because holding the key overrides it immediately.

                // However, for visual bounce we clamp position:
            } else if (player.x + player.width > CANVAS_WIDTH) {
                player.x = CANVAS_WIDTH - player.width;
                player.vx = -Math.abs(player.vx) * 0.8;
            }

            // Platform Collision
            platformsRef.current.forEach(platform => {
                if (
                    player.vy > 0 && // Falling
                    player.y + player.height > platform.y &&
                    player.y + player.height < platform.y + 20 &&
                    player.x + player.width > platform.x &&
                    player.x < platform.x + platform.width
                ) {
                    player.y = platform.y - player.height;
                    player.vy = 0;

                    // Collect oxygen
                    if (platform.hasOxygen && !platform.oxygenCollected) {
                        oxygenRef.current = Math.min(100, oxygenRef.current + 30);
                        platform.oxygenCollected = true;
                    }
                }
            });

            // Update Camera (follow player when going up)
            if (player.y < CANVAS_HEIGHT / 2) {
                const targetCameraY = player.y - CANVAS_HEIGHT / 2;
                cameraYRef.current = targetCameraY;
            }

            // Update Height
            const currentHeight = Math.max(0, Math.floor(-player.y / 10));
            if (currentHeight > heightRef.current) {
                heightRef.current = currentHeight;
            }

            // Oxygen Depletion (Reverted to standard rate)
            oxygenRef.current -= 0.015;

            // Game Over Conditions
            // 1. Out of oxygen
            // 2. Player falls below the bottom of the screen (relative to camera)
            if (oxygenRef.current <= 0 || player.y > cameraYRef.current + CANVAS_HEIGHT) {
                gameOverRef.current = true;
                setGameState(prev => ({ ...prev, gameOver: true }));
                updateHighScore();
            }

            // Generate new platforms
            const lowestPlatform = platformsRef.current.reduce((lowest, p) =>
                p.y < lowest.y ? p : lowest
            );
            if (lowestPlatform.y > cameraYRef.current - CANVAS_HEIGHT) {
                generatePlatform(lowestPlatform.y);
            }

            // Remove platforms below camera
            platformsRef.current = platformsRef.current.filter(
                p => p.y < cameraYRef.current + CANVAS_HEIGHT + 100
            );

            // Draw Platforms
            platformsRef.current.forEach(platform => {
                const screenY = platform.y - cameraYRef.current;

                // Draw platform
                ctx.drawImage(
                    platformImg.current,
                    platform.x,
                    screenY,
                    platform.width,
                    20
                );

                // Draw oxygen tank
                if (platform.hasOxygen && !platform.oxygenCollected) {
                    ctx.drawImage(
                        oxygenImg.current,
                        platform.x + platform.width / 2 - 15,
                        screenY - 40,
                        30,
                        40
                    );
                }
            });

            // Draw Player
            const playerScreenY = player.y - cameraYRef.current;
            ctx.drawImage(
                astronautImg.current,
                player.x,
                playerScreenY,
                player.width,
                player.height
            );

            // Update UI (throttled)
            if (Math.floor(time / 100) % 2 === 0) {
                setGameState({
                    height: heightRef.current,
                    oxygen: Math.max(0, oxygenRef.current),
                    gameOver: gameOverRef.current
                });
            }

            animationFrameId = requestAnimationFrame(render);
        };

        const updateHighScore = () => {
            const current = heightRef.current;
            const saved = parseInt(localStorage.getItem('gravityjumper_highscore') || '0');
            if (current > saved) {
                localStorage.setItem('gravityjumper_highscore', current.toString());
                setHighScore(current);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') keysRef.current.left = true;
            if (e.key === 'ArrowRight') keysRef.current.right = true;
            if (e.key === ' ' || e.key === 'Spacebar') {
                e.preventDefault();
                keysRef.current.space = true;
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') keysRef.current.left = false;
            if (e.key === 'ArrowRight') keysRef.current.right = false;
            if (e.key === ' ' || e.key === 'Spacebar') keysRef.current.space = false;
        };

        const handleClick = () => {
            if (!gameOverRef.current && playerRef.current.vy === 0) {
                playerRef.current.vy = JUMP_VELOCITY;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        canvas.addEventListener('click', handleClick);
        animationFrameId = requestAnimationFrame(render);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            canvas.removeEventListener('click', handleClick);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    const restartGame = () => {
        // Reset platforms
        platformsRef.current = [];

        // First platform - ground level where player starts
        const firstPlatform = {
            id: 0,
            x: CANVAS_WIDTH / 2 - 60,
            y: 550,
            width: 120,
            hasOxygen: false
        };
        platformsRef.current.push(firstPlatform);

        // Reset player on first platform
        playerRef.current = {
            x: firstPlatform.x + firstPlatform.width / 2 - 20,
            y: firstPlatform.y - 50,
            vx: 0,
            vy: 0,
            width: 40,
            height: 50
        };

        // Generate additional platforms
        const maxVerticalGap = 90;
        const maxHorizontalGap = 280;

        for (let i = 1; i < 15; i++) {
            const width = 120 - (i * 3);
            const spacing = 50 + Math.random() * maxVerticalGap;

            const prevPlatform = platformsRef.current[i - 1];

            // Simplified Zig-Zag logic for initial generation
            const isLeft = prevPlatform.x + prevPlatform.width / 2 < CANVAS_WIDTH / 2;
            const minOffset = 80;
            const direction = isLeft ? 1 : -1;
            const offset = direction * (minOffset + Math.random() * (maxHorizontalGap - minOffset));

            let x = prevPlatform.x + prevPlatform.width / 2 + offset;

            // Smart clamping
            if (x < 0) x = Math.abs(x) + 20;
            if (x + width > CANVAS_WIDTH) x = CANVAS_WIDTH - width - (x - (CANVAS_WIDTH - width)) - 20;
            x = Math.max(0, Math.min(CANVAS_WIDTH - width, x));

            platformsRef.current.push({
                id: i,
                x,
                y: prevPlatform.y - spacing,
                width: Math.max(60, width),
                hasOxygen: Math.random() < 0.15 // Reduced from 0.3
            });
        }

        cameraYRef.current = 0;
        heightRef.current = 0;
        oxygenRef.current = 100;
        gameOverRef.current = false;

        setGameState({
            height: 0,
            oxygen: 100,
            gameOver: false
        });
    };

    return (
        <div className="fixed inset-0 bg-[#0f172a] z-50 flex flex-col items-center justify-center">
            <StarBackground />

            {/* HUD */}
            <div className="absolute top-4 left-4 z-20 text-white font-mono">
                <div className="text-2xl font-bold text-yellow-500">HEIGHT: {gameState.height}m</div>
                <div className="text-sm text-yellow-500/50">BEST: {highScore}m</div>
            </div>

            {/* Oxygen Gauge */}
            <div className="absolute top-4 right-16 z-20 w-48 h-6 bg-slate-800 rounded-full border border-slate-600 overflow-hidden">
                <div
                    className={`h-full transition-all duration-300 ${gameState.oxygen < 20 ? 'bg-red-500 animate-pulse' :
                        gameState.oxygen < 50 ? 'bg-yellow-500' :
                            'bg-green-500'
                        }`}
                    style={{ width: `${Math.max(0, gameState.oxygen)}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow-md">
                    O₂ {Math.floor(gameState.oxygen)}%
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
                className="relative z-10 w-full max-w-4xl max-h-[80vh] aspect-[4/3] rounded-xl shadow-2xl border-2 border-slate-700 bg-black/20 backdrop-blur-sm cursor-pointer"
            />

            {/* Instructions */}
            {!gameState.gameOver && gameState.height === 0 && (
                <div className="absolute bottom-20 z-20 text-white text-center">
                    <p className="text-lg font-bold mb-2">SPACE or CLICK to Jump • ← → to Move</p>
                    <p className="text-sm text-slate-400">Collect oxygen tanks to survive!</p>
                    <p className="text-xs text-green-400 mt-1">🟢 Green tanks restore 30% oxygen</p>
                </div>
            )}

            {gameState.gameOver && (
                <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center">
                    <h2 className="text-5xl font-bold text-red-500 mb-2">
                        {oxygenRef.current <= 0 ? 'OUT OF OXYGEN!' : 'FELL TO EARTH!'}
                    </h2>
                    <p className="text-2xl text-white mb-2">Height: {gameState.height}m</p>
                    {gameState.height === highScore && highScore > 0 && (
                        <p className="text-xl text-yellow-400 mb-8">🏆 NEW RECORD!</p>
                    )}
                    <div className="flex gap-4">
                        <button
                            onClick={restartGame}
                            className="px-8 py-4 bg-green-600 rounded-xl text-white font-bold text-xl hover:scale-105 transition-transform"
                        >
                            Jump Again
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
