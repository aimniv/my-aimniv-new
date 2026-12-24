import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Github, Instagram, Linkedin, Mail, Moon, Sun, Twitter } from 'lucide-react';
import {
  Language, Announcement, Course, Project, BlogPost, SiteProfile, AcademicsInfo,
  CertificateItem, SkillsData, ContactInfo,
} from './types';
import { translations } from './translations';
import './site.css';

const COPY = {
  en: {
    hey: "Hey, I'm", from: 'from', student: 'Computer Engineer', experience: 'Experience', projects: 'Projects', certificates: 'Certificates', allProjects: 'Projects', certsNav: 'Certificates', aboutNav: 'About me',
    languages: 'Languages', work: 'Selected work', items: 'items', web: 'Web Development', backend: 'Backend',
    mobile: 'Mobile Apps', about: 'About & Skills', education: 'Education', back: 'Back', copy: 'Copy', copied: 'Copied',
    together: "Let's work together", based: 'Based in', source: 'Source code', view: 'View certificate', demo: 'Live demo', languageList: 'Arabic · Turkish · English',
  },
  tr: {
    hey: 'Merhaba, ben', from: '', student: 'Bilgisayar Mühendisi', experience: 'Deneyim', projects: 'Proje', certificates: 'Sertifika', allProjects: 'Projeler', certsNav: 'Sertifikalar', aboutNav: 'Hakkımda',
    languages: 'Dil', work: 'Seçili çalışmalar', items: 'öğe', web: 'Web Geliştirme', backend: 'Backend',
    mobile: 'Mobil Uygulamalar', about: 'Hakkımda', education: 'Eğitim', back: 'Geri', copy: 'Kopyala', copied: 'Kopyalandı',
    together: 'Birlikte çalışalım', based: 'Konum:', source: 'Kaynak kod', view: 'Sertifikayı gör', demo: 'Canlı demo', languageList: 'Arapça · Türkçe · İngilizce',
  },
  ar: {
    hey: 'أهلاً، أنا', from: 'من', student: 'مهندس حاسوب', experience: 'الخبرة', projects: 'مشروع', certificates: 'شهادة', allProjects: 'المشاريع', certsNav: 'الشهادات', aboutNav: 'عني',
    languages: 'لغات', work: 'أعمال مختارة', items: 'عنصر', web: 'تطوير الويب', backend: 'الواجهات الخلفية',
    mobile: 'تطبيقات الموبايل', about: 'عني ومهاراتي', education: 'التعليم', back: 'رجوع', copy: 'نسخ', copied: 'تم النسخ',
    together: 'لنعمل معاً', based: 'أقيم في', source: 'الكود المصدري', view: 'عرض الشهادة', demo: 'عرض حي', languageList: 'العربية · التركية · الإنجليزية',
  },
};

// Shown as a code card at the bottom of the home page.
const SNIPPET: [string, string][] = [
  ['role', "'Computer Engineer'"],
  ['location', "'Istanbul'"],
  ['university', "'Iskenderun Technical University'"],
  ['stack', "['Python', 'React', 'Node.js', 'PyTorch', 'TensorFlow']"],
  ['aiTools', "['Claude Code', 'Codex', 'ChatGPT', 'Gemini', 'Antigravity']"],
  ['focus', "['Full-Stack', 'AI', 'Computer Vision', 'RAG']"],
  ['speaks', "['Arabic', 'Turkish', 'English']"],
];

// From the CV, plus the AI tools used day to day.
const SKILL_GROUPS: { label: string; list: string[] }[] = [
  { label: 'AI Tools', list: ['Claude Code', 'Claude Skills', 'Codex', 'ChatGPT', 'Gemini', 'Antigravity', 'AI Agents'] },
  { label: 'AI / ML', list: ['Deep Learning', 'TensorFlow', 'PyTorch', 'Computer Vision', 'NLP', 'RAG'] },
];
const EXPERIENCE: { period: string; org: string; role: Record<Language, string> }[] = [
  { period: '07/2025 – 09/2025', org: 'AlgoritmaX, Istanbul', role: { en: 'Full-Stack Developer Intern', tr: 'Full-Stack Geliştirici Stajyeri', ar: 'متدرب تطوير متكامل' } },
  { period: '04/2024 –', org: 'ISTE AI Club', role: { en: 'President & Software Developer', tr: 'Başkan ve Yazılım Geliştirici', ar: 'رئيس النادي ومطور برمجيات' } },
  { period: '01/2024 –', org: 'ISTE Iraqi Students Association', role: { en: 'Software Developer & Active Member', tr: 'Yazılım Geliştirici ve Aktif Üye', ar: 'مطور برمجيات وعضو فعّال' } },
];
const AI_TOOL_COUNT = SKILL_GROUPS.reduce((n, g) => n + g.list.length, 0);

