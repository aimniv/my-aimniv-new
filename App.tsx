
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Language, Announcement, Course, Project, BlogPost, Message, SocialPost, SocialPostType,
  SiteProfile, AcademicsInfo, CertificateItem, SkillsData, ContactInfo 
} from './types';
import { translations } from './translations';
import { 
  PROJECTS, SKILLS, BLOG_POSTS, CERTIFICATES, COURSES,
  INITIAL_PROFILE, INITIAL_ACADEMICS, INITIAL_CERTIFICATES, INITIAL_SKILLS, INITIAL_CONTACT 
} from './constants';
import { SocialFeed } from './SocialFeed';
import { fetchServerContent, saveServerContent, SiteContent } from './contentSync';
import { INITIAL_POSTS } from './mockPosts';
import { AdminPanel } from './AdminPanel';
import { Site } from './Site';
import { 
  Bug, Play, RotateCcw, ArrowLeft, ChevronRight, CheckCircle, Zap, Lightbulb, RefreshCw
} from 'lucide-react';

// Saved content may still point at the previous CV host.
const OLD_CV_URL = 'https://aimnux.netlify.app/aymen_ibrahim_hmood_cv.pdf';

// --- DATA SERVICE (LocalStorage) ---
const storage = {
  get: (key: string, initial: any) => {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : initial;
  },
  set: (key: string, value: any) => localStorage.setItem(key, JSON.stringify(value))
};

// --- ADMIN ROUTING / AUTH HELPERS ---
const isAdminPath = () => window.location.pathname.replace(/\/+$/, '') === '/admin';

// --- ENERGY FLOW GAME COMPONENT ---
type PieceType = 'straight' | 'bend' | 't-shape' | 'cross' | 'source' | 'bulb';
interface GridPiece {
  id: string;
  type: PieceType;
  rotation: number; // 0, 1, 2, 3 (90deg each)
  isPowered: boolean;
  x: number;
  y: number;
}

