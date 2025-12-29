import 'fast-text-encoding';
import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { LightBulbIcon } from "react-native-heroicons/solid";
import { generateMathAdventure, generateMultiplicationTricks, generateCardBattleLevels, checkSystemStatus, MathProblem } from '../services/AiApi';
import StarBackground from '../components/StarBackground';
import { SpaceShooter } from '../components/SpaceShooter';
import { SpaceRacer } from '../components/SpaceRacer';
import { GravityJumper } from '../components/GravityJumper';

// Fix: Manually augment react-native types to include className as NativeWind types are missing
declare module "react-native" {
    interface ViewProps {
        className?: string;
    }
    interface TextProps {
        className?: string;
    }
    interface ImageProps {
        className?: string;
    }
    interface ScrollViewProps {
        className?: string;
    }
    interface PressableProps {
        className?: string;
    }
}

// Types
type GameState = 'MENU' | 'PLAYING' | 'LOADING' | 'VICTORY';
type Topic = 'ADDITION' | 'SUBTRACTION' | 'MULTIPLICATION' | 'DIVISION' | 'GEOMETRY' | 'ADVENTURE' | 'TRICKS' | 'CARDS';
type Language = 'EN' | 'TR';

// Localizations
const TEXTS = {
    EN: {
        title: "SPACE QUEST",
        subtitle: "Select Your Mission",
        poweredBy: "Powered by Artisos",
        abort: "Abort",
        score: "Score",
        victory: "Mission Complete!",
        returnBase: "Base",
        playAgain: "Replay",
        loading: "Consulting Mission Control...",
        statusOnline: "Online",
        statusOffline: "Offline",
        statusChecking: "...",
        topicTitles: {
            ADDITION: "How Many Astroids Incoming?",
            SUBTRACTION: "How Many Astroids Left?",
            MULTIPLICATION: "Multiplication Moon",
            DIVISION: "Division Deep Space",
            GEOMETRY: "Geometry Galaxy",
            ADVENTURE: "Mission Impossible",
            TRICKS: "Magic Trick",
            CARDS: "Card Duel"
        },
        showHint: "Show Hint",
        strategicAdvice: "Strategic Advice",
        niceTry: "Nice try! The answer was"
    },
    TR: {
        title: "UZAY MACERASI",
        subtitle: "Görevi Seç",
        poweredBy: "Artisos Sunar",
        abort: "İptal",
        score: "Puan",
        victory: "Görev Tamamlandı!",
        returnBase: "Üs",
        playAgain: "Tekrar",
        loading: "Görev Kontrol Bekleniyor...",
        statusOnline: "Çevrimiçi",
        statusOffline: "Çevrimdışı",
        statusChecking: "...",
        topicTitles: {
            ADDITION: "Kaç Astroid Geliyor?",
            SUBTRACTION: "Kaç Astroid Kaldı?",
            MULTIPLICATION: "Çarpa Çarpa",
            DIVISION: "Böl Gitsin",
            GEOMETRY: "Geometrik Galaksi",
            ADVENTURE: "İmkansız Görev",
            TRICKS: "Sihirli İşler",
            CARDS: "Kart Düellosu"
        },
        showHint: "İpucu Göster",
        strategicAdvice: "Stratejik Tavsiye",
        niceTry: "İyi deneme! Cevap şuydu:"
    }
};