// Scrolls behind the portrait.
const LIVE_CODE = `import torch
from rag import Pipeline

const engineer = 'Aymen';
model = MobileNetV2(classes=15)
app.get('/api/projects', list)
for epoch in range(20):
    loss = train(model, data)
SELECT * FROM students;
useEffect(() => build(), []);
docs = retriever.search(query)
git commit -m "ship it"
if (idea) { code(); deploy(); }
def transcribe(audio):
    return diarize(audio)
npm run build
double ema = iMA(_Symbol, 20);`;

const readPage = () => window.location.hash.replace(/^#\/?/, '') || 'home';
// Project links still set to the bare GitHub homepage are placeholders.
const isRealLink = (url?: string) => !!url && url.replace(/\/+$/, '') !== 'https://github.com';

const Clockface: React.FC<{ city: string }> = ({ city }) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="pill">
      <Clock size={15} /> {city} {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })}
    </span>
  );
};

interface FolderProps { tone: number; title: string; count?: string; images?: string[]; labels?: string[]; onClick: () => void; }

const Folder: React.FC<FolderProps> = ({ tone, title, count, images = [], labels = [], onClick }) => (
  <button className={`folder t${tone % 5}`} onClick={onClick}>
    <span className="back" />
    <span className="peek" aria-hidden="true">
      {images.length > 0
        ? images.slice(0, 3).map((src, i) => <img key={i} className="thumb" src={src} alt="" loading="lazy" />)
        : labels.slice(0, 3).map((label, i) => <span key={i} className="thumb">{label}</span>)}
    </span>
    <span className="front"><b>{title}</b>{count && <small>{count}</small>}</span>
  </button>
);

export interface SiteProps {
  lang: Language;
  setLang: (lang: Language) => void;
  profile: SiteProfile;
  cvUrl: string;
  academics: AcademicsInfo;
  certificates: CertificateItem[];
  skills: SkillsData;
  contact: ContactInfo;
  announcements: Announcement[];
  courses: Course[];
  projects: Project[];
  blogs: BlogPost[];
}

