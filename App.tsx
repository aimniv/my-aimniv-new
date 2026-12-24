
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Language, Announcement, Project, BlogPost,
  SiteProfile, AcademicsInfo, CertificateItem, SkillsData, ContactInfo 
} from './types';
import { translations } from './translations';
import { 
  PROJECTS, BLOG_POSTS, 
  INITIAL_PROFILE, INITIAL_ACADEMICS, INITIAL_CERTIFICATES, INITIAL_SKILLS, INITIAL_CONTACT 
} from './constants';
import { upgradeContent } from './contentUpgrade';
import { fetchServerContent, saveServerContent, SiteContent } from './contentSync';
import { AdminPanel } from './AdminPanel';
import { Site } from './Site';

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

// --- MAIN APP COMPONENT ---
const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('en');
  const [currentView, setCurrentView] = useState<'portfolio' | 'admin'>(() => isAdminPath() ? 'admin' : 'portfolio');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminCreds, setAdminCreds] = useState({ user: '', pass: '' });
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [contentVersion, setContentVersion] = useState(0);
  const [contentReady, setContentReady] = useState(false);
  // Cached copy from the last visit, used until the server answers.
  const [cached] = useState(() => upgradeContent({
    profile: storage.get('site_profile', INITIAL_PROFILE),
    academics: storage.get('academics_info', INITIAL_ACADEMICS),
    certificates: storage.get('certificates', INITIAL_CERTIFICATES),
    skills: storage.get('skills', INITIAL_SKILLS),
    contact: storage.get('contact_info', INITIAL_CONTACT),
  }));
  const [profile, setProfile] = useState<SiteProfile>(cached.profile);
  const [academics, setAcademics] = useState<AcademicsInfo>(cached.academics);
  const [certificates, setCertificates] = useState<CertificateItem[]>(cached.certificates!);
  const [skills, setSkills] = useState<SkillsData>(cached.skills);
  const [contact, setContact] = useState<ContactInfo>(cached.contact);
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => storage.get('announcements', []));
  const [projects, setProjects] = useState<Project[]>(() => storage.get('projects', PROJECTS));
  const [blogs, setBlogs] = useState<BlogPost[]>(() => storage.get('blogs', BLOG_POSTS));
  // Courses and posts have no page or editor any more; what was stored is kept untouched.
  const hiddenRef = useRef<Pick<SiteContent, 'courses' | 'socialPosts'>>({});

  // Always holds the latest content so debounced/async saves never use stale state.
  const contentRef = useRef<SiteContent>({});
  contentRef.current = { ...hiddenRef.current, profile, academics, certificates, skills, contact, announcements, projects, blogs };

  const applyContent = (raw: SiteContent) => {
    const c = upgradeContent(raw);
    hiddenRef.current = { courses: c.courses, socialPosts: c.socialPosts };
    if (c.profile) { setProfile(c.profile); storage.set('site_profile', c.profile); }
    if (c.academics) { setAcademics(c.academics); storage.set('academics_info', c.academics); }
    if (c.certificates) { setCertificates(c.certificates); storage.set('certificates', c.certificates); }
    if (c.skills) { setSkills(c.skills); storage.set('skills', c.skills); }
    if (c.contact) { setContact(c.contact); storage.set('contact_info', c.contact); }
    if (c.announcements) { setAnnouncements(c.announcements); storage.set('announcements', c.announcements); }
    if (c.projects) { setProjects(c.projects); storage.set('projects', c.projects); }
    if (c.blogs) { setBlogs(c.blogs); storage.set('blogs', c.blogs); }
  };

  // Visitors get the content the admin saved on the server (falls back to built-in defaults).
  // The page stays blank until it arrives (max 1.5 s) so visitors never see default content flash first.
  useEffect(() => {
    let cancelled = false;
    // The admin panel always waits for the server, so a slow answer can't overwrite edits.
    const giveUp = isAdminPath() ? undefined : setTimeout(() => setContentReady(true), 1500);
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
    storage.set('projects', projects);
    storage.set('blogs', blogs);
    try {
      await pushContentToServer(contentRef.current);
      return true;
    } catch (error) {
      alert(`Değişiklikler bu tarayıcıya kaydedildi ama sunucuya kaydedilemedi, ziyaretçiler görmez.\n\n${(error as Error).message}`);
      return false;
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
        projects={projects} setProjects={setProjects}
        blogs={blogs} setBlogs={setBlogs}
        profile={profile} setProfile={setProfile}
        academics={academics} setAcademics={setAcademics}
        certificates={certificates} setCertificates={setCertificates}
        skills={skills} setSkills={setSkills}
        contact={contact} setContact={setContact}
        onSaveAll={handleSaveAllFromAdmin}
      />
    );
  }

  return (
    <Site
      lang={lang} setLang={setLang}
      profile={profile}
      cvUrl={profile.cvUrl || INITIAL_PROFILE.cvUrl}
      academics={academics} certificates={certificates} skills={skills} contact={contact}
      announcements={activeAnnouncements} projects={projects} blogs={blogs}
    />
  );
};

export default App;