// Simplified local drills for mobile demo
const generateLocalProblem = (topic: Topic, language: Language): MathProblem => {
    let question = "", ans = "", hint = "", explanation = "";
    let options = new Set<string>();
    const t = language === 'TR';

    // Helpers
    const r = (n: number) => Math.floor(Math.random() * n);
    const rRange = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    const shuffle = (array: string[]) => array.sort(() => Math.random() - 0.5);

    switch (topic) {
        case 'ADDITION': {
            // 40% Simple, 30% Missing Addend, 30% Three numbers
            const subType = Math.random();
            if (subType < 0.4) {
                // Simple: 15 + 7 = ?
                const a = rRange(5, 50);
                const b = rRange(5, 50);
                const sum = a + b;
                ans = sum.toString();
                question = `${a} + ${b} = ?`;
                explanation = t ? `${a} artı ${b}, ${sum} eder.` : `${a} plus ${b} makes ${sum}.`;
                hint = t ? "Birlikleri ve onlukları topla." : "Add ones and tens.";
            } else if (subType < 0.7) {
                // Missing Addend: 12 + ? = 20
                const a = rRange(5, 20);
                const b = rRange(5, 20);
                const sum = a + b;
                ans = b.toString();
                question = `${a} + ? = ${sum}`;
                explanation = t ? `${sum} eksi ${a}, ${b} eder.` : `${sum} minus ${a} is ${b}.`;
                hint = t ? "Toplamdan verilen sayıyı çıkar." : "Subtract the number you have from the total.";
            } else {
                // Three numbers: 3 + 4 + 5 = ?
                const a = rRange(2, 9);
                const b = rRange(2, 9);
                const c = rRange(2, 9);
                const sum = a + b + c;
                ans = sum.toString();
                question = `${a} + ${b} + ${c} = ?`;
                explanation = t ? `Adım adım topla: ${a}+${b}=${a + b}, sonra ${c} ekle.` : `Add step by step: ${a}+${b}=${a + b}, then add ${c}.`;
                hint = t ? "İlk iki sayıyı topla, sonra üçüncüyü ekle." : "Add the first two, then add the third.";
            }
            break;
        }

        case 'SUBTRACTION': {
            // 50% Simple, 50% Missing Subtrahend
            const subType = Math.random();
            if (subType < 0.5) {
                // Simple: 25 - 10 = ?
                const a = rRange(20, 99);
                const b = rRange(5, a - 5);
                const diff = a - b;
                ans = diff.toString();
                question = `${a} - ${b} = ?`;
                explanation = t ? `${a}'dan ${b} çıkarsa ${diff} kalır.` : `Taking ${b} from ${a} leaves ${diff}.`;
                hint = t ? "Geriye doğru say." : "Count backwards.";
            } else {
                // Missing Subtrahend: 20 - ? = 15
                const a = rRange(20, 50);
                const b = rRange(5, 15); // This is the answer
                const result = a - b;
                ans = b.toString();
                question = `${a} - ? = ${result}`;
                explanation = t ? `${a} ile ${result} arasındaki fark ${b}.` : `The difference is ${b}.`;
                hint = t ? `${a}'dan ne çıkarırsan ${result} kalır?` : `What minus ${a} equals ${result}?`;
            }
            break;
        }

        case 'MULTIPLICATION': {
            // 50% Simple, 30% Missing Factor, 20% Squares
            const subType = Math.random();
            if (subType < 0.5) {
                const a = rRange(2, 10);
                const b = rRange(2, 10);
                ans = (a * b).toString();
                question = `${a} × ${b} = ?`;
                explanation = t ? `${a} kere ${b}, ${ans} eder.` : `${a} times ${b} is ${ans}.`;
                hint = t ? "Tekrarlı toplama yapabilirsin." : "Use repeated addition.";
            } else if (subType < 0.8) {
                // Missing Factor: ? x 5 = 30
                const a = rRange(2, 10); // answer
                const b = rRange(2, 10);
                const prod = a * b;
                ans = a.toString();
                question = `? × ${b} = ${prod}`;
                explanation = t ? `${prod} bölü ${b}, ${a} eder.` : `${prod} divided by ${b} is ${a}.`;
                hint = t ? `${b} ile neyi çarparsan ${prod} eder?` : `What times ${b} equals ${prod}?`;
            } else {
                // Squares: 6 x 6
                const a = rRange(2, 10);
                ans = (a * a).toString();
                question = `${a} × ${a} = ?`;
                explanation = t ? `Bu bir kare sayı! ${a} x ${a} = ${ans}.` : `It's a square number! ${a} x ${a} = ${ans}.`;
                hint = t ? `${a}'yı kendisiyle çarp.` : `Multiply ${a} by itself.`;
            }
            break;
        }

        case 'DIVISION': {
            // 60% Simple Division, 40% Missing Dividend
            const subType = Math.random();
            if (subType < 0.6) {
                const b = rRange(2, 9);
                const res = rRange(2, 10);
                const a = b * res;
                ans = res.toString();
                question = `${a} ÷ ${b} = ?`;
                explanation = t ? `${a} içinde ${res} tane ${b} vardır.` : `${b} goes into ${a}, ${res} times.`;
                hint = t ? "Çarpım tablosunu tersinden düşün." : "Think of multiplication in reverse.";
            } else {
                // ? / 4 = 5
                const b = rRange(2, 9);
                const res = rRange(2, 10);
                const a = b * res; // Answer
                ans = a.toString();
                question = `? ÷ ${b} = ${res}`;
                explanation = t ? `${res} çarpı ${b}, ${a} eder.` : `${res} times ${b} is ${a}.`;
                hint = t ? "Bölünen sayıyı bulmak için çarp." : "Multiply to find the missing number.";
            }
            break;
        }

        case 'GEOMETRY': {
            const shapes = [
                { name: t ? "Üçgen" : "Triangle", sides: 3, corners: 3 },
                { name: t ? "Kare" : "Square", sides: 4, corners: 4 },
                { name: t ? "Beşgen" : "Pentagon", sides: 5, corners: 5 },
                { name: t ? "Altıgen" : "Hexagon", sides: 6, corners: 6 },
                { name: t ? "Sekizgen" : "Octagon", sides: 8, corners: 8 },
                { name: t ? "Daire" : "Circle", sides: 0, corners: 0 }
            ];
            const shape = shapes[Math.floor(Math.random() * shapes.length)];
            const qType = Math.random();

            if (qType < 0.4 && shape.sides > 0) {
                // How many sides?
                question = t ? `Bir ${shape.name} kaç kenarlıdır?` : `How many sides does a ${shape.name} have?`;
                ans = shape.sides.toString();
                hint = t ? "Düz çizgileri say!" : "Count the straight lines!";
                explanation = t ? `${shape.name} ${shape.sides} kenarlıdır.` : `A ${shape.name} has ${shape.sides} sides.`;
            } else if (qType < 0.7 && shape.sides > 0) {
                // How many corners?
                question = t ? `Bir ${shape.name} kaç köşelidir?` : `How many corners does a ${shape.name} have?`;
                ans = shape.corners.toString();
                hint = t ? "Sivri uçları say!" : "Count the pointy bits!";
                explanation = t ? `${shape.name} ${shape.corners} köşelidir.` : `A ${shape.name} has ${shape.corners} corners.`;
            } else {
                // Identify shape
                const feat = shape.sides === 0
                    ? (t ? "köşesi yoktur" : "no corners")
                    : (t ? shape.sides + " kenarı vardır" : shape.sides + ' sides');

                question = t ? `Hangi şeklin ${feat}?` : `Which shape has ${feat}?`;
                ans = shape.name;
                hint = t ? "Şeklin görünüşünü düşün." : "Think about the shape's appearance.";
                explanation = t ? `Doğru! ${shape.name} tarife uyuyor.` : `Correct! The ${shape.name} fits the description.`;

                // Generate options specifically for shape names
                const dists = shuffle(shapes.filter(s => s.name !== shape.name).map(s => s.name)).slice(0, 3);
                options = new Set([ans, ...dists]);
            }
            break;
        }
        default:
            ans = "0";
    }

    // Generate numeric options if not already set (Geometry sets its own)
    if (options.size === 0) {
        options.add(ans);
        const numAns = parseInt(ans);
        while (options.size < 4) {
            const offset = Math.floor(Math.random() * 10) - 5;
            const fake = numAns + offset;
            if (fake >= 0 && fake !== numAns) options.add(fake.toString());
        }
    }

    return {
        question,
        type: 'multiple-choice',
        options: shuffle(Array.from(options)),
        correctAnswer: ans,
        hint: hint || (t ? "Dikkatli düşün." : "Think carefully."),
        explanation: explanation || (t ? `Cevap: ${ans}` : `Answer: ${ans}`)
    };
};

