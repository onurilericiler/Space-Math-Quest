import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Dimensions, Pressable, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import StarBackground from './StarBackground';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Assets as Inline Components
const ShipFront = () => (
    <Svg width={50} height={50} viewBox="0 0 64 64">
        <Path d="M32 4L12 56H52L32 4Z" fill="#3B82F6" stroke="#1E40AF" strokeWidth="2" />
        <Path d="M32 4L24 56H40L32 4Z" fill="#60A5FA" />
        <Rect x="28" y="56" width="8" height="4" fill="#F59E0B" />
    </Svg>
);

const Asteroid = ({ size }: { size: number }) => (
    <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path d="M32 4L56 16L60 48L32 60L4 48L8 16Z" fill="#71717a" stroke="#3f3f46" strokeWidth="2" />
        <Rect x="20" y="35" width="24" height="10" fill="#ef4444" opacity="0.8" />
    </Svg>
);

const FuelCell = () => (
    <Svg width={35} height={35} viewBox="0 0 40 40">
        <Circle cx="20" cy="20" r="18" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
        <Path d="M22 8L14 20H20L18 32L26 20H20L22 8Z" fill="#facc15" />
    </Svg>
);

interface GameObject {
    id: number;
    x: number;
    y: number;
    width: number;
    height: number;
    speed: number;
}

interface FuelItem {
    id: number;
    x: number;
    y: number;
    size: number;
    speed: number;
}

