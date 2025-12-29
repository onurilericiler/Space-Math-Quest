/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Dimensions, StyleSheet } from 'react-native';
import Svg, { Rect, Circle, Path, Ellipse, G, Text as SvgText } from 'react-native-svg';

// Inline SVG Assets
const AstronautSvg: React.FC<{ x: number; y: number; width: number; height: number }> = ({ x, y, width, height }) => (
    <G x={x} y={y}>
        {/* Helmet */}
        <Circle cx={width / 2} cy={height * 0.3125} r={width * 0.4375} fill="#e0e0e0" stroke="#9e9e9e" strokeWidth={2} />
        <Circle cx={width / 2} cy={height * 0.3125} r={width * 0.3125} fill="#4fc3f7" opacity={0.6} />

        {/* Body */}
        <Rect x={width * 0.3125} y={height * 0.5} width={width * 0.375} height={height * 0.3125} rx={4} fill="#f5f5f5" stroke="#9e9e9e" strokeWidth={2} />

        {/* Life Support Pack */}
        <Rect x={width * 0.40625} y={height * 0.5625} width={width * 0.1875} height={height * 0.125} fill="#66bb6a" stroke="#388e3c" strokeWidth={1} />

        {/* Arms */}
        <Rect x={width * 0.1875} y={height * 0.53125} width={width * 0.125} height={height * 0.25} rx={4} fill="#e0e0e0" stroke="#9e9e9e" strokeWidth={2} />
        <Rect x={width * 0.6875} y={height * 0.53125} width={width * 0.125} height={height * 0.25} rx={4} fill="#e0e0e0" stroke="#9e9e9e" strokeWidth={2} />

        {/* Legs */}
        <Rect x={width * 0.34375} y={height * 0.78125} width={width * 0.125} height={height * 0.1875} rx={2} fill="#e0e0e0" stroke="#9e9e9e" strokeWidth={2} />
        <Rect x={width * 0.53125} y={height * 0.78125} width={width * 0.125} height={height * 0.1875} rx={2} fill="#e0e0e0" stroke="#9e9e9e" strokeWidth={2} />
    </G>
);

const PlatformSvg: React.FC<{ x: number; y: number; width: number; height: number }> = ({ x, y, width, height }) => {
    const lightSpacing = width / 4;
    return (
        <G x={x} y={y}>
            {/* Platform base */}
            <Rect x={0} y={0} width={width} height={height} fill="#546e7a" stroke="#37474f" strokeWidth={2} />

            {/* Metallic shine */}
            <Rect x={0} y={0} width={width} height={height * 0.3} fill="#78909c" opacity={0.5} />

            {/* Blue accent lights */}
            <Circle cx={lightSpacing} cy={height / 2} r={3} fill="#2196f3" />
            <Circle cx={width / 2} cy={height / 2} r={3} fill="#2196f3" />
            <Circle cx={width - lightSpacing} cy={height / 2} r={3} fill="#2196f3" />
        </G>
    );
};

const OxygenTankSvg: React.FC<{ x: number; y: number; width: number; height: number }> = ({ x, y, width, height }) => (
    <G x={x} y={y}>
        {/* Tank body */}
        <Rect x={width * 0.1667} y={height * 0.125} width={width * 0.6667} height={height * 0.75} rx={3} fill="#66bb6a" stroke="#388e3c" strokeWidth={2} />

        {/* Top cap */}
        <Rect x={width * 0.3333} y={0} width={width * 0.3333} height={height * 0.2} rx={2} fill="#81c784" stroke="#388e3c" strokeWidth={1} />

        {/* O2 Label */}
        <Circle cx={width / 2} cy={height / 2} r={width * 0.2667} fill="#ffffff" opacity={0.8} />
        <SvgText x={width / 2} y={height * 0.6} fontFamily="Arial" fontSize={10} fontWeight="bold" fill="#388e3c" textAnchor="middle">O₂</SvgText>
    </G>
);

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

interface Player {
    x: number;
    y: number;
    vx: number;
    vy: number;
    width: number;
    height: number;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;
const GAME_WIDTH = 800; // Match web version
const GAME_HEIGHT = 600;

// Physics Constants (matching web)
const GRAVITY = 0.5;
const JUMP_VELOCITY = -12;
const HORIZONTAL_SPEED = 6;
const ACCELERATION = 0.5;
const FRICTION = 0.85;

export const GravityJumper: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [gameState, setGameState] = useState<GameState>({
        height: 0,
        oxygen: 100,
        gameOver: false
    });
    const [highScore, setHighScore] = useState(0);

