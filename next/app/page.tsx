'use client';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect } from 'react';
import { RocketLaunchIcon, SparklesIcon, AcademicCapIcon, StarIcon, TrophyIcon, ArrowPathIcon, LightBulbIcon, RectangleStackIcon, FireIcon, LanguageIcon, SignalIcon, SignalSlashIcon } from '@heroicons/react/24/solid';
import { generateMathAdventure, generateMultiplicationTricks, generateCardBattleLevels, checkSystemStatus, MathProblem } from '../services/AiApi';
import { SpaceShooter } from '../components/SpaceShooter';
import { SpaceRacer } from '../components/SpaceRacer';
import { GravityJumper } from '../components/GravityJumper';
import StarBackground from '../components/StarBackground';

// --- Game Types ---
type GameState = 'MENU' | 'PLAYING' | 'LOADING' | 'VICTORY';
type Topic = 'ADDITION' | 'SUBTRACTION' | 'MULTIPLICATION' | 'DIVISION' | 'GEOMETRY' | 'ADVENTURE' | 'TRICKS' | 'CARDS';
type Language = 'EN' | 'TR';

// --- Localizations ---
const TEXTS = {
  EN: {
    title: "SPACE QUEST",
    subtitle: "Select Your Mission, Cadet!",
    abort: "Abort Mission",
    score: "Score",
    victory: "Mission Complete!",
    finalScore: "Final Score",
    returnBase: "Return to Base",
    playAgain: "Play Again",
    loading: "Consulting Mission Control",
    gatheringMagic: "Gathering Magic Spells...",
    shuffling: "Shuffling Deck...",
    preparing: "Preparing Launch...",
    showHint: "Show Hint",
    strategicAdvice: "Strategic Advice",
    excellent: "Excellent!",
    niceTry: "Nice try! The answer was",
    qPrefix: "Q",
    actionPhase: "Action Phase",
    level: "LVL",
    statusOnline: "System Online",
    statusOffline: "System Offline",
    statusChecking: "Checking Uplink...",
    topicTitles: {
      ADDITION: "How Many Asteroids Incoming?",
      SUBTRACTION: "How Many Asteroids Left?",
      MULTIPLICATION: "Multiplication Moon",
      DIVISION: "Division Deep Space",
      GEOMETRY: "Geometry Galaxy",
      ADVENTURE: "Mission Impossible",
      TRICKS: "Magic Trick",
      CARDS: "Card Duel"
    },
    topicDescs: {
      ADVENTURE: "New Story Every Time",
      TRICKS: "Learn Memory Tricks",
      CARDS: "Battle with Math"
    }
  },
  TR: {
    title: "UZAY MACERASI",
    subtitle: "Görevini Seç, Çaylak!",
    abort: "Görevi İptal Et",
    score: "Puan",
    victory: "Görev Tamamlandı!",
    finalScore: "Son Puan",
    returnBase: "Üsse Dön",
    playAgain: "Tekrar Oyna",
    loading: "Görev Kontrol Merkezine Danışılıyor",
    gatheringMagic: "Büyüler Toplanıyor...",
    shuffling: "Deste Karıştırılıyor...",
    preparing: "Fırlatmaya Hazırlanıyor...",
    showHint: "İpucu Göster",
    strategicAdvice: "Stratejik Tavsiye",
    excellent: "Mükemmel!",
    niceTry: "İyi deneme! Cevap şuydu:",
    qPrefix: "S",
    actionPhase: "Eylem Aşaması",
    level: "SEVİYE",
    statusOnline: "Sistem Çevrimiçi",
    statusOffline: "Sistem Çevrimdışı",
    statusChecking: "Bağlantı Kontrol...",
    topicTitles: {
      ADDITION: "Kaç Asteroit Geliyor?",
      SUBTRACTION: "Kaç Asteroit Kaldı?",
      MULTIPLICATION: "Çarpa Çarpa",
      DIVISION: "Böl Gitsin",
      GEOMETRY: "Geometrik Galaksi",
      ADVENTURE: "İmkansız Görev",
      TRICKS: "Sihirli İşler",
      CARDS: "Kart Düellosu"
    },
    topicDescs: {
      ADVENTURE: "Her Seferinde Yeni Hikaye",
      TRICKS: "Hafıza Teknikleri Öğren",
      CARDS: "Matematik ile Savaş"
    }
  }
};