export const SpaceRacer = ({ onClose }: { onClose: () => void }) => {
    const [score, setScore] = useState(0);
    const [fuel, setFuel] = useState(100);
    const [speed, setSpeed] = useState(3);
    const [gameOver, setGameOver] = useState(false);
    const [highScore, setHighScore] = useState(0);

    // Objects state for rendering
    const [obstacles, setObstacles] = useState<GameObject[]>([]);
    const [fuelCells, setFuelCells] = useState<FuelItem[]>([]);

    // Refs for game loop
    const obstaclesRef = useRef<GameObject[]>([]);
    const fuelCellsRef = useRef<FuelItem[]>([]);
    const speedRef = useRef(3);
    const scoreRef = useRef(0);
    const fuelRef = useRef(100);
    const playerXRef = useRef(SCREEN_WIDTH / 2);
    const gameOverRef = useRef(false);

    const TRACK_LEFT = SCREEN_WIDTH * 0.15;
    const TRACK_RIGHT = SCREEN_WIDTH * 0.85;
    const PLAYER_SIZE = 50;
    const PLAYER_SPEED = 8; // Speed per frame when button held

    // Control state
    const controlsRef = useRef({ left: false, right: false });

    useEffect(() => {
        let loopId: NodeJS.Timeout;
        let spawnTimer = 0;
        let fuelSpawnTimer = 0;

        const updateGame = () => {
            if (gameOverRef.current) return;

            const dt = 33; // ~30fps

            // Update player position (continuous movement)
            if (controlsRef.current.left) {
                playerXRef.current = Math.max(TRACK_LEFT + PLAYER_SIZE / 2, playerXRef.current - PLAYER_SPEED);
            }
            if (controlsRef.current.right) {
                playerXRef.current = Math.min(TRACK_RIGHT - PLAYER_SIZE / 2, playerXRef.current + PLAYER_SPEED);
            }

            // Update fuel
            fuelRef.current -= 0.008 * (dt / 16);

            // Check fuel game over
            if (fuelRef.current <= 0) {
                gameOverRef.current = true;
                setGameOver(true);
                clearInterval(loopId);
                return;
            }

            // Update stats
            speedRef.current += 0.0001 * dt;
            scoreRef.current += 0.1 * dt;

            // Spawn obstacles
            spawnTimer += dt;
            const spawnRate = Math.max(800, 1500 - (speedRef.current * 50));
            if (spawnTimer > spawnRate) {
                spawnTimer = 0;
                const width = 40 + Math.random() * 40;
                const minX = TRACK_LEFT;
                const maxX = TRACK_RIGHT - width;
                obstaclesRef.current.push({
                    id: Date.now() + Math.random(),
                    x: minX + Math.random() * (maxX - minX),
                    y: -60,
                    width,
                    height: 40 + Math.random() * 40,
                    speed: speedRef.current
                });
            }

            // Spawn fuel cells
            fuelSpawnTimer += dt;
            if (fuelSpawnTimer > 2500) {
                fuelSpawnTimer = 0;
                const minX = TRACK_LEFT + 20;
                const maxX = TRACK_RIGHT - 20;
                fuelCellsRef.current.push({
                    id: Date.now() + Math.random(),
                    x: minX + Math.random() * (maxX - minX),
                    y: -40,
                    size: 35,
                    speed: speedRef.current * 0.8
                });
            }

            // Update obstacles
            obstaclesRef.current.forEach(obs => {
                obs.y += obs.speed * (dt / 16);

                // Collision detection
                const playerY = SCREEN_HEIGHT - 120;
                if (
                    obs.y + obs.height > playerY &&
                    obs.y < playerY + PLAYER_SIZE &&
                    obs.x + obs.width > playerXRef.current - PLAYER_SIZE / 2 &&
                    obs.x < playerXRef.current + PLAYER_SIZE / 2
                ) {
                    gameOverRef.current = true;
                    setGameOver(true);
                    clearInterval(loopId);
                }
            });

            // Update fuel cells
            fuelCellsRef.current.forEach(fuel => {
                fuel.y += fuel.speed * (dt / 16);

                // Collection detection
                const playerY = SCREEN_HEIGHT - 120;
                const dx = fuel.x - playerXRef.current;
                const dy = fuel.y + fuel.size / 2 - (playerY + PLAYER_SIZE / 2);
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < 40) {
                    fuelRef.current = Math.min(100, fuelRef.current + 25);
                    fuel.y = SCREEN_HEIGHT + 100; // Mark for removal
                }
            });

            // Cleanup
            obstaclesRef.current = obstaclesRef.current.filter(o => o.y < SCREEN_HEIGHT + 100);
            fuelCellsRef.current = fuelCellsRef.current.filter(f => f.y < SCREEN_HEIGHT + 100);

            // Sync render state
            setObstacles([...obstaclesRef.current]);
            setFuelCells([...fuelCellsRef.current]);
            setScore(Math.floor(scoreRef.current));
            setFuel(Math.max(0, fuelRef.current));
            setSpeed(speedRef.current);
        };

        loopId = setInterval(updateGame, 33);

        return () => {
            if (loopId) clearInterval(loopId);
        };
    }, [gameOver]); // Add gameOver dependency to restart loop when game restarts

    const moveLeft = () => {
        playerXRef.current = Math.max(TRACK_LEFT + PLAYER_SIZE / 2, playerXRef.current - 15);
    };

    const moveRight = () => {
        playerXRef.current = Math.min(TRACK_RIGHT - PLAYER_SIZE / 2, playerXRef.current + 15);
    };

    const restartGame = () => {
        obstaclesRef.current = [];
        fuelCellsRef.current = [];
        speedRef.current = 3;
        scoreRef.current = 0;
        fuelRef.current = 100;
        playerXRef.current = SCREEN_WIDTH / 2;
        gameOverRef.current = false;

        setObstacles([]);
        setFuelCells([]);
        setScore(0);
        setFuel(100);
        setSpeed(3);
        // Trigger useEffect to restart game loop
        setGameOver(false);
    };

    if (gameOver) {
        return (
            <View style={styles.container}>
                <StarBackground />
                <View style={styles.gameOverOverlay}>
                    <Text style={styles.gameOverTitle}>
                        {fuelRef.current <= 0 ? 'OUT OF FUEL!' : 'CRASHED!'}
                    </Text>
                    <Text style={styles.gameOverScore}>Distance: {score}</Text>
                    <Pressable onPress={restartGame} style={styles.btn}>
                        <Text style={styles.btnText}>Race Again</Text>
                    </Pressable>
                    <Pressable onPress={onClose} style={[styles.btn, { backgroundColor: '#475569', marginTop: 10 }]}>
                        <Text style={styles.btnText}>Exit</Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StarBackground />

            {/* HUD */}
            <View style={styles.hud}>
                <Text style={styles.hudText}>DISTANCE: {score}</Text>
                <Text style={styles.hudSubText}>SPEED: {speed.toFixed(1)}x</Text>
            </View>

            {/* Fuel Gauge */}
            <View style={styles.fuelBarWrap}>
                <View style={[
                    styles.fuelBar,
                    {
                        width: `${Math.max(0, fuel)}%`,
                        backgroundColor: fuel < 20 ? '#ef4444' : fuel < 50 ? '#eab308' : '#22c55e'
                    }
                ]} />
                <Text style={styles.fuelText}>FUEL {Math.floor(fuel)}%</Text>
            </View>

            {/* Close Button */}
            <Pressable onPress={onClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>

            {/* Track boundaries */}
            <View style={[styles.trackLine, { left: TRACK_LEFT }]} />
            <View style={[styles.trackLine, { left: TRACK_RIGHT }]} />

            {/* Game World */}
            <View style={styles.world}>
                {/* Obstacles */}
                {obstacles.map(obs => (
                    <View
                        key={obs.id}
                        style={{
                            position: 'absolute',
                            left: obs.x,
                            top: obs.y,
                            width: obs.width,
                            height: obs.height
                        }}
                    >
                        <Asteroid size={obs.width} />
                    </View>
                ))}

                {/* Fuel Cells */}
                {fuelCells.map(fuel => (
                    <View
                        key={fuel.id}
                        style={{
                            position: 'absolute',
                            left: fuel.x - fuel.size / 2,
                            top: fuel.y,
                            width: fuel.size,
                            height: fuel.size
                        }}
                    >
                        <FuelCell />
                    </View>
                ))}

                {/* Player */}
                <View
                    style={{
                        position: 'absolute',
                        left: playerXRef.current - PLAYER_SIZE / 2,
                        bottom: 120,
                        width: PLAYER_SIZE,
                        height: PLAYER_SIZE
                    }}
                >
                    <ShipFront />
                </View>
            </View>

            {/* Controls - Matching Shooter Game Style */}
            <View style={styles.controls}>
                <Pressable
                    style={styles.controlButton}
                    onPressIn={() => controlsRef.current.left = true}
                    onPressOut={() => controlsRef.current.left = false}
                >
                    <Text style={styles.controlButtonText}>←</Text>
                </Pressable>
                <Pressable
                    style={styles.controlButton}
                    onPressIn={() => controlsRef.current.right = true}
                    onPressOut={() => controlsRef.current.right = false}
                >
                    <Text style={styles.controlButtonText}>→</Text>
                </Pressable>
            </View>

            {/* Instructions */}
            {score === 0 && (
                <View style={styles.instructions}>
                    <Text style={styles.instructText}>Tap ← → to Move</Text>
                    <Text style={styles.instructSubText}>Dodge asteroids • Collect fuel!</Text>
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
    world: {
        flex: 1,
        overflow: 'hidden',
    },
    hud: {
        position: 'absolute',
        top: 50,
        left: 20,
        zIndex: 10,
    },
    hudText: {
        color: '#eab308',
        fontWeight: 'bold',
        fontSize: 18,
        marginBottom: 5,
    },
    hudSubText: {
        color: '#60a5fa',
        fontSize: 14,
    },
    fuelBarWrap: {
        position: 'absolute',
        top: 50,
        right: 60,
        width: 150,
        height: 20,
        backgroundColor: '#1e293b',
        borderRadius: 10,
        overflow: 'hidden',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#475569',
        zIndex: 10,
    },
    fuelBar: {
        height: '100%',
    },
    fuelText: {
        position: 'absolute',
        width: '100%',
        textAlign: 'center',
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    },
    closeBtn: {
        position: 'absolute',
        top: 50,
        right: 20,
        width: 40,
        height: 40,
        backgroundColor: '#ef4444',
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
    },
    closeBtnText: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
    },
    trackLine: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 2,
        backgroundColor: '#3b82f6',
        opacity: 0.5,
        zIndex: 5,
    },
    gameOverOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.85)',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
    },
    gameOverTitle: {
        color: '#ef4444',
        fontSize: 36,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    gameOverScore: {
        color: 'white',
        fontSize: 24,
        marginBottom: 30,
    },
    btn: {
        backgroundColor: '#16a34a',
        paddingHorizontal: 40,
        paddingVertical: 15,
        borderRadius: 15,
    },
    btnText: {
        color: 'white',
        fontSize: 20,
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
    controlButtonText: {
        color: 'white',
        fontSize: 40,
        fontWeight: 'bold',
    },
    instructions: {
        position: 'absolute',
        bottom: 160,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 10,
    },
    instructText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    instructSubText: {
        color: '#94a3b8',
        fontSize: 14,
    },
});