const EnergyGame: React.FC<{ t: any }> = ({ t }) => {
  const [grid, setGrid] = useState<GridPiece[]>([]);
  const [level, setLevel] = useState(1);
  const [isWon, setIsWon] = useState(false);

  // Difficulty parameters based on level
  const gridSize = useMemo(() => {
    if (level <= 3) return 3;
    if (level <= 7) return 4;
    if (level <= 15) return 5;
    return 6;
  }, [level]);

  const bulbCount = useMemo(() => {
    if (level <= 5) return 1;
    if (level <= 10) return 2;
    if (level <= 20) return 3;
    return 4;
  }, [level]);

  // Define piece connection points [top, right, bottom, left]
  const getConnectors = (type: PieceType, rotation: number) => {
    let base: boolean[] = [false, false, false, false];
    if (type === 'straight') base = [true, false, true, false];
    else if (type === 'bend') base = [true, true, false, false];
    else if (type === 't-shape') base = [true, true, false, true];
    else if (type === 'cross') base = [true, true, true, true];
    else if (type === 'source') base = [false, true, false, false];
    else if (type === 'bulb') base = [false, false, true, false];

    // Rotate the boolean array
    const rotated = [...base];
    for (let i = 0; i < rotation; i++) {
      const last = rotated.pop()!;
      rotated.unshift(last);
    }
    return rotated;
  };

  const initGrid = useCallback(() => {
    const newGrid: GridPiece[] = [];
    // More complex pieces appear as level increases
    const types: PieceType[] = ['straight', 'bend'];
    if (level > 4) types.push('t-shape');
    if (level > 10) types.push('cross');
    
    // Predetermined positions for source and bulbs to ensure solvability or logic
    const sourcePos = { x: 0, y: Math.floor(gridSize / 2) };
    const bulbPositions: {x: number, y: number}[] = [];
    
    // Generate bulbs at far edges
    while(bulbPositions.length < bulbCount) {
      const bx = gridSize - 1;
      const by = Math.floor(Math.random() * gridSize);
      if (!bulbPositions.some(p => p.x === bx && p.y === by)) {
        bulbPositions.push({ x: bx, y: by });
      }
    }
    
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        let type: PieceType = types[Math.floor(Math.random() * types.length)];
        
        if (x === sourcePos.x && y === sourcePos.y) {
          type = 'source';
        } else if (bulbPositions.some(p => p.x === x && p.y === y)) {
          type = 'bulb';
        }

        newGrid.push({
          id: `${x}-${y}`,
          type,
          rotation: Math.floor(Math.random() * 4),
          isPowered: false,
          x,
          y
        });
      }
    }
    setGrid(newGrid);
    setIsWon(false);
  }, [gridSize, bulbCount, level]);

  useEffect(() => {
    initGrid();
  }, [initGrid]);

  const checkConnectivity = useCallback(() => {
    const updatedGrid = grid.map(p => ({ ...p, isPowered: false }));
    const source = updatedGrid.find(p => p.type === 'source');
    if (!source) return;

    const queue = [source];
    source.isPowered = true;
    const visited = new Set([source.id]);

    while (queue.length > 0) {
      const current = queue.shift()!;
      const currentConnectors = getConnectors(current.type, current.rotation);

      const neighbors = [
        { dx: 0, dy: -1, side: 0, opp: 2 }, // Top
        { dx: 1, dy: 0, side: 1, opp: 3 },  // Right
        { dx: 0, dy: 1, side: 2, opp: 0 },  // Bottom
        { dx: -1, dy: 0, side: 3, opp: 1 }  // Left
      ];

      neighbors.forEach(({ dx, dy, side, opp }) => {
        if (!currentConnectors[side]) return;

        const nx = current.x + dx;
        const ny = current.y + dy;
        const neighbor = updatedGrid.find(p => p.x === nx && p.y === ny);

        if (neighbor && !visited.has(neighbor.id)) {
          const neighborConnectors = getConnectors(neighbor.type, neighbor.rotation);
          if (neighborConnectors[opp]) {
            neighbor.isPowered = true;
            visited.add(neighbor.id);
            queue.push(neighbor);
          }
        }
      });
    }

    setGrid(updatedGrid);

    const bulbs = updatedGrid.filter(p => p.type === 'bulb');
    if (bulbs.length > 0 && bulbs.every(b => b.isPowered)) {
      setIsWon(true);
    }
  }, [grid]);

  useEffect(() => {
    if (grid.length > 0) {
      checkConnectivity();
    }
  }, [grid.map(p => p.rotation).join(',')]);

  const rotatePiece = (id: string) => {
    if (isWon) return;
    setGrid(prev => prev.map(p => p.id === id ? { ...p, rotation: (p.rotation + 1) % 4 } : p));
  };

  const renderPiece = (piece: GridPiece) => {
    const isSource = piece.type === 'source';
    const isBulb = piece.type === 'bulb';
    const color = piece.isPowered ? 'stroke-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'stroke-zinc-700';
    
    return (
      <div 
        key={piece.id} 
        onClick={() => rotatePiece(piece.id)}
        className={`relative aspect-square cursor-pointer transition-all duration-300 flex items-center justify-center p-1.5 rounded-xl hover:bg-white/5`}
        style={{ transform: `rotate(${piece.rotation * 90}deg)` }}
      >
        <svg viewBox="0 0 100 100" className={`w-full h-full fill-none stroke-[8] stroke-round ${color}`}>
          {piece.type === 'straight' && <path d="M 50 0 L 50 100" />}
          {piece.type === 'bend' && <path d="M 50 0 Q 50 50 100 50" />}
          {piece.type === 't-shape' && <path d="M 50 0 L 50 50 M 0 50 L 100 50" />}
          {piece.type === 'cross' && <path d="M 50 0 L 50 100 M 0 50 L 100 50" />}
          {isSource && (
            <>
              <circle cx="50" cy="50" r="18" className={piece.isPowered ? 'fill-orange-500 stroke-none' : 'fill-zinc-800 stroke-none'} />
              <path d="M 50 50 L 100 50" />
            </>
          )}
          {isBulb && (
            <>
              <circle cx="50" cy="50" r="18" className={piece.isPowered ? 'fill-yellow-400 stroke-none' : 'fill-zinc-800 stroke-none'} />
              <path d="M 50 50 L 50 100" />
            </>
          )}
        </svg>
        {isSource && <Zap size={14} className="absolute text-white pointer-events-none" />}
        {isBulb && <Lightbulb size={14} className={`absolute pointer-events-none ${piece.isPowered ? 'text-zinc-900' : 'text-zinc-500'}`} />}
      </div>
    );
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center animate-in fade-in duration-700">
      <div className="flex justify-between w-full mb-6 items-center px-4">
        <div className="flex flex-col">
          <span className="text-zinc-500 font-black uppercase text-[10px] tracking-widest leading-none mb-1">{t.game.level}</span>
          <span className="text-2xl font-black text-white leading-none">{level}</span>
        </div>
        <div className="flex items-center gap-4">
           <div className="text-right">
              <span className="text-zinc-500 font-black uppercase text-[10px] tracking-widest leading-none mb-1">Grid</span>
              <span className="block text-sm font-bold text-orange-600">{gridSize}x{gridSize}</span>
           </div>
           <button onClick={initGrid} className="p-3 bg-white/5 rounded-2xl text-zinc-400 hover:text-white hover:bg-white/10 transition-all">
             <RefreshCw size={20} />
           </button>
        </div>
      </div>

      <div 
        className={`bg-zinc-900/40 p-4 rounded-[40px] border border-white/5 grid gap-2 w-full aspect-square relative overflow-hidden transition-all duration-500`}
        style={{ 
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          maxWidth: gridSize === 3 ? '400px' : gridSize === 4 ? '500px' : '100%'
        }}
      >
        {grid.map(renderPiece)}
        
        {isWon && (
          <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md flex flex-col items-center justify-center text-center p-8 animate-in fade-in zoom-in duration-500 z-20">
            <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center text-green-500 mb-6 animate-bounce">
              <CheckCircle size={48} />
            </div>
            <h3 className="text-4xl font-black uppercase italic text-white mb-2 leading-tight">{t.game.win}</h3>
            <p className="text-zinc-400 font-medium mb-8">Level {level} completed!</p>
            <button 
              onClick={() => { setLevel(l => l + 1); setIsWon(false); }}
              className="px-12 py-5 bg-orange-600 text-white rounded-2xl font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-orange-600/20"
            >
              Next Level
            </button>
          </div>
        )}
      </div>
      
      <p className="mt-8 text-zinc-500 text-xs font-medium text-center max-w-xs leading-relaxed opacity-50">
        Hint: Click pieces to rotate them and create a path from the power source to all bulbs.
      </p>
    </div>
  );
};