export default function Index() {
    const [gameState, setGameState] = useState<GameState>('MENU');
    const [currentTopic, setCurrentTopic] = useState<Topic>('ADDITION');
    const [problems, setProblems] = useState<MathProblem[]>([]);
    const [currentProblemIndex, setCurrentProblemIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [feedback, setFeedback] = useState<'IDLE' | 'CORRECT' | 'WRONG'>('IDLE');
    const [showHint, setShowHint] = useState(false);
    const [language, setLanguage] = useState<Language>('EN');
    const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
    const [showSpaceShooter, setShowSpaceShooter] = useState(false);
    const [showSpaceRacer, setShowSpaceRacer] = useState(false);
    const [showGravityJumper, setShowGravityJumper] = useState(false);

    const text = TEXTS[language];

    useEffect(() => {
        checkStatus(false);
    }, []);

    useEffect(() => {
        setShowHint(false);
    }, [currentProblemIndex]);

    const checkStatus = async (showError = true) => {
        setApiStatus('checking');
        try {
            const isOnline = await checkSystemStatus();
            setApiStatus(isOnline ? 'online' : 'offline');
            if (!isOnline && showError) {
                Alert.alert("Connection Failed", "Could not reach the AI Server. Please check your config.ts and internet connection.");
            } else if (isOnline && showError) {
                Alert.alert("System Online", "AI Connection Established Successfully.");
            }
        } catch (e: any) {
            setApiStatus('offline');
            if (showError) {
                Alert.alert("Connection Error", e.message || "Unknown error occurred");
            }
        }
    };

    const startDrill = (topic: Topic) => {
        setCurrentTopic(topic);
        setGameState('PLAYING');
        setScore(0);
        setCurrentProblemIndex(0);
        setFeedback('IDLE');
        setProblems(Array(5).fill(null).map(() => generateLocalProblem(topic, language)));
    };

    const startAiMission = async (topic: Topic, generator: any) => {
        setCurrentTopic(topic);
        setGameState('LOADING');
        setFeedback('IDLE');
        try {
            const res = await generator(language);
            if (res && res.length > 0) {
                setProblems(res);
                setScore(0);
                setCurrentProblemIndex(0);
                setGameState('PLAYING');
            } else {
                throw new Error("Empty response from AI");
            }
        } catch (e: any) {
            console.log(e);
            Alert.alert("AI Error", "Mission Control unavailable. Switching to Manual Mode. \n\n" + (e.message || ""));
            setGameState('MENU');
        }
    };

    const handleAnswer = (answer: string) => {
        if (feedback !== 'IDLE') return;
        const correct = problems[currentProblemIndex].correctAnswer === answer;
        if (correct) {
            setScore(s => s + 10);
            setFeedback('CORRECT');
        } else {
            setFeedback('WRONG');
        }

        setTimeout(() => {
            if (currentProblemIndex < problems.length - 1) {
                setCurrentProblemIndex(prev => prev + 1);
                setFeedback('IDLE');
            } else {
                setGameState('VICTORY');
            }
        }, 1500);
    };

    // --- RENDERERS ---

    // Show Space Shooter if activated
    if (showSpaceShooter) {
        return <SpaceShooter onClose={() => setShowSpaceShooter(false)} />;
    }

    // Show Space Racer if activated
    if (showSpaceRacer) {
        return <SpaceRacer onClose={() => setShowSpaceRacer(false)} />;
    }

    // Show Gravity Jumper if activated
    if (showGravityJumper) {
        return <GravityJumper onClose={() => setShowGravityJumper(false)} />;
    }

    if (gameState === 'MENU') {
        return (
            <View className="flex-1 items-center justify-center p-4 pt-12">
                <StarBackground />
                <View className="w-full flex-row justify-between mb-8">
                    <Pressable onPress={() => checkStatus(true)} className={`px-3 py-1 rounded-full border ${apiStatus === 'online' ? 'border-green-500 bg-green-900/20' : 'border-red-500 bg-red-900/20'}`}>
                        <Text className={apiStatus === 'online' ? 'text-green-400 font-bold' : 'text-red-400 font-bold'}>
                            {apiStatus === 'online' ? text.statusOnline : text.statusOffline}
                        </Text>
                    </Pressable>
                    <Pressable onPress={() => setLanguage(l => l === 'EN' ? 'TR' : 'EN')} className="px-3 py-1 rounded-full border border-slate-600 bg-slate-800">
                        <Text className="text-slate-200 font-bold">{language}</Text>
                    </Pressable>
                </View>

                <Text className="text-4xl font-extrabold text-white text-center mb-2 tracking-tighter">{text.title}</Text>
                <Text className="text-blue-300 text-lg mb-8 text-center">{text.subtitle}</Text>

                <ScrollView className="w-full">
                    <MenuButton title={text.topicTitles.ADDITION} color="bg-indigo-600" onPress={() => startDrill('ADDITION')} />
                    <MenuButton title={text.topicTitles.SUBTRACTION} color="bg-rose-600" onPress={() => startDrill('SUBTRACTION')} />
                    <MenuButton title={text.topicTitles.MULTIPLICATION} color="bg-amber-600" onPress={() => startDrill('MULTIPLICATION')} />

                    <View className="h-4" />
                    <Text className="text-slate-500 font-bold text-xs uppercase tracking-widest text-center mb-2">AI MISSIONS</Text>

                    <MenuButton title={text.topicTitles.ADVENTURE} color="bg-purple-700" onPress={() => startAiMission('ADVENTURE', () => generateMathAdventure('Space', 8, language))} />
                    <MenuButton title={text.topicTitles.TRICKS} color="bg-fuchsia-700" onPress={() => startAiMission('TRICKS', generateMultiplicationTricks)} />
                    <MenuButton title={text.topicTitles.CARDS} color="bg-red-700" onPress={() => startAiMission('CARDS', generateCardBattleLevels)} />

                    <View className="h-4" />
                    <Text className="text-slate-500 font-bold text-xs uppercase tracking-widest text-center mb-2">BONUS GAME</Text>

                    <MenuButton title="🎮 Space Shooter" color="bg-cyan-600" onPress={() => setShowSpaceShooter(true)} />
                    <MenuButton title="🏎️ Space Racer" color="bg-orange-600" onPress={() => setShowSpaceRacer(true)} />
                    <MenuButton title="🚀 Gravity Jumper" color="bg-purple-600" onPress={() => setShowGravityJumper(true)} />
                </ScrollView>
            </View>
        );
    }

    if (gameState === 'LOADING') {
        return (
            <View className="flex-1 items-center justify-center">
                <StarBackground />
                <ActivityIndicator size="large" color="#a855f7" />
                <Text className="text-white mt-4 font-bold">{text.loading}</Text>
            </View>
        );
    }

    if (gameState === 'PLAYING' && problems.length > 0) {
        const problem = problems[currentProblemIndex];
        return (
            <View className="flex-1 p-4">
                <StarBackground />
                <View className="flex-row justify-between items-center mb-6 bg-slate-800 p-3 rounded-xl">
                    <Pressable onPress={() => setGameState('MENU')}>
                        <Text className="text-slate-400 font-bold">{text.abort}</Text>
                    </Pressable>
                    <Text className="text-yellow-400 font-bold text-xl">{score}</Text>
                    <Text className="text-slate-400 font-mono">{currentProblemIndex + 1}/{problems.length}</Text>
                </View>

                <View className="flex-1 justify-center">
                    <View className={`bg-slate-800 p-6 rounded-2xl mb-8 border-2 ${feedback === 'CORRECT' ? 'border-green-500' : feedback === 'WRONG' ? 'border-red-500' : 'border-slate-700'}`}>
                        <Text className="text-white text-2xl font-bold text-center leading-8">{problem.question}</Text>
                    </View>

                    {/* Hint UI */}
                    <View className="mb-6 items-center justify-center w-full">
                        {!showHint ? (
                            <Pressable
                                onPress={() => setShowHint(true)}
                                className="flex-row items-center gap-2 bg-yellow-900/30 px-6 py-2 rounded-full border border-yellow-700/30 active:bg-yellow-900/50"
                            >
                                <LightBulbIcon size={20} color="#fde047" />
                                <Text className="text-yellow-300 text-sm font-bold">{text.showHint}</Text>
                            </Pressable>
                        ) : (
                            <View className="bg-yellow-900/40 border border-yellow-700/50 p-4 rounded-xl w-full max-w-md">
                                <View className="flex-row items-center gap-2 mb-2 border-b border-yellow-700/30 pb-2">
                                    <LightBulbIcon size={16} color="#facc15" />
                                    <Text className="font-bold text-yellow-400 text-xs uppercase tracking-wider">{text.strategicAdvice}</Text>
                                </View>
                                <Text className="text-yellow-100 font-mono leading-relaxed opacity-90">
                                    {problem.hint}
                                </Text>
                            </View>
                        )}
                    </View>

                    <View className="flex-row flex-wrap justify-between gap-y-4">
                        {problem.options?.map((opt, idx) => (
                            <Pressable
                                key={idx}
                                onPress={() => handleAnswer(opt)}
                                disabled={feedback !== 'IDLE'}
                                className={`w-[48%] py-6 rounded-xl items-center justify-center ${feedback === 'IDLE' ? 'bg-slate-700 active:bg-blue-600' :
                                    (feedback === 'CORRECT' && opt === problem.correctAnswer) ? 'bg-green-600' :
                                        (feedback === 'WRONG' && opt === problem.correctAnswer) ? 'bg-green-600/50' :
                                            'bg-slate-800 opacity-50'
                                    }`}
                            >
                                <Text className="text-white text-xl font-bold">{opt}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <Text className={`text-center mt-8 text-lg font-bold ${feedback === 'CORRECT' ? 'text-green-400' : 'text-red-400'} ${feedback === 'IDLE' ? 'opacity-0' : 'opacity-100'}`}>
                        {feedback === 'CORRECT' ? "Correct!" : `${text.niceTry} ${problem.correctAnswer}`}
                    </Text>
                </View>
            </View>
        );
    }

    if (gameState === 'VICTORY') {
        return (
            <View className="flex-1 items-center justify-center p-6">
                <StarBackground />
                {showSpaceShooter ? (
                    <SpaceShooter onClose={() => setShowSpaceShooter(false)} />
                ) : (
                    <>
                        <Text className="text-5xl font-extrabold text-yellow-400 mb-2">★</Text>
                        <Text className="text-3xl font-bold text-white mb-2">{text.victory}</Text>
                        <Text className="text-xl text-blue-200 mb-8">{text.score}: {score}</Text>
                        <Pressable className="bg-purple-600 px-8 py-4 rounded-xl mb-4 w-full items-center border-2 border-purple-400" onPress={() => setShowSpaceShooter(true)}>
                            <Text className="text-white font-bold text-lg">🎮 Play Bonus Game</Text>
                        </Pressable>
                        <Pressable className="bg-indigo-600 px-8 py-4 rounded-xl mb-4 w-full items-center" onPress={() => setGameState('MENU')}>
                            <Text className="text-white font-bold text-lg">{text.returnBase}</Text>
                        </Pressable>
                    </>
                )}
            </View>
        );
    }

    return (
        <View className="flex-1">
            <StarBackground />
        </View>
    );
}

const MenuButton = ({ title, color, onPress }: { title: string, color: string, onPress: () => void }) => (
    <Pressable onPress={onPress} className={`${color} p-5 rounded-xl flex-row items-center justify-between active:opacity-90 mb-3`}>
        <Text className="text-white text-lg font-bold">{title}</Text>
        <Text className="text-white/50 text-xl">➜</Text>
    </Pressable>
);