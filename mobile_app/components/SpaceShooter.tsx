import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Dimensions, Pressable, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import StarBackground from './StarBackground';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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

export const SpaceShooter = ({ onClose }: { onClose: () => void }) => {
    const [gameState, setGameState] = useState<GameState>({
        score: 0,
        lives: 3,
        isPlaying: true,
        gameOver: false
    });
    const [playerX, setPlayerX] = useState(SCREEN_WIDTH / 2 - 25);
    const [projectiles, setProjectiles] = useState<Projectile[]>([]);
    const [asteroids, setAsteroids] = useState<Asteroid[]>([]);

    // Game constants (optimized for 20fps)
    const PLAYER_SIZE = 50;
    const PROJECTILE_WIDTH = 6;
    const PROJECTILE_HEIGHT = 20;
    const PROJECTILE_SPEED = 24; // Tripled for 20fps
    const ASTEROID_SIZE = 40;
    const ASTEROID_SPEED_BASE = 6; // Tripled for 20fps
    const FIRE_RATE = 400; // Reduced fire rate for performance
    const MAX_PROJECTILES = 5; // Limit projectiles on screen
    const MAX_ASTEROIDS = 8; // Limit asteroids on screen

    const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
    const lastFireTimeRef = useRef(0);
    const asteroidSpawnTimerRef = useRef(0);
    const difficultyRef = useRef(1);

    // Touch controls
    const [leftPressed, setLeftPressed] = useState(false);
    const [rightPressed, setRightPressed] = useState(false);

    // Refs for mutable game state to avoid re-renders interacting with interval
    const playerXRef = useRef(SCREEN_WIDTH / 2 - 25);
    const projectilesRef = useRef<Projectile[]>([]);
    const asteroidsRef = useRef<Asteroid[]>([]);
    const controlsRef = useRef({ left: false, right: false });

    // Update refs when state changes or events happen
    useEffect(() => {
        controlsRef.current = { left: leftPressed, right: rightPressed };
    }, [leftPressed, rightPressed]);

    useEffect(() => {
        if (!gameState.isPlaying) return;

        // Reset refs on start
        if (gameState.score === 0 && gameState.lives === 3 && (!projectiles || projectiles.length === 0)) {
            playerXRef.current = SCREEN_WIDTH / 2 - 25;
            projectilesRef.current = [];
            asteroidsRef.current = [];
        } else {
            // Sync refs with current state if resuming (though logic usually resets)
            playerXRef.current = playerX;
            projectilesRef.current = projectiles || [];
            asteroidsRef.current = asteroids || [];
        }

        // Game loop
        gameLoopRef.current = setInterval(() => {
            const currentTime = Date.now();

            // 1. Update Player
            let newX = playerXRef.current;
            if (controlsRef.current.left) newX = Math.max(0, newX - 18);
            if (controlsRef.current.right) newX = Math.min(SCREEN_WIDTH - PLAYER_SIZE, newX + 18);
            playerXRef.current = newX;

            // 2. Update Projectiles
            // Auto-fire
            if (currentTime - lastFireTimeRef.current > FIRE_RATE) {
                if (projectilesRef.current.length < MAX_PROJECTILES) {
                    projectilesRef.current.push({
                        x: newX + PLAYER_SIZE / 2 - PROJECTILE_WIDTH / 2,
                        y: SCREEN_HEIGHT - 210,
                        width: PROJECTILE_WIDTH,
                        height: PROJECTILE_HEIGHT,
                        active: true
                    });
                    lastFireTimeRef.current = currentTime;
                }
            }

            // Move projectiles
            projectilesRef.current = projectilesRef.current
                .map(proj => ({ ...proj, y: proj.y - PROJECTILE_SPEED }))
                .filter(proj => proj.y > -proj.height);

            // 3. Update Asteroids
            asteroidSpawnTimerRef.current += 50;
            if (asteroidSpawnTimerRef.current > 1000 - difficultyRef.current * 50) {
                if (asteroidsRef.current.length < MAX_ASTEROIDS) {
                    const size = ASTEROID_SIZE + Math.random() * 20;
                    asteroidsRef.current.push({
                        x: Math.random() * (SCREEN_WIDTH - size),
                        y: -size,
                        width: size,
                        height: size,
                        speed: ASTEROID_SPEED_BASE + difficultyRef.current * 0.5,
                        active: true
                    });
                    asteroidSpawnTimerRef.current = 0;
                }
            }

            // Move asteroids
            const updatedAsteroids = asteroidsRef.current.map(ast => ({ ...ast, y: ast.y + (ast.speed || 2) }));
            const activeAsteroids = updatedAsteroids.filter(ast => ast.y < SCREEN_HEIGHT + ast.height);

            // Check missed
            const missed = updatedAsteroids.length - activeAsteroids.length;
            if (missed > 0) {
                setGameState(prevState => {
                    const newLives = prevState.lives - missed;
                    if (newLives <= 0) {
                        clearInterval(gameLoopRef.current!);
                        return { ...prevState, lives: 0, isPlaying: false, gameOver: true };
                    }
                    return { ...prevState, lives: newLives };
                });
            }
            asteroidsRef.current = activeAsteroids;


            // 4. Check Collisions
            // Simple AABB
            const projs = projectilesRef.current;
            const asts = asteroidsRef.current;
            let scoreIncrease = 0;

            for (let p = 0; p < projs.length; p++) {
                if (!projs[p].active) continue;
                for (let a = 0; a < asts.length; a++) {
                    if (!asts[a].active) continue;

                    if (
                        projs[p].x < asts[a].x + asts[a].width &&
                        projs[p].x + projs[p].width > asts[a].x &&
                        projs[p].y < asts[a].y + asts[a].height &&
                        projs[p].y + projs[p].height > asts[a].y
                    ) {
                        projs[p].active = false;
                        asts[a].active = false;
                        scoreIncrease += 10;
                    }
                }
            }

            // Cleanup dead entities
            projectilesRef.current = projs.filter(p => p.active);
            asteroidsRef.current = asts.filter(a => a.active);

            if (scoreIncrease > 0) {
                setGameState(prevState => {
                    const newScore = prevState.score + scoreIncrease;
                    difficultyRef.current = Math.min(10, 1 + Math.floor(newScore / 100));
                    return { ...prevState, score: newScore };
                });
            }

            // 5. Sync to State for Rendering (Once per frame)
            // Batching updates to avoid separate renders
            setPlayerX(playerXRef.current);
            setProjectiles([...projectilesRef.current]);
            setAsteroids([...asteroidsRef.current]);

        }, 50);

        return () => {
            if (gameLoopRef.current) clearInterval(gameLoopRef.current);
        };
    }, [gameState.isPlaying]); // Only restart loop if pause/play changes

    const restartGame = () => {
        setGameState({ score: 0, lives: 3, isPlaying: true, gameOver: false });
        setPlayerX(SCREEN_WIDTH / 2 - 25);
        setProjectiles([]);
        setAsteroids([]);

        playerXRef.current = SCREEN_WIDTH / 2 - 25;
        projectilesRef.current = [];
        asteroidsRef.current = [];
        difficultyRef.current = 1;
    };

    if (gameState.gameOver) {
        return (
            <View style={styles.container}>
                <StarBackground />
                <View style={styles.gameOverOverlay}>
                    <Text style={styles.gameOverTitle}>💥 Game Over! 💥</Text>
                    <Text style={styles.gameOverScore}>Final Score: {gameState.score}</Text>
                    <Pressable onPress={restartGame} style={[styles.returnButton, { marginBottom: 16 }]}>
                        <Text style={styles.returnButtonText}>🎮 Play Again</Text>
                    </Pressable>
                    <Pressable onPress={onClose} style={[styles.returnButton, { backgroundColor: '#64748b' }]}>
                        <Text style={styles.returnButtonText}>Return to Base</Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StarBackground />
            <View style={styles.gameArea}>
                {/* HUD */}
                <View style={styles.hud}>
                    <Text style={styles.hudText}>Score: {gameState.score}</Text>
                    <Text style={styles.hudText}>Lives: {'❤️'.repeat(gameState.lives)}</Text>
                </View>

                {/* Player Ship - SVG */}
                <View style={[styles.player, { left: playerX, bottom: 160 }]}>
                    <Svg width={50} height={50} viewBox="0 0 64 64">
                        <Path d="M32 4L12 56H52L32 4Z" fill="#3B82F6" stroke="#1E40AF" strokeWidth="2" />
                        <Path d="M32 4L24 56H40L32 4Z" fill="#60A5FA" />
                        <Rect x="28" y="56" width="8" height="4" fill="#F59E0B" />
                    </Svg>
                </View>

                {/* Projectiles - SVG */}
                {(projectiles || []).map((proj, idx) => (
                    <View
                        key={`proj-${idx}`}
                        style={[styles.projectile, { left: proj.x, top: proj.y }]}
                    >
                        <Svg width={6} height={20} viewBox="0 0 20 40">
                            <Rect x="8" y="0" width="4" height="40" rx="2" fill="#EF4444" />
                            <Rect x="9" y="2" width="2" height="36" rx="1" fill="#FCA5A5" />
                        </Svg>
                    </View>
                ))}

                {/* Asteroids - SVG */}
                {(asteroids || []).map((ast, idx) => (
                    <View
                        key={`ast-${idx}`}
                        style={[styles.asteroid, { left: ast.x, top: ast.y, width: ast.width, height: ast.height }]}
                    >
                        <Svg width={ast.width} height={ast.height} viewBox="0 0 64 64">
                            <Path d="M30 5L50 15L60 35L50 55L30 60L10 50L5 30L15 10L30 5Z" fill="#4B5563" stroke="#374151" strokeWidth="2" />
                            <Circle cx="25" cy="25" r="5" fill="#374151" fillOpacity="0.5" />
                            <Circle cx="40" cy="35" r="3" fill="#374151" fillOpacity="0.5" />
                        </Svg>
                    </View>
                ))}

                {/* Exit Button */}
                <Pressable onPress={onClose} style={styles.exitButton}>
                    <Text style={styles.exitButtonText}>✕</Text>
                </Pressable>

                {/* Control Buttons */}
                <View style={styles.controls}>
                    <Pressable
                        onPressIn={() => setLeftPressed(true)}
                        onPressOut={() => setLeftPressed(false)}
                        style={[styles.controlButton, leftPressed && styles.controlButtonPressed]}
                    >
                        <Text style={styles.controlButtonText}>◀</Text>
                    </Pressable>
                    <Pressable
                        onPressIn={() => setRightPressed(true)}
                        onPressOut={() => setRightPressed(false)}
                        style={[styles.controlButton, rightPressed && styles.controlButtonPressed]}
                    >
                        <Text style={styles.controlButtonText}>▶</Text>
                    </Pressable>
                </View>

                {/* Instructions */}
                <View style={styles.instructions}>
                    <Text style={styles.instructionsText}>Use buttons to move • Auto-fire enabled</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f172a',
    },
    gameArea: {
        flex: 1,
        position: 'relative',
    },
    hud: {
        position: 'absolute',
        top: 50,
        left: 20,
        zIndex: 10,
    },
    hudText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    player: {
        position: 'absolute',
        width: 50,
        height: 50,
    },
    projectile: {
        position: 'absolute',
        width: 6,
        height: 20,
    },
    asteroid: {
        position: 'absolute',
    },
    exitButton: {
        position: 'absolute',
        top: 50,
        right: 20,
        backgroundColor: '#ef4444',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    exitButtonText: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
    },
    controls: {
        position: 'absolute',
        bottom: 40,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 40,
        zIndex: 10,
    },
    controlButton: {
        backgroundColor: '#06b6d4',
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        opacity: 0.7,
    },
    controlButtonPressed: {
        opacity: 1,
        backgroundColor: '#0891b2',
    },
    controlButtonText: {
        color: 'white',
        fontSize: 32,
        fontWeight: 'bold',
    },
    instructions: {
        position: 'absolute',
        bottom: 10,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    instructionsText: {
        color: 'white',
        fontSize: 12,
    },
    gameOverOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        zIndex: 20,
    },
    gameOverTitle: {
        color: '#ef4444',
        fontSize: 40,
        fontWeight: 'bold',
        marginBottom: 20,
        textAlign: 'center',
    },
    gameOverScore: {
        color: 'white',
        fontSize: 28,
        marginBottom: 40,
        textAlign: 'center',
    },
    returnButton: {
        backgroundColor: '#06b6d4',
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 12,
        minWidth: 200,
        alignItems: 'center',
    },
    returnButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
    },
});