// --- DEBUG RUSH GAME COMPONENT ---
const DebugRushGame: React.FC<{ t: any }> = ({ t }) => {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameOver'>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(parseInt(localStorage.getItem('debugRushHighScore') || '0'));
  const [timeLeft, setTimeLeft] = useState(30);
  const [bugPos, setBugPos] = useState({ top: '50%', left: '50%' });
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<any>(null);

  const moveBug = useCallback(() => {
    if (gameAreaRef.current) {
      const { clientWidth, clientHeight } = gameAreaRef.current;
      const bugSize = 60;
      const top = Math.random() * (clientHeight - bugSize);
      const left = Math.random() * (clientWidth - bugSize);
      setBugPos({ top: `${top}px`, left: `${left}px` });
    }
  }, []);

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setTimeLeft(30);
    moveBug();
  };

  const handleBugClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (gameState !== 'playing') return;
    setScore(prev => prev + 1);
    moveBug();
  };

  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      timerRef.current = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0 && gameState === 'playing') {
      setGameState('gameOver');
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('debugRushHighScore', score.toString());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState, timeLeft, score, highScore]);

  return (
    <div className="w-full">
        <div className="w-full grid grid-cols-3 gap-4 mb-6">
          <div className="glass-card p-4 rounded-3xl text-center"><p className="text-[10px] font-black uppercase text-zinc-500 mb-1">{t.game.score}</p><p className="text-3xl font-black text-orange-600">{score}</p></div>
          <div className="glass-card p-4 rounded-3xl text-center border-orange-600/20"><p className="text-[10px] font-black uppercase text-zinc-500 mb-1">{t.game.timeLeft}</p><p className={`text-3xl font-black ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-orange-600'}`}>{timeLeft}s</p></div>
          <div className="glass-card p-4 rounded-3xl text-center"><p className="text-[10px] font-black uppercase text-zinc-500 mb-1">{t.game.highScore}</p><p className="text-3xl font-black text-orange-600">{highScore}</p></div>
        </div>
        <div ref={gameAreaRef} className="relative w-full aspect-[16/9] md:aspect-[2/1] glass-card rounded-[40px] overflow-hidden cursor-crosshair border-2 border-orange-600/5 bg-zinc-900/10 shadow-inner" onClick={() => gameState === 'playing' && setScore(s => Math.max(0, s - 1))}>
          {gameState === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-zinc-950/40 backdrop-blur-sm z-10">
              <div className="w-20 h-20 bg-orange-600/10 rounded-3xl flex items-center justify-center text-orange-600 mb-6 animate-bounce"><Play size={40} fill="currentColor" /></div>
              <button onClick={startGame} className="px-12 py-5 bg-orange-600 text-white rounded-2xl font-black text-lg shadow-2xl hover:scale-105 active:scale-95">{t.game.start}</button>
            </div>
          )}
          {gameState === 'playing' && (
            <button onClick={handleBugClick} className="absolute w-14 h-14 bg-orange-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-orange-600/30 transition-all active:scale-90 hover:scale-110" style={{ top: bugPos.top, left: bugPos.left }}><Bug size={32} /></button>
          )}
          {gameState === 'gameOver' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-zinc-950/80 backdrop-blur-md z-10 animate-in fade-in zoom-in duration-500">
              <h2 className="text-6xl font-black italic uppercase text-white mb-2">{t.game.gameOver}</h2>
              <p className="text-orange-600 text-2xl font-black mb-8">{t.game.score}: {score}</p>
              <button onClick={startGame} className="flex items-center gap-3 px-12 py-5 bg-orange-600 text-white rounded-2xl font-black text-lg shadow-2xl hover:scale-105 active:scale-95"><RotateCcw size={24} /> {t.game.restart}</button>
            </div>
          )}
        </div>
    </div>
  );
};