export const Site: React.FC<SiteProps> = ({
  lang, setLang, profile, cvUrl, academics, certificates, skills, contact, announcements,
  courses, projects, blogs,
}) => {
  const [page, setPage] = useState(readPage);
  const [copied, setCopied] = useState(false);
  const [light, setLight] = useState(() => localStorage.getItem('site_theme') === 'light');
  const toggleTheme = () => {
    localStorage.setItem('site_theme', light ? 'dark' : 'light');
    setLight(!light);
  };
  const t = translations[lang];
  const c = COPY[lang];

  useEffect(() => {
    const onHash = () => { setPage(readPage()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (next: string) => { window.location.hash = next === 'home' ? '/' : `/${next}`; };
  const home = () => go('home');

  const firstName = (profile.name || 'Aymen').split(' ')[0];
  const city = (contact.location?.[lang] || '').split(/[,،]/)[0];
  const activeCourses = courses.filter(course => course.status === 'active');
  const categories = ([['web', c.web], ['backend', c.backend], ['mobile', c.mobile]] as const)
    .map(([id, label]) => ({ id, label, list: projects.filter(p => p.category === id) }))
    .filter(category => category.list.length > 0);
  const category = page === 'projects' ? { id: 'projects', label: c.allProjects, list: projects } : categories.find(x => x.id === page);
  const paragraphs = profile.bioParagraphs?.[lang] || t.about.biographyParagraphs;
  const socials = [
    { name: 'GitHub', url: contact.github, Icon: Github },
    { name: 'LinkedIn', url: contact.linkedin, Icon: Linkedin },
    { name: 'Instagram', url: contact.instagram, Icon: Instagram },
    { name: 'X', url: contact.twitter, Icon: Twitter },
  ].filter(s => s.url);

  const cvButton = (
    <a className="btn" href={cvUrl} target="_blank" rel="noopener noreferrer">
      {t.about.cvDownload} <ArrowRight size={15} className="arrow" />
    </a>
  );

  const heading = (title: string, note?: string) => (
    <>
      <button className="backlink" onClick={home}><ArrowLeft size={16} className="arrow" /> {c.back}</button>
      <div className="title"><h1>{title}</h1>{note && <span>{note}</span>}</div>
    </>
  );

  let content: React.ReactNode;
  if (category) {
    content = (
      <>
        {heading(category.label, `${category.list.length} ${c.projects}`)}
        <div className="cards">
          {category.list.map(p => (
            <article key={p.id} className="card item">
              <img src={p.image} alt="" loading="lazy" />
              <div className="body">
                <div className="tags">{p.tags.map(tag => <span key={tag} className="tag">{tag}</span>)}</div>
                <h3>{p.title[lang]}</h3>
                <p>{p.description[lang]}</p>
                <div className="actions">
                  {isRealLink(p.github) && <a href={p.github} target="_blank" rel="noopener noreferrer">{c.source}</a>}
                  {isRealLink(p.demo) && <a href={p.demo} target="_blank" rel="noopener noreferrer">{c.demo}</a>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </>
    );
  } else if (page === 'about') {
    content = (
      <>
        {heading(c.about)}
        <div className="card block">
          <h2>{profile.bioGreeting?.[lang] || t.about.biographyGreeting}</h2>
          {paragraphs.map((text, i) => <p key={i}>{text}</p>)}
        </div>
        <div className="rule">{c.experience} <i /></div>
        <div className="cards" style={{ marginBottom: 24 }}>
          {EXPERIENCE.map(x => (
            <article key={x.org} className="card block job">
              <span className="tag" dir="ltr">{x.period}</span>
              <h2>{x.role[lang]}</h2>
              <p>{x.org}</p>
            </article>
          ))}
        </div>
        {[...SKILL_GROUPS, { label: t.about.webTech, list: skills.web }, { label: t.about.programmingLanguages, list: skills.programming }].map(({ label, list }) => (
          <div key={label} className="card block">
            <h2>{label}</h2>
            <div className="tags" dir="ltr">{list.map(s => <span key={s} className="tag">{s}</span>)}</div>
          </div>
        ))}
      </>
    );
  } else if (page === 'education') {
    content = (
      <>
        {heading(`${c.education} · ${c.certsNav}`)}
        <div className="card block">
          <h2>{academics.degree?.[lang] || t.academics.degree}</h2>
          <p>{academics.uni?.[lang] || t.academics.uni}</p>
          <p>{academics.year?.[lang] || t.academics.year}</p>
        </div>
        {certificates.length > 0 && <div className="rule">{c.certsNav} <i /></div>}
        <div className="cards">
          {certificates.map(cert => (
            <article key={cert.id} className="card item">
              {cert.image && <img src={cert.image} alt={cert.title?.[lang]} loading="lazy" />}
              <div className="body">
                <h3>{cert.title?.[lang]}</h3>
                <p>{cert.description?.[lang]}</p>
                {cert.link && /^https?:\/\//.test(cert.link) && (
                  <div className="actions"><a href={cert.link} target="_blank" rel="noopener noreferrer">{c.view}</a></div>
                )}
              </div>
            </article>
          ))}
        </div>
      </>
    );
  } else if (page === 'courses') {
    content = (
      <>
        {heading(t.courses.title)}
        <div className="cards">
          {activeCourses.map(course => (
            <article key={course.id} className="card item">
              <img src={course.image} alt="" loading="lazy" />
              <div className="body">
                <div className="tags"><span className="tag">{course.price}</span><span className="tag">{course.duration}</span></div>
                <h3>{course.name}</h3>
                <p>{course.description}</p>
              </div>
            </article>
          ))}
        </div>
      </>
    );
  } else if (page === 'blog') {
    content = (
      <>
        {heading(t.blog.title)}
        <div className="cards">
          {blogs.map(post => (
            <article key={post.id} className="card block">
              <div className="tags"><span className="tag">{post.category}</span><span className="tag">{post.date}</span></div>
              <h2 style={{ marginTop: 14 }}>{post.title[lang]}</h2>
              <p>{post.excerpt[lang]}</p>
            </article>
          ))}
        </div>
      </>
    );
  } else if (page === 'contact') {
    content = (
      <>
        {heading(c.together)}
        <div className="cards">
          <div className="card channel">
            <div className="label"><i><Mail size={18} /></i> {t.contact.emailLabel}</div>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <button className="copy" onClick={() => navigator.clipboard?.writeText(contact.email).then(() => setCopied(true))}>
              {copied ? c.copied : c.copy}
            </button>
          </div>
          {socials.map(({ name, url, Icon }) => (
            <div key={name} className="card channel">
              <div className="label"><i><Icon size={18} /></i> {name}</div>
              <a href={url} target="_blank" rel="noopener noreferrer" dir="ltr">
                {url!.replace(/\/+$/, '').split('/').pop()}
              </a>
            </div>
          ))}
        </div>
      </>
    );
  } else {
    const [lead, ...rest] = (profile.heroDescription?.[lang] || t.hero.description).split(/(?<=[.!؟])\s+/);
    const folders: Omit<FolderProps, 'tone'>[] = [
      ...categories.map(x => ({
        title: x.label, count: `${x.list.length} ${c.projects}`, images: x.list.map(p => p.image), onClick: () => go(x.id),
      })),
      { title: c.about, count: `${skills.web.length + skills.programming.length + AI_TOOL_COUNT} ${c.items}`, labels: ['JS', 'Py', 'C#'], onClick: () => go('about') },
      { title: c.education, count: certificates.length ? `${certificates.length} ${c.certificates}` : undefined, images: certificates.flatMap(x => x.image ? [x.image] : []), labels: ['🎓', '📜', '🏅'], onClick: () => go('education') },
      ...(activeCourses.length ? [{ title: t.courses.title, count: `${activeCourses.length} ${c.items}`, images: activeCourses.map(x => x.image), onClick: () => go('courses') }] : []),
      ...(blogs.length ? [{ title: t.blog.title, count: `${blogs.length} ${c.items}`, labels: ['Aa', '✍️', '</>'], onClick: () => go('blog') }] : []),
    ];
    content = (
      <>
        <p className="intro">{lead} <span>{rest.join(' ') || `${academics.uni?.[lang] || t.academics.uni}.`}</span></p>
        <div className="rule">{c.work} <i /> {projects.length} {c.projects}</div>
        <div className="folders">
          {folders.map((folder, i) => <Folder key={folder.title} tone={i} {...folder} />)}
        </div>
        <div className="card code" dir="ltr">
          <div className="code-bar"><i /><i /><i /><span>aymen.ts</span></div>
          <pre><code>
            <b>const</b> aymen = {'{'}{'\n'}
            {SNIPPET.map(([key, value]) => <React.Fragment key={key}>{'  '}{key}: <em>{value}</em>,{'\n'}</React.Fragment>)}
            {'};'}
          </code></pre>
        </div>
      </>
    );
  }

  const logo = <button className="logo" onClick={home}>AIMNIV</button>;

  return (
    <div className={light ? 'site light' : 'site'} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {announcements.length > 0 && (
        <div className="ticker">{announcements.map(a => <span key={a.id}>{a.title}: {a.content}</span>)}</div>
      )}
      <div className="shell">
        <aside className="card side">
          {logo}
          <div className="photo">
            <pre className="live-code" aria-hidden="true" dir="ltr"><span>{LIVE_CODE + '\n' + LIVE_CODE}</span><span>{LIVE_CODE + '\n' + LIVE_CODE}</span></pre>
            <img className="portrait" src={profile.avatar} alt={profile.name} />
          </div>
          <h2 className="greet">{c.hey}<br /><span className="mark">{firstName}</span></h2>
          <div className="pills">
            <span className="pill"><i /> {c.student}</span>
            <Clockface city={city} />
          </div>
          <div className="socials">
            {socials.map(({ name, url, Icon }) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name}><Icon size={18} /></a>
            ))}
            <a href={`mailto:${contact.email}`} aria-label="Email"><Mail size={18} /></a>
          </div>
        </aside>

        <div className="main">
          <header className="card top">
            <div className="stats">
              <span className="stat"><b>{projects.length}</b> {c.projects}</span>
              {certificates.length > 0 && <span className="stat"><b>{certificates.length}</b> {c.certificates}</span>}
              <span className="stat" title={c.languageList}><b>3</b> {c.languages}</span>
            </div>
            <div className="links">
              <button className="link" onClick={() => go('projects')}>{c.allProjects}</button>
              <button className="link" onClick={() => go('about')}>{c.aboutNav}</button>
              <button className="link" onClick={() => go('education')}>{c.certsNav}</button>
              <button className="link" onClick={() => go('contact')}>{t.nav.contact}</button>
              <button className="theme" onClick={toggleTheme} aria-label={light ? 'Dark mode' : 'Light mode'}>
                {light ? <Moon size={16} /> : <Sun size={16} />}
              </button>
              <span className="lang" dir="ltr">
                {(['en', 'tr', 'ar'] as Language[]).map(l => (
                  <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l}</button>
                ))}
              </span>
              {cvButton}
            </div>
          </header>

          <main className="page">{content}</main>

          <footer className="card foot">
            <div className="row">
              <div>
                {logo}
                <p>{c.based} {contact.location?.[lang]}</p>
                <a className="mail" href={`mailto:${contact.email}`}>{contact.email}</a>
              </div>
              <nav>{socials.map(s => <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>)}</nav>
            </div>
            <small>© {new Date().getFullYear()} {profile.name}</small>
          </footer>
        </div>
      </div>
    </div>
  );
};