    // Game refs
    const playerRef = useRef<Player>({ x: 200, y: 500, vx: 0, vy: 0, width: 40, height: 50 });
    const platformsRef = useRef<Platform[]>([]);
    const cameraYRef = useRef(0);
    const heightRef = useRef(0);
    const oxygenRef = useRef(100);
    const gameOverRef = useRef(false);
    const leftPressedRef = useRef(false);
    const rightPressedRef = useRef(false);
    const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        // Initialize game
        initializeGame();

        // Start game loop
        gameLoopRef.current = setInterval(gameLoop, 33); // ~30fps

        return () => {
            if (gameLoopRef.current) {
                clearInterval(gameLoopRef.current);
            }
        };
    }, []);

    const initializeGame = () => {
        platformsRef.current = [];

        // First platform - ground level
        const firstPlatform = {
            id: 0,
            x: GAME_WIDTH / 2 - 60,
            y: 550,
            width: 120,
            hasOxygen: false
        };
        platformsRef.current.push(firstPlatform);

        // Initialize player on first platform
        playerRef.current = {
            x: firstPlatform.x + firstPlatform.width / 2 - 20,
            y: firstPlatform.y - 50,
            vx: 0,
            vy: 0,
            width: 40,
            height: 50
        };

        // Generate additional platforms with zig-zag
        const maxVerticalGap = 90;
        const maxHorizontalGap = 280;

        for (let i = 1; i < 15; i++) {
            const width = 120 - (i * 3);
            const spacing = 50 + Math.random() * maxVerticalGap;

            const prevPlatform = platformsRef.current[i - 1];

            // Zig-Zag logic
            const isLeft = prevPlatform.x + prevPlatform.width / 2 < GAME_WIDTH / 2;
            const minOffset = 80;
            const direction = isLeft ? 1 : -1;
            const offset = direction * (minOffset + Math.random() * (maxHorizontalGap - minOffset));

            let x = prevPlatform.x + prevPlatform.width / 2 + offset;

            // Smart clamping
            if (x < 0) x = Math.abs(x) + 20;
            if (x + width > GAME_WIDTH) x = GAME_WIDTH - width - (x - (GAME_WIDTH - width)) - 20;
            x = Math.max(0, Math.min(GAME_WIDTH - width, x));

            platformsRef.current.push({
                id: i,
                x,
                y: prevPlatform.y - spacing,
                width: Math.max(60, width),
                hasOxygen: Math.random() < 0.15
            });
        }

        cameraYRef.current = 0;
        heightRef.current = 0;
        oxygenRef.current = 100;
        gameOverRef.current = false;
    };

    const generatePlatform = (lowestY: number) => {
        const maxVerticalGap = 90;
        const maxHorizontalGap = 280;

        const spacing = 50 + Math.random() * maxVerticalGap;
        const width = 60 + Math.random() * 60;
        const newY = lowestY - spacing;

        const reachablePlatforms = platformsRef.current.filter(p =>
            Math.abs(p.y - newY) < maxVerticalGap * 1.5
        );

        let x: number;

        if (reachablePlatforms.length > 0) {
            const targetPlatform = reachablePlatforms[Math.floor(Math.random() * reachablePlatforms.length)];

            const isLeft = targetPlatform.x + targetPlatform.width / 2 < GAME_WIDTH / 2;
            const minOffset = 80;
            const direction = isLeft ? 1 : -1;
            const offset = direction * (minOffset + Math.random() * (maxHorizontalGap - minOffset));

            x = targetPlatform.x + targetPlatform.width / 2 + offset;

            if (x < 0) x = Math.abs(x) + 20;
            if (x + width > GAME_WIDTH) x = GAME_WIDTH - width - (x - (GAME_WIDTH - width)) - 20;
            x = Math.max(0, Math.min(GAME_WIDTH - width, x));
        } else {
            const lowest = platformsRef.current.reduce((l, p) => p.y < l.y ? p : l);
            const direction = lowest.x < GAME_WIDTH / 2 ? 1 : -1;
            x = lowest.x + direction * 150;
            x = Math.max(0, Math.min(GAME_WIDTH - width, x));
        }

        platformsRef.current.push({
            id: Date.now() + Math.random(),
            x,
            y: newY,
            width,
            hasOxygen: Math.random() < 0.15
        });
    };

    const gameLoop = () => {
        if (gameOverRef.current) return;

        const player = playerRef.current;

        // Handle Input with Inertia
        if (leftPressedRef.current) {
            player.vx -= ACCELERATION;
        } else if (rightPressedRef.current) {
            player.vx += ACCELERATION;
        } else {
            player.vx *= FRICTION;
        }

        player.vx = Math.max(-HORIZONTAL_SPEED, Math.min(HORIZONTAL_SPEED, player.vx));

        // Apply Physics
        player.vy += GRAVITY;
        player.vy = Math.min(player.vy, 15);

        player.x += player.vx;
        player.y += player.vy;

        // Wall Bounce
        if (player.x < 0) {
            player.x = 0;
            player.vx = Math.abs(player.vx) * 0.8;
        } else if (player.x + player.width > GAME_WIDTH) {
            player.x = GAME_WIDTH - player.width;
            player.vx = -Math.abs(player.vx) * 0.8;
        }

        // Platform Collision
        platformsRef.current.forEach(platform => {
            if (
                player.vy > 0 &&
                player.y + player.height > platform.y &&
                player.y + player.height < platform.y + 20 &&
                player.x + player.width > platform.x &&
                player.x < platform.x + platform.width
            ) {
                player.y = platform.y - player.height;
                player.vy = 0;

                if (platform.hasOxygen && !platform.oxygenCollected) {
                    oxygenRef.current = Math.min(100, oxygenRef.current + 30);
                    platform.oxygenCollected = true;
                }
            }
        });

        // Update Camera
        if (player.y < GAME_HEIGHT / 2) {
            cameraYRef.current = player.y - GAME_HEIGHT / 2;
        }

        // Update Height
        const currentHeight = Math.max(0, Math.floor(-player.y / 10));
        if (currentHeight > heightRef.current) {
            heightRef.current = currentHeight;
        }

        // Oxygen Depletion
        oxygenRef.current -= 0.015;

        // Game Over Conditions
        if (oxygenRef.current <= 0 || player.y > cameraYRef.current + GAME_HEIGHT) {
            gameOverRef.current = true;
            updateHighScore();
            setGameState({
                height: heightRef.current,
                oxygen: Math.max(0, oxygenRef.current),
                gameOver: true
            });
            return;
        }

        // Generate new platforms
        const lowestPlatform = platformsRef.current.reduce((lowest, p) =>
            p.y < lowest.y ? p : lowest
        );
        if (lowestPlatform.y > cameraYRef.current - GAME_HEIGHT) {
            generatePlatform(lowestPlatform.y);
        }

        // Remove platforms below camera
        platformsRef.current = platformsRef.current.filter(
            p => p.y < cameraYRef.current + GAME_HEIGHT + 100
        );

        // Update UI
        setGameState({
            height: heightRef.current,
            oxygen: Math.max(0, oxygenRef.current),
            gameOver: gameOverRef.current
        });
    };

    const updateHighScore = () => {
        const current = heightRef.current;
        if (current > highScore) {
            setHighScore(current);
        }
    };

    const handleJump = () => {
        if (!gameOverRef.current && playerRef.current.vy === 0) {
            playerRef.current.vy = JUMP_VELOCITY;
        }
    };

    const restartGame = () => {
        initializeGame();
        setGameState({
            height: 0,
            oxygen: 100,
            gameOver: false
        });
    };

    const renderGame = () => {
        const player = playerRef.current;
        const cameraY = cameraYRef.current;

        return (
            <Svg width={GAME_WIDTH} height={GAME_HEIGHT} style={styles.gameCanvas}>
                {/* Background */}
                <Rect width={GAME_WIDTH} height={GAME_HEIGHT} fill="#0f172a" opacity={0.3} />

                {/* Platforms */}
                {platformsRef.current.map(platform => {
                    const screenY = platform.y - cameraY;
                    if (screenY < -50 || screenY > GAME_HEIGHT + 50) return null;

                    return (
                        <React.Fragment key={platform.id}>
                            {/* Platform */}
                            <PlatformSvg
                                x={platform.x}
                                y={screenY}
                                width={platform.width}
                                height={20}
                            />
                            {/* Oxygen Tank */}
                            {platform.hasOxygen && !platform.oxygenCollected && (
                                <OxygenTankSvg
                                    x={platform.x + platform.width / 2 - 15}
                                    y={screenY - 40}
                                    width={30}
                                    height={40}
                                />
                            )}
                        </React.Fragment>
                    );
                })}

                {/* Player (Astronaut) */}
                <AstronautSvg
                    x={player.x}
                    y={player.y - cameraY}
                    width={player.width}
                    height={player.height}
                />
            </Svg>
        );
    };

    return (
        <View style={styles.container}>
            {/* HUD */}
            <View style={styles.hud}>
                <View style={styles.hudLeft}>
                    <Text style={styles.heightText}>HEIGHT: {gameState.height}m</Text>
                    <Text style={styles.bestText}>BEST: {highScore}m</Text>
                </View>
                <View style={styles.oxygenGauge}>
                    <View
                        style={[
                            styles.oxygenFill,
                            {
                                width: `${Math.max(0, gameState.oxygen)}%`,
                                backgroundColor:
                                    gameState.oxygen < 20 ? '#ef4444' :
                                        gameState.oxygen < 50 ? '#eab308' : '#22c55e'
                            }
                        ]}
                    />
                    <Text style={styles.oxygenText}>O₂ {Math.floor(gameState.oxygen)}%</Text>
                </View>
            </View>

            {/* Close Button */}
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>

            {/* Game Canvas */}
            <View style={styles.gameContainer}>
                {renderGame()}
            </View>

            {/* Controls */}
            {!gameState.gameOver && (
                <View style={styles.controls}>
                    <View style={styles.leftControls}>
                        <TouchableOpacity
                            style={styles.controlButton}
                            onPressIn={() => leftPressedRef.current = true}
                            onPressOut={() => leftPressedRef.current = false}
                        >
                            <Text style={styles.controlButtonText}>←</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.controlButton}
                            onPressIn={() => rightPressedRef.current = true}
                            onPressOut={() => rightPressedRef.current = false}
                        >
                            <Text style={styles.controlButtonText}>→</Text>
                        </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                        style={styles.jumpButton}
                        onPress={handleJump}
                    >
                        <Text style={styles.jumpButtonText}>JUMP</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Instructions */}
            {!gameState.gameOver && gameState.height === 0 && (
                <View style={styles.instructions}>
                    <Text style={styles.instructionText}>Tap JUMP to start!</Text>
                    <Text style={styles.instructionSubtext}>Collect oxygen tanks to survive</Text>
                </View>
            )}

            {/* Game Over */}
            {gameState.gameOver && (
                <View style={styles.gameOver}>
                    <Text style={styles.gameOverTitle}>
                        {oxygenRef.current <= 0 ? 'OUT OF OXYGEN!' : 'FELL TO EARTH!'}
                    </Text>
                    <Text style={styles.gameOverScore}>Height: {gameState.height}m</Text>
                    {gameState.height === highScore && highScore > 0 && (
                        <Text style={styles.newRecord}>🏆 NEW RECORD!</Text>
                    )}
                    <View style={styles.gameOverButtons}>
                        <TouchableOpacity style={styles.restartButton} onPress={restartGame}>
                            <Text style={styles.restartButtonText}>Jump Again</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.exitButton} onPress={onClose}>
                            <Text style={styles.exitButtonText}>Exit</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f172a',
    },
    hud: {
        position: 'absolute',
        top: 40,
        left: 20,
        right: 20,
        zIndex: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    hudLeft: {
        flex: 1,
    },
    heightText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#eab308',
    },
    bestText: {
        fontSize: 14,
        color: '#eab30880',
    },
    oxygenGauge: {
        width: 150,
        height: 24,
        backgroundColor: '#1e293b',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#475569',
        overflow: 'hidden',
        position: 'relative',
    },
    oxygenFill: {
        height: '100%',
        position: 'absolute',
    },
    oxygenText: {
        position: 'absolute',
        width: '100%',
        textAlign: 'center',
        fontSize: 12,
        fontWeight: 'bold',
        color: '#fff',
        lineHeight: 24,
    },
    closeButton: {
        position: 'absolute',
        top: 40,
        right: 20,
        width: 40,
        height: 40,
        backgroundColor: '#ef4444',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 20,
    },
    closeButtonText: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
    },
    gameContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    gameCanvas: {
        backgroundColor: '#000',
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#334155',
    },
    controls: {
        position: 'absolute',
        bottom: 40,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 20,
    },
    leftControls: {
        flexDirection: 'row',
        gap: 10,
    },
    controlButton: {
        width: 60,
        height: 60,
        backgroundColor: '#06b6d4',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#0891b2',
    },
    controlButtonText: {
        color: '#fff',
        fontSize: 28,
        fontWeight: 'bold',
    },
    jumpButton: {
        width: 100,
        height: 60,
        backgroundColor: '#22c55e',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#16a34a',
    },
    jumpButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    instructions: {
        position: 'absolute',
        bottom: 120,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 20,
    },
    instructionText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
    },
    instructionSubtext: {
        fontSize: 14,
        color: '#94a3b8',
    },
    gameOver: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 30,
    },
    gameOverTitle: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#ef4444',
        marginBottom: 16,
    },
    gameOverScore: {
        fontSize: 24,
        color: '#fff',
        marginBottom: 8,
    },
    newRecord: {
        fontSize: 20,
        color: '#eab308',
        marginBottom: 32,
    },
    gameOverButtons: {
        flexDirection: 'row',
        gap: 16,
    },
    restartButton: {
        paddingHorizontal: 32,
        paddingVertical: 16,
        backgroundColor: '#22c55e',
        borderRadius: 12,
    },
    restartButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    exitButton: {
        paddingHorizontal: 32,
        paddingVertical: 16,
        backgroundColor: '#64748b',
        borderRadius: 12,
    },
    exitButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