// --- GAME VIEW COMPONENT ---
const GameView: React.FC<{ lang: Language; t: any; onBack: () => void }> = ({ lang, t, onBack }) => {
  const [selectedGame, setSelectedGame] = useState<'menu' | 'debug' | 'energy'>('menu');

  return (
    <div className="min-h-screen pt-32 pb-12 flex flex-col items-center px-4 animate-in fade-in zoom-in-95 duration-700">
      <div className="max-w-4xl w-full flex flex-col items-center">
        <button onClick={selectedGame === 'menu' ? onBack : () => setSelectedGame('menu')} className="self-start flex items-center gap-2 mb-8 text-zinc-500 hover:text-orange-600 transition-colors font-bold uppercase text-[10px] tracking-widest">
          <ArrowLeft size={16} /> {selectedGame === 'menu' ? t.game.backToPortfolio : t.game.selectGame}
        </button>

        {selectedGame === 'menu' && (
          <div className="text-center w-full">
            <h1 className="text-5xl font-black italic uppercase gradient-heading mb-4">{t.game.selectGame}</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
              <div 
                onClick={() => setSelectedGame('debug')}
                className="glass-card p-10 rounded-[48px] border-orange-600/10 hover:border-orange-600/40 hover:-translate-y-2 transition-all cursor-pointer group text-left"
              >
                <div className="w-16 h-16 bg-orange-600/10 rounded-2xl flex items-center justify-center text-orange-600 mb-6 group-hover:scale-110 transition-transform">
                  <Bug size={32} />
                </div>
                <h3 className="text-3xl font-black uppercase italic mb-3">{t.game.debugRush}</h3>
                <p className="text-zinc-500 text-sm font-medium leading-relaxed">{t.game.description}</p>
                <div className="mt-8 flex items-center gap-2 text-orange-600 font-black uppercase text-[10px] tracking-widest">
                  {t.game.start} <ChevronRight size={14} />
                </div>
              </div>

              <div 
                onClick={() => setSelectedGame('energy')}
                className="glass-card p-10 rounded-[48px] border-orange-600/10 hover:border-orange-600/40 hover:-translate-y-2 transition-all cursor-pointer group text-left"
              >
                <div className="w-16 h-16 bg-orange-600/10 rounded-2xl flex items-center justify-center text-orange-600 mb-6 group-hover:scale-110 transition-transform">
                  <Zap size={32} />
                </div>
                <h3 className="text-3xl font-black uppercase italic mb-3">{t.game.energyFlow}</h3>
                <p className="text-zinc-500 text-sm font-medium leading-relaxed">{t.game.energyDesc}</p>
                <div className="mt-8 flex items-center gap-2 text-orange-600 font-black uppercase text-[10px] tracking-widest">
                  {t.game.start} <ChevronRight size={14} />
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedGame === 'debug' && (
          <div className="w-full">
            <div className="text-center mb-8 space-y-2">
              <h1 className="text-5xl font-black italic uppercase gradient-heading">{t.game.debugRush}</h1>
              <p className="text-zinc-500 font-medium">{t.game.description}</p>
            </div>
            <DebugRushGame t={t} />
          </div>
        )}

        {selectedGame === 'energy' && (
          <div className="w-full">
            <div className="text-center mb-8 space-y-2">
              <h1 className="text-5xl font-black italic uppercase gradient-heading">{t.game.energyFlow}</h1>
              <p className="text-zinc-500 font-medium">{t.game.energyDesc}</p>
            </div>
            <EnergyGame t={t} />
          </div>
        )}
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---
const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('tr');
  const [currentView, setCurrentView] = useState<'portfolio' | 'admin'>(() => isAdminPath() ? 'admin' : 'portfolio');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminCreds, setAdminCreds] = useState({ user: '', pass: '' });
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [contentVersion, setContentVersion] = useState(0);
  const [contentReady, setContentReady] = useState(false);
  const [profile, setProfile] = useState<SiteProfile>(() => storage.get('site_profile', INITIAL_PROFILE));
  const [academics, setAcademics] = useState<AcademicsInfo>(() => storage.get('academics_info', INITIAL_ACADEMICS));
  const [certificates, setCertificates] = useState<CertificateItem[]>(() => storage.get('certificates', INITIAL_CERTIFICATES));
  const [skills, setSkills] = useState<SkillsData>(() => storage.get('skills', INITIAL_SKILLS));
  const [contact, setContact] = useState<ContactInfo>(() => {
    const saved = storage.get('contact_info', null);
    if (saved) {
      return {
        ...INITIAL_CONTACT,
        ...saved,
        github: saved.github && saved.github !== 'https://github.com' ? saved.github : INITIAL_CONTACT.github,
        linkedin: saved.linkedin && saved.linkedin !== 'https://linkedin.com' ? saved.linkedin : INITIAL_CONTACT.linkedin,
        instagram: saved.instagram && saved.instagram !== 'https://instagram.com' ? saved.instagram : INITIAL_CONTACT.instagram,
        twitter: saved.twitter && saved.twitter !== 'https://x.com' ? saved.twitter : INITIAL_CONTACT.twitter
      };
    }
    return INITIAL_CONTACT;
  });
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => storage.get('announcements', []));
  const [courses, setCourses] = useState<Course[]>(() => {
    const saved = storage.get('courses', []);
    return (saved && saved.length > 0) ? saved : COURSES;
  });
  const [projects, setProjects] = useState<Project[]>(() => storage.get('projects', PROJECTS));
  const [blogs, setBlogs] = useState<BlogPost[]>(() => storage.get('blogs', BLOG_POSTS));
  const [messages, setMessages] = useState<Message[]>(() => storage.get('messages', []));
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>(() => {
    const saved = localStorage.getItem('social_posts');
    return saved ? JSON.parse(saved) : INITIAL_POSTS;
  });

  // Always holds the latest content so debounced/async saves never use stale state.
  const contentRef = useRef<SiteContent>({});
  contentRef.current = { profile, academics, certificates, skills, contact, announcements, courses, projects, blogs, socialPosts };

  const applyContent = (c: SiteContent) => {
    if (c.profile) { setProfile(c.profile); storage.set('site_profile', c.profile); }
    if (c.academics) { setAcademics(c.academics); storage.set('academics_info', c.academics); }
    if (c.certificates) { setCertificates(c.certificates); storage.set('certificates', c.certificates); }
    if (c.skills) { setSkills(c.skills); storage.set('skills', c.skills); }
    if (c.contact) { const merged = { ...INITIAL_CONTACT, ...c.contact }; setContact(merged); storage.set('contact_info', merged); }
    if (c.announcements) { setAnnouncements(c.announcements); storage.set('announcements', c.announcements); }
    if (c.courses) { setCourses(c.courses); storage.set('courses', c.courses); }
    if (c.projects) { setProjects(c.projects); storage.set('projects', c.projects); }
    if (c.blogs) { setBlogs(c.blogs); storage.set('blogs', c.blogs); }
    if (c.socialPosts) { setSocialPosts(c.socialPosts); localStorage.setItem('social_posts', JSON.stringify(c.socialPosts)); }
  };

  // Visitors get the content the admin saved on the server (falls back to built-in defaults).
  // The page stays blank until it arrives (max 1.5 s) so visitors never see default content flash first.
  useEffect(() => {
    let cancelled = false;
    const giveUp = setTimeout(() => setContentReady(true), 1500);
    fetchServerContent().then(serverContent => {
      if (cancelled) return;
      if (serverContent) {
        applyContent(serverContent);
        setContentVersion(v => v + 1);
      }
      clearTimeout(giveUp);
      setContentReady(true);
    });
    return () => { cancelled = true; clearTimeout(giveUp); };
  }, []);

  const pushContentToServer = async (content: SiteContent) => {
    const saved = await saveServerContent(content);
    // Images were swapped for links: keep the editor state in sync so they aren't re-uploaded.
    if (saved.imagesUploaded) applyContent(saved.content);
  };

  const handleSaveAllFromAdmin = async (): Promise<boolean> => {
    storage.set('site_profile', profile);
    storage.set('academics_info', academics);
    storage.set('certificates', certificates);
    storage.set('skills', skills);
    storage.set('contact_info', contact);
    storage.set('announcements', announcements);
    storage.set('courses', courses);
    storage.set('projects', projects);
    storage.set('blogs', blogs);
    storage.set('messages', messages);
    localStorage.setItem('social_posts', JSON.stringify(socialPosts));
    try {
      await pushContentToServer(contentRef.current);
      return true;
    } catch (error) {
      alert(`Değişiklikler bu tarayıcıya kaydedildi ama sunucuya kaydedilemedi, ziyaretçiler görmez.\n\n${(error as Error).message}`);
      return false;
    }
  };

  const handleResetDefaults = async () => {
    if (confirm('Tüm ayarları ve verileri varsayılana sıfırlamak istediğinize emin misiniz?')) {
      const defaults: SiteContent = {
        profile: INITIAL_PROFILE, academics: INITIAL_ACADEMICS, certificates: INITIAL_CERTIFICATES,
        skills: INITIAL_SKILLS, contact: INITIAL_CONTACT, courses: COURSES, projects: PROJECTS,
        blogs: BLOG_POSTS, announcements: [], socialPosts: INITIAL_POSTS,
      };
      applyContent(defaults);
      try {
        await pushContentToServer(defaults);
      } catch (error) {
        alert(`Varsayılanlar bu tarayıcıda uygulandı ama sunucuya kaydedilemedi.\n\n${(error as Error).message}`);
      }
    }
  };

  const t = translations[lang];

  // Keep the URL in sync with the view: /admin <-> admin panel.
  useEffect(() => {
    if (currentView === 'admin' && !isAdminPath()) window.history.pushState(null, '', '/admin');
    else if (currentView !== 'admin' && isAdminPath()) window.history.pushState(null, '', '/');
  }, [currentView]);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentView(isAdminPath() ? 'admin' : 'portfolio');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Ask the server whether the HttpOnly session cookie is valid.
  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/session', { credentials: 'same-origin' })
      .then(res => (res.ok ? res.json() : { authenticated: false }))
      .then(data => { if (!cancelled) setIsAdminLoggedIn(!!data.authenticated); })
      .catch(() => { if (!cancelled) setIsAdminLoggedIn(false); })
      .finally(() => { if (!cancelled) setAuthChecked(true); });
    return () => { cancelled = true; };
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: adminCreds.user, password: adminCreds.pass }),
      });
      if (res.ok) {
        setAdminCreds({ user: '', pass: '' });
        setIsAdminLoggedIn(true);
      } else if (res.status === 429) {
        setLoginError('Too many attempts. Try again later.');
      } else if (res.status === 503) {
        setLoginError('Admin login is not configured on the server.');
      } else {
        setLoginError('Invalid credentials');
      }
    } catch {
      setLoginError('Could not reach the server.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    } finally {
      setIsAdminLoggedIn(false);
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.classList.add('dark');
  }, [lang]);

  const activeAnnouncements = announcements.filter(a => a.status === 'published');

  if (!contentReady || (currentView === 'admin' && !authChecked)) {
    return <div className="min-h-screen bg-zinc-950" />;
  }

  if (currentView === 'admin' && !isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
        <div className="glass-card p-10 rounded-[40px] max-w-md w-full border-white/10 shadow-2xl">
          <div className="flex flex-col items-center gap-4 mb-8">
            <div className="w-16 h-16 bg-orange-600 rounded-[20px] flex items-center justify-center font-black text-white text-3xl">A</div>
            <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Admin Secure Login</h2>
          </div>
          <form className="space-y-6" onSubmit={handleAdminLogin}>
            <div>
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-2">Username</label>
              <input value={adminCreds.user} onChange={e => setAdminCreds({...adminCreds, user: e.target.value})} type="text" autoComplete="username" className="w-full bg-white/5 border-b-2 border-white/10 p-4 outline-none focus:border-orange-600 font-bold transition-all text-white" />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-2">Password</label>
              <input value={adminCreds.pass} onChange={e => setAdminCreds({...adminCreds, pass: e.target.value})} type="password" autoComplete="current-password" className="w-full bg-white/5 border-b-2 border-white/10 p-4 outline-none focus:border-orange-600 font-bold transition-all text-white" />
            </div>
            {loginError && <p role="alert" className="text-red-400 text-xs font-bold text-center">{loginError}</p>}
            <button disabled={isLoggingIn} className="w-full py-5 bg-orange-600 rounded-2xl font-black text-white uppercase tracking-widest hover:bg-orange-700 transition-all shadow-lg shadow-orange-600/20 disabled:opacity-60">{isLoggingIn ? '...' : 'Login to Dashboard'}</button>
            <button type="button" onClick={() => setCurrentView('portfolio')} className="w-full text-zinc-500 text-xs font-bold hover:text-white transition-all">Back to Portfolio</button>
          </form>
        </div>
      </div>
    );
  }

  if (currentView === 'admin' && isAdminLoggedIn) {
    return (
      <AdminPanel 
        onLogout={handleAdminLogout} 
        onReturnToPortfolio={() => setCurrentView('portfolio')}
        announcements={announcements} setAnnouncements={setAnnouncements}
        courses={courses} setCourses={setCourses}
        projects={projects} setProjects={setProjects}
        blogs={blogs} setBlogs={setBlogs}
        messages={messages} setMessages={setMessages}
        profile={profile} setProfile={setProfile}
        academics={academics} setAcademics={setAcademics}
        certificates={certificates} setCertificates={setCertificates}
        skills={skills} setSkills={setSkills}
        contact={contact} setContact={setContact}
        socialPosts={socialPosts} setSocialPosts={setSocialPosts}
        onSaveAll={handleSaveAllFromAdmin}
        onResetDefaults={handleResetDefaults}
      />
    );
  }

  return (
    <Site
      lang={lang} setLang={setLang}
      profile={profile}
      cvUrl={!profile.cvUrl || profile.cvUrl === OLD_CV_URL ? INITIAL_PROFILE.cvUrl : profile.cvUrl}
      academics={academics} certificates={certificates} skills={skills} contact={contact}
      announcements={activeAnnouncements} courses={courses} projects={projects} blogs={blogs}
      renderPosts={onBack => <SocialFeed key={contentVersion} lang={lang} theme="dark" isAdmin={false} onBack={onBack} />}
      renderGame={onBack => <GameView lang={lang} t={t} onBack={onBack} />}
    />
  );
};

export default App;