// --- Local Math Engine for Fast Standard Drills ---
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

export default function Home() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [currentTopic, setCurrentTopic] = useState<Topic>('ADDITION');
  const [problems, setProblems] = useState<MathProblem[]>([]);
  const [currentProblemIndex, setCurrentProblemIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<'IDLE' | 'CORRECT' | 'WRONG'>('IDLE');
  const [showHint, setShowHint] = useState(false);
  const [language, setLanguage] = useState<Language>('EN');
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [showSpaceShooter, setShowSpaceShooter] = useState(false);
  const [showSpaceRacer, setShowSpaceRacer] = useState(false);
  const [showGravityJumper, setShowGravityJumper] = useState(false);

  const text = TEXTS[language];

  // Helper to run status check
  const checkStatus = async () => {
    setApiStatus('checking');
    const isOnline = await checkSystemStatus();
    setApiStatus(isOnline ? 'online' : 'offline');
  };

  // Check API Status on Mount
  useEffect(() => {
    checkStatus();
  }, []);

  // Reset hint when problem changes
  useEffect(() => {
    setShowHint(false);
  }, [currentProblemIndex]);

  // Load standard drill
  const startDrill = (topic: Topic) => {
    setCurrentTopic(topic);
    setGameState('PLAYING');
    setScore(0);
    setStreak(0);
    setCurrentProblemIndex(0);
    setFeedback('IDLE');

    // Generate 6 challenging problems
    const drills = Array(6).fill(null).map(() => generateLocalProblem(topic, language));
    setProblems(drills);
  };

  // Load AI Adventure
  const startAdventure = async () => {
    setCurrentTopic('ADVENTURE');
    setGameState('LOADING');
    setScore(0);
    setStreak(0);
    setCurrentProblemIndex(0);
    setFeedback('IDLE'); // RESET FEEDBACK to prevent previous state leaking

    try {
      const aiProblems = await generateMathAdventure("Space Mission", 8, language);
      setProblems(aiProblems);
      setGameState('PLAYING');
    } catch (e) {
      alert("Mission Control unavailable. Switching to manual override.");
      startDrill('ADDITION');
    }
  };

  // Load Multiplication Tricks
  const startTricks = async () => {
    setCurrentTopic('TRICKS');
    setGameState('LOADING');
    setScore(0);
    setStreak(0);
    setCurrentProblemIndex(0);
    setFeedback('IDLE'); // RESET FEEDBACK

    try {
      const tricks = await generateMultiplicationTricks(language);
      setProblems(tricks);
      setGameState('PLAYING');
    } catch (e) {
      alert("Magic Academy closed. Switching to standard math.");
      startDrill('MULTIPLICATION');
    }
  };

  // Load Card Battle
  const startCards = async () => {
    setCurrentTopic('CARDS');
    setGameState('LOADING');
    setScore(0);
    setStreak(0);
    setCurrentProblemIndex(0);
    setFeedback('IDLE'); // RESET FEEDBACK

    try {
      const cards = await generateCardBattleLevels(language);
      setProblems(cards);
      setGameState('PLAYING');
    } catch (e) {
      alert("Deck unavailable. Switching to standard math.");
      startDrill('MULTIPLICATION');
    }
  };

  const handleAnswer = (answer: string) => {
    if (feedback !== 'IDLE') return;

    const correct = problems[currentProblemIndex].correctAnswer === answer;

    if (correct) {
      setScore(s => s + 10 + (streak * 2));
      setStreak(s => s + 1);
      setFeedback('CORRECT');
      playAudio('correct');
    } else {
      setStreak(0);
      setFeedback('WRONG');
      playAudio('wrong');
    }

    // Delay next question
    setTimeout(() => {
      if (currentProblemIndex < problems.length - 1) {
        setCurrentProblemIndex(prev => prev + 1);
        setFeedback('IDLE');
      } else {
        setGameState('VICTORY');
      }
    }, 2000);
  };

  // Simple audio synth for feedback
  const playAudio = (type: 'correct' | 'wrong') => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(100, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white font-sans selection:bg-purple-500 overflow-hidden relative">
      {/* Space Shooter Game */}
      {showSpaceShooter && (
        <SpaceShooter onClose={() => setShowSpaceShooter(false)} />
      )}
      {showSpaceRacer && (
        <SpaceRacer onClose={() => setShowSpaceRacer(false)} />
      )}
      {showGravityJumper && (
        <GravityJumper onClose={() => setShowGravityJumper(false)} />
      )}

      {/* Background Effects */}
      <StarBackground />

      {/* --- MENU SCREEN --- */}
      {gameState === 'MENU' && (
        <div id="menu-screen" className="relative z-10 container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-screen">

          {/* Top Bar (Language + Status) */}
          <div className="absolute top-4 w-full px-4 flex justify-between items-start sm:items-center max-w-6xl">
            {/* API Status Indicator */}
            <button
              onClick={checkStatus}
              disabled={apiStatus === 'checking'}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md transition-colors ${apiStatus === 'online' ? 'bg-green-500/10 border-green-500/30 text-green-400' :
                apiStatus === 'offline' ? 'bg-red-500/10 border-red-500/30 text-red-400 cursor-pointer hover:bg-red-500/20' :
                  'bg-zinc-800/50 border-zinc-700 text-zinc-400'
                }`}>
              {apiStatus === 'online' ? <SignalIcon className="w-4 h-4" /> :
                apiStatus === 'offline' ? <SignalSlashIcon className="w-4 h-4" /> :
                  <ArrowPathIcon className="w-4 h-4 animate-spin" />}

              <span className="text-xs font-bold uppercase tracking-wide">
                {apiStatus === 'online' ? text.statusOnline :
                  apiStatus === 'offline' ? text.statusOffline :
                    text.statusChecking}
              </span>
            </button>

            {/* Language Switcher */}
            <button
              onClick={() => setLanguage(l => l === 'EN' ? 'TR' : 'EN')}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-full border border-slate-600 transition-colors"
            >
              <LanguageIcon className="w-5 h-5 text-zinc-300" />
              <span className="font-bold text-sm text-zinc-200">{language === 'EN' ? 'English' : 'Türkçe'}</span>
            </button>

          </div>

          <div className="text-center mb-12 animate-float">
            <h1 className="text-5xl md:text-7xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 mb-4 drop-shadow-lg">
              {text.title}
            </h1>
            <p className="text-blue-200 text-xl font-medium tracking-wide mb-4">
              {text.subtitle}
            </p>
          </div>

          <div className="flex flex-col gap-12 w-full max-w-6xl">
            {/* Section 1: Cadet Training (Math Topics) */}
            <div className="w-full">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent"></div>
                <h2 className="text-xl font-bold text-slate-400 uppercase tracking-widest">Cadet Training</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent"></div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <TopicCard
                  title={text.topicTitles.ADDITION}
                  icon={<SparklesIcon className="w-8 h-8 text-yellow-400" />}
                  color="bg-indigo-600 hover:bg-indigo-500"
                  onClick={() => startDrill('ADDITION')}
                />
                <TopicCard
                  title={text.topicTitles.SUBTRACTION}
                  icon={<ArrowPathIcon className="w-8 h-8 text-red-400" />}
                  color="bg-rose-600 hover:bg-rose-500"
                  onClick={() => startDrill('SUBTRACTION')}
                />
                <TopicCard
                  title={text.topicTitles.MULTIPLICATION}
                  icon={<StarIcon className="w-8 h-8 text-orange-400" />}
                  color="bg-amber-600 hover:bg-amber-500"
                  onClick={() => startDrill('MULTIPLICATION')}
                />
                <TopicCard
                  title={text.topicTitles.DIVISION}
                  icon={<RocketLaunchIcon className="w-8 h-8 text-blue-400" />}
                  color="bg-sky-600 hover:bg-sky-500"
                  onClick={() => startDrill('DIVISION')}
                />
                <TopicCard
                  title={text.topicTitles.GEOMETRY}
                  icon={<AcademicCapIcon className="w-8 h-8 text-green-400" />}
                  color="bg-emerald-600 hover:bg-emerald-500"
                  onClick={() => startDrill('GEOMETRY')}
                />
                <TopicCard
                  title={text.topicTitles.ADVENTURE}
                  icon={<SparklesIcon className="w-8 h-8 text-purple-200 animate-pulse" />}
                  color="bg-purple-700 hover:bg-purple-600 border-2 border-purple-400"
                  onClick={startAdventure}
                  description={text.topicDescs.ADVENTURE}
                />
                <TopicCard
                  title={text.topicTitles.TRICKS}
                  icon={<LightBulbIcon className="w-8 h-8 text-yellow-200" />}
                  color="bg-fuchsia-700 hover:bg-fuchsia-600 border-2 border-fuchsia-400"
                  onClick={startTricks}
                  description={text.topicDescs.TRICKS}
                />
                <TopicCard
                  title={text.topicTitles.CARDS}
                  icon={<RectangleStackIcon className="w-8 h-8 text-red-200" />}
                  color="bg-red-700 hover:bg-red-600 border-2 border-red-400"
                  onClick={startCards}
                  description={text.topicDescs.CARDS}
                />
              </div>
            </div>

            {/* Section 2: Special Operations (Bonus Games) */}
            <div className="w-full">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent"></div>
                <h2 className="text-xl font-bold text-slate-400 uppercase tracking-widest">Special Operations</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <TopicCard
                  title="🎮 Space Shooter"
                  icon={<RocketLaunchIcon className="w-8 h-8 text-cyan-200" />}
                  color="bg-cyan-600 hover:bg-cyan-500 border-2 border-cyan-400"
                  onClick={() => setShowSpaceShooter(true)}
                  description="Test Your Reflexes"
                />
                <TopicCard
                  title="🏎️ Space Racer"
                  icon={<FireIcon className="w-8 h-8 text-orange-200" />}
                  color="bg-orange-600 hover:bg-orange-500 border-2 border-orange-400"
                  onClick={() => setShowSpaceRacer(true)}
                  description="Cosmic Circuit"
                />
                <TopicCard
                  title="🚀 Gravity Jumper"
                  icon={<TrophyIcon className="w-8 h-8 text-purple-200" />}
                  color="bg-purple-600 hover:bg-purple-500 border-2 border-purple-400"
                  onClick={() => setShowGravityJumper(true)}
                  description="Jump to the Stars"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- LOADING SCREEN --- */}
      {gameState === 'LOADING' && (
        <div id="loading-screen" className="relative z-10 flex flex-col items-center justify-center min-h-screen">
          {currentTopic === 'TRICKS' ? (
            <LightBulbIcon className="w-20 h-20 text-yellow-400 animate-pulse mb-6" />
          ) : currentTopic === 'CARDS' ? (
            <RectangleStackIcon className="w-20 h-20 text-red-400 animate-bounce mb-6" />
          ) : (
            <RocketLaunchIcon className="w-20 h-20 text-orange-500 animate-bounce mb-6" />
          )}
          <h2 className="text-2xl font-bold text-white mb-2">
            {currentTopic === 'TRICKS' ? text.gatheringMagic :
              currentTopic === 'CARDS' ? text.shuffling : text.preparing}
          </h2>
          <p className="text-zinc-400">{text.loading}</p>
        </div>
      )}

      {/* --- PLAYING SCREEN --- */}
      {gameState === 'PLAYING' && problems.length > 0 && (
        <div id="playing-screen" className="relative z-10 container mx-auto px-4 py-8 flex flex-col items-center min-h-screen max-w-3xl">
          {/* Header */}
          <div className="w-full flex justify-between items-center mb-8 glass-panel p-4 rounded-2xl">
            <button onClick={() => setGameState('MENU')} className="text-zinc-400 hover:text-white font-bold text-sm uppercase tracking-wider">
              {text.abort}
            </button>
            <div className="flex items-center gap-2">
              <StarIcon className="w-5 h-5 text-yellow-400" />
              <span className="font-mono text-xl text-yellow-400">{score}</span>
            </div>
            <div className="text-zinc-400 font-mono">
              {text.qPrefix}: {currentProblemIndex + 1}/{problems.length}
            </div>
          </div>

          {/* Problem Card */}
          <div className="w-full flex-1 flex flex-col justify-center">
            <div className={`
                glass-panel p-8 md:p-12 rounded-3xl w-full text-center transition-all duration-500 flex flex-col items-center
                ${feedback === 'CORRECT' ? 'border-green-500 shadow-[0_0_50px_rgba(34,197,94,0.3)]' : ''}
                ${feedback === 'WRONG' ? 'border-red-500 shadow-[0_0_50px_rgba(239,68,68,0.3)]' : ''}
            `}>

              {currentTopic === 'CARDS' ? (
                /* Card Duel Specific UI */
                <div className="relative group w-full max-w-sm mx-auto mb-8 perspective-1000">
                  <div className="relative bg-gradient-to-b from-slate-800 to-slate-900 border-[6px] border-amber-600/80 rounded-2xl p-6 shadow-2xl flex flex-col items-center text-center">
                    {/* Card Header */}
                    <div className="w-full flex justify-between items-center mb-4 border-b border-amber-600/30 pb-2">
                      <div className="flex items-center space-x-1">
                        <span className="w-2 h-2 rounded-full bg-red-500"></span>
                        <span className="text-[10px] font-bold text-amber-500 tracking-widest uppercase">{text.actionPhase}</span>
                      </div>
                      <div className="bg-amber-600 text-black text-xs font-bold px-2 py-0.5 rounded">{text.level} {currentProblemIndex + 1}</div>
                    </div>

                    {/* Card Art Area */}
                    <div className="w-full h-32 bg-black/40 rounded-lg mb-4 border border-amber-600/20 flex items-center justify-center relative overflow-hidden">
                      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30"></div>
                      <FireIcon className="w-16 h-16 text-amber-500/80 drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]" />
                    </div>

                    {/* Question Text */}
                    <div className="w-full bg-amber-900/20 p-4 rounded-lg border border-amber-600/30">
                      <p className="text-amber-100 text-lg md:text-xl font-bold font-serif leading-relaxed">
                        {problems[currentProblemIndex].question}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Standard Question UI */
                <h2 className="text-3xl md:text-5xl font-bold mb-6 leading-tight">
                  {problems[currentProblemIndex].question}
                </h2>
              )}

              {/* Hint UI */}
              <div className="mb-8 min-h-[3rem] flex items-center justify-center w-full">
                {!showHint ? (
                  <button
                    onClick={() => setShowHint(true)}
                    className="flex items-center gap-2 text-yellow-300 hover:text-yellow-200 text-sm font-bold bg-yellow-900/30 px-6 py-2 rounded-full hover:bg-yellow-900/50 transition-colors border border-yellow-700/30"
                  >
                    <LightBulbIcon className="w-5 h-5" />
                    <span>{text.showHint}</span>
                  </button>
                ) : (
                  <div className="bg-yellow-900/40 border border-yellow-700/50 p-4 rounded-xl text-yellow-100 text-sm md:text-base animate-in fade-in slide-in-from-top-2 text-left w-full max-w-md">
                    <div className="flex items-center gap-2 mb-2 border-b border-yellow-700/30 pb-2">
                      <LightBulbIcon className="w-4 h-4 text-yellow-400" />
                      <span className="font-bold text-yellow-400 tracking-wider text-xs uppercase">{text.strategicAdvice}</span>
                    </div>
                    <div className="font-mono whitespace-pre-wrap leading-relaxed opacity-90">
                      {problems[currentProblemIndex].hint}
                    </div>
                  </div>
                )}
              </div>

              {/* Options Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                {problems[currentProblemIndex].options?.map((option, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(option)}
                    disabled={feedback !== 'IDLE'}
                    className={`
                      p-6 rounded-xl text-2xl font-bold transition-all transform
                      ${feedback === 'IDLE'
                        ? 'bg-slate-700/50 hover:bg-blue-600 hover:scale-[1.02] border border-slate-600'
                        : ''}
                      ${feedback === 'CORRECT' && option === problems[currentProblemIndex].correctAnswer
                        ? 'bg-green-600 border-green-400 scale-105 shadow-lg'
                        : ''}
                      ${feedback === 'WRONG' && option === problems[currentProblemIndex].correctAnswer
                        ? 'bg-green-600/50 border-green-400 opacity-70' // Show correct answer if wrong
                        : ''}
                      ${feedback === 'WRONG' && option !== problems[currentProblemIndex].correctAnswer
                        ? 'bg-red-900/50 border-red-800 opacity-50'
                        : ''}
                      ${feedback === 'CORRECT' && option !== problems[currentProblemIndex].correctAnswer
                        ? 'opacity-30'
                        : ''}
                    `}
                  >
                    {option}
                  </button>
                ))}
              </div>

              {/* Feedback Text */}
              <div className={`h-16 mt-8 flex items-center justify-center transition-opacity duration-300 ${feedback !== 'IDLE' ? 'opacity-100' : 'opacity-0'}`}>
                {feedback === 'CORRECT' && (
                  <div className="flex items-center gap-2 text-green-400 text-xl font-bold animate-bounce">
                    <SparklesIcon className="w-6 h-6" />
                    <span>{text.excellent} {problems[currentProblemIndex].explanation}</span>
                  </div>
                )}
                {feedback === 'WRONG' && (
                  <div className="flex items-center gap-2 text-red-400 text-xl font-bold">
                    <span>{text.niceTry} {problems[currentProblemIndex].correctAnswer}.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- VICTORY SCREEN --- */}
      {gameState === 'VICTORY' && (
        <div id="victory-screen" className="relative z-10 flex flex-col items-center justify-center min-h-screen text-center px-4">
          <TrophyIcon className="w-32 h-32 text-yellow-400 mb-6 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)] animate-bounce" />
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-4">{text.victory}</h2>
          <p className="text-2xl text-blue-200 mb-8">
            {text.finalScore}: <span className="text-yellow-400 font-bold">{score}</span>
          </p>

          <div className="flex flex-wrap gap-4 justify-center">
            <button
              onClick={() => setShowSpaceShooter(true)}
              className="px-8 py-4 bg-purple-600 hover:bg-purple-500 rounded-xl text-xl font-bold transition-all hover:scale-105 shadow-lg border-2 border-purple-400"
            >
              🎮 Play Bonus Game
            </button>
            <button
              onClick={() => setGameState('MENU')}
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xl font-bold transition-all hover:scale-105 shadow-lg"
            >
              {text.returnBase}
            </button>
            <button
              onClick={() => {
                if (currentTopic === 'ADVENTURE') startAdventure();
                else if (currentTopic === 'TRICKS') startTricks();
                else if (currentTopic === 'CARDS') startCards();
                else startDrill(currentTopic);
              }}
              className="px-8 py-4 bg-green-600 hover:bg-green-500 rounded-xl text-xl font-bold transition-all hover:scale-105 shadow-lg"
            >
              {text.playAgain}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const TopicCard = ({ title, icon, color, onClick, description }: { title: string, icon: React.ReactNode, color: string, onClick: () => void, description?: string }) => (
  <button
    onClick={onClick}
    className={`group relative overflow-hidden rounded-2xl p-6 text-left transition-all duration-300 hover:scale-[1.02] shadow-xl ${color}`}
  >
    <div className="relative z-10 flex flex-col h-full">
      <div className="mb-4 bg-white/20 w-fit p-3 rounded-xl backdrop-blur-sm">
        {icon}
      </div>
      <h3 className="text-2xl font-bold text-white mb-1">{title}</h3>
      {description && <p className="text-white/80 text-sm font-medium">{description}</p>}
      <div className="mt-auto pt-4 flex items-center text-white/90 text-sm font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
        Start Mission →
      </div>
    </div>

    {/* Decorative Circle */}
    <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:bg-white/20 transition-all"></div>
  </button>
);
