import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Github, Instagram, Linkedin, Mail, Twitter } from 'lucide-react';
import {
  Language, Announcement, Course, Project, BlogPost, SiteProfile, AcademicsInfo,
  CertificateItem, SkillsData, ContactInfo,
} from './types';
import { translations } from './translations';
import './site.css';

const COPY = {
  en: {
    hey: "Hey, I'm", from: 'from', student: 'Computer Engineering', projects: 'Projects', certificates: 'Certificates',
    languages: 'Languages', work: 'Selected work', items: 'items', web: 'Web Development', backend: 'Backend',
    mobile: 'Mobile Apps', about: 'About & Skills', education: 'Education', back: 'Back', copy: 'Copy', copied: 'Copied',
    together: "Let's work together", based: 'Based in', source: 'Source code', demo: 'Live demo', languageList: 'Arabic · Turkish · English',
  },
  tr: {
    hey: 'Merhaba, ben', from: '·', student: 'Bilgisayar Mühendisliği', projects: 'Proje', certificates: 'Sertifika',
    languages: 'Dil', work: 'Seçili çalışmalar', items: 'öğe', web: 'Web Geliştirme', backend: 'Backend',
    mobile: 'Mobil Uygulamalar', about: 'Hakkımda', education: 'Eğitim', back: 'Geri', copy: 'Kopyala', copied: 'Kopyalandı',
    together: 'Birlikte çalışalım', based: 'Konum:', source: 'Kaynak kod', demo: 'Canlı demo', languageList: 'Arapça · Türkçe · İngilizce',
  },
  ar: {
    hey: 'أهلاً، أنا', from: 'من', student: 'هندسة حاسوب', projects: 'مشروع', certificates: 'شهادة',
    languages: 'لغات', work: 'أعمال مختارة', items: 'عنصر', web: 'تطوير الويب', backend: 'الواجهات الخلفية',
    mobile: 'تطبيقات الموبايل', about: 'عني ومهاراتي', education: 'التعليم', back: 'رجوع', copy: 'نسخ', copied: 'تم النسخ',
    together: 'لنعمل معاً', based: 'أقيم في', source: 'الكود المصدري', demo: 'عرض حي', languageList: 'العربية · التركية · الإنجليزية',
  },
};

// Taken from the CV.
const STACK = ['Python', 'C#', 'Java', 'C++', 'JavaScript', 'React', 'Node.js', 'Flask', 'Firebase', 'SQL', 'TensorFlow', 'PyTorch', 'RAG', 'MQL5'];
const ENGINEER = {
  en: { role: 'Computer Engineer in the making', headline: 'I engineer full-stack systems and AI: from a Student Information System built from scratch to RAG platforms and computer vision models.', key: 'Key projects' },
  tr: { role: 'Bilgisayar Mühendisliği Öğrencisi', headline: 'Full-stack sistemler ve yapay zekâ geliştiriyorum: sıfırdan kurduğum Öğrenci Bilgi Sisteminden RAG platformlarına ve bilgisayarlı görü modellerine.', key: 'Öne çıkan projeler' },
  ar: { role: 'طالب هندسة حاسوب', headline: 'أبني أنظمة متكاملة وحلول ذكاء اصطناعي: من نظام معلومات طلاب من الصفر إلى منصات RAG ونماذج الرؤية الحاسوبية.', key: 'أبرز المشاريع' },
};
const KEY_PROJECTS: { name: string; stack: string[]; text: Record<Language, string> }[] = [
  { name: 'EchoScript AI', stack: ['Python', 'RAG', 'NLP', 'Speech-to-Text'], text: {
    en: 'RAG-based platform that analyzes meetings and interviews, with transcription, speaker diarization and sentiment analysis.',
    tr: 'Toplantı ve görüşmeleri analiz eden RAG tabanlı platform: konuşmayı yazıya dökme, konuşmacı ayrımı ve duygu analizi.',
    ar: 'منصة تعتمد على RAG لتحليل الاجتماعات والمقابلات، مع تحويل الكلام إلى نص وتمييز المتحدثين وتحليل المشاعر.' } },
  { name: 'Tunisian Banknotes', stack: ['Python', 'MobileNetV2', 'Google Colab'], text: {
    en: 'Deep learning model that classifies the 15-class Tunisian Banknotes dataset.',
    tr: '15 sınıflı Tunus Banknotları veri setini sınıflandıran derin öğrenme modeli.',
    ar: 'نموذج تعلم عميق يصنف مجموعة بيانات العملة التونسية ذات 15 فئة.' } },
  { name: 'GlobalISTE', stack: ['React', 'Node.js', 'Express', 'Firebase'], text: {
    en: 'Full-stack specifications and web prototypes for an academic journal management platform.',
    tr: 'Akademik dergi yönetim platformu için full-stack proje tanımları ve web prototipleri.',
    ar: 'مواصفات متكاملة ونماذج ويب أولية لمنصة إدارة مجلة أكاديمية.' } },
  { name: 'MQL5 Expert Advisors', stack: ['MQL5', 'MetaTrader 5'], text: {
    en: 'Automated XAUUSD and EURUSD scalping advisors using EMA, RSI and ATR filters.',
    tr: 'EMA, RSI ve ATR filtreleri kullanan otomatik XAUUSD ve EURUSD scalping robotları.',
    ar: 'مستشارون آليون للتداول السريع على XAUUSD و EURUSD بمرشحات EMA و RSI و ATR.' } },
];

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

interface ModuleProps { file: string; title: string; count: string; onClick: () => void; }

const Module: React.FC<ModuleProps> = ({ file, title, count, onClick }) => (
  <button className="card module" onClick={onClick}>
    <span className="bar" dir="ltr"><i /><i /><i /><code>{file}</code></span>
    <span className="info"><b>{title}</b><small>{count}</small></span>
    <ArrowRight size={18} className="arrow" />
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
  renderPosts: (onBack: () => void) => React.ReactNode;
  renderGame: (onBack: () => void) => React.ReactNode;
}

export const Site: React.FC<SiteProps> = ({
  lang, setLang, profile, cvUrl, academics, certificates, skills, contact, announcements,
  courses, projects, blogs, renderPosts, renderGame,
}) => {
  const [page, setPage] = useState(readPage);
  const [copied, setCopied] = useState(false);
  const t = translations[lang];
  const c = COPY[lang];
  const e = ENGINEER[lang];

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
  const category = categories.find(x => x.id === page);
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
        {([[t.about.webTech, skills.web], [t.about.programmingLanguages, skills.programming]] as const).map(([label, list]) => (
          <div key={label} className="card block">
            <h2>{label}</h2>
            <div className="tags">{list.map(s => <span key={s} className="tag">{s}</span>)}</div>
          </div>
        ))}
      </>
    );
  } else if (page === 'education') {
    content = (
      <>
        {heading(c.education)}
        <div className="card block">
          <h2>{academics.degree?.[lang] || t.academics.degree}</h2>
          <p>{academics.uni?.[lang] || t.academics.uni}</p>
          <p>{academics.year?.[lang] || t.academics.year}</p>
        </div>
        <div className="cards">
          {certificates.map(cert => (
            <article key={cert.id} className="card block">
              <h2>{cert.title?.[lang]}</h2>
              <p>{cert.description?.[lang]}</p>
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
  } else if (page === 'posts') {
    content = <div className="dark-panel">{renderPosts(home)}</div>;
  } else if (page === 'game') {
    content = <div className="dark-panel">{renderGame(home)}</div>;
  } else {
    const [lead, ...rest] = (profile.heroDescription?.[lang] || t.hero.description).split(/(?<=[.!؟])\s+/);
    const modules: ModuleProps[] = [
      ...categories.map(x => ({
        file: `${x.id}/`, title: x.label, count: `${x.list.length} ${c.projects}`, onClick: () => go(x.id),
      })),
      { title: c.about, count: `${skills.web.length + skills.programming.length} ${c.items}`, file: 'about.md', onClick: () => go('about') },
      { title: c.education, count: `${certificates.length} ${c.certificates}`, file: 'education.json', onClick: () => go('education') },
      ...(activeCourses.length ? [{ title: t.courses.title, count: `${activeCourses.length} ${c.items}`, file: 'courses/', onClick: () => go('courses') }] : []),
      ...(blogs.length ? [{ title: t.blog.title, count: `${blogs.length} ${c.items}`, file: 'blog/', onClick: () => go('blog') }] : []),
    ];
    content = (
      <>
        <h1 className="headline">{e.headline}</h1>
        <p className="intro">{[lead, ...rest].join(' ')}</p>
        <ul className="stack" dir="ltr">{STACK.map(x => <li key={x}>{x}</li>)}</ul>
        <div className="rule"><span>// {e.key}</span><i /></div>
        <div className="key">
          {KEY_PROJECTS.map((p, i) => (
            <article key={p.name} className="card project">
              <code>{String(i + 1).padStart(2, '0')}</code>
              <h3 dir="ltr">{p.name}</h3>
              <p>{p.text[lang]}</p>
              <div className="tags" dir="ltr">{p.stack.map(x => <span key={x} className="tag">{x}</span>)}</div>
            </article>
          ))}
        </div>
        <div className="rule"><span>// {c.work}</span><i /> {projects.length} {c.projects}</div>
        <div className="modules">
          {modules.map(m => <Module key={m.file} {...m} />)}
        </div>
      </>
    );
  }

  const logo = <button className="logo" onClick={home} dir="ltr"><em>&lt;</em>aimniv<em>/&gt;</em></button>;

  return (
    <div className="site" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {announcements.length > 0 && (
        <div className="ticker">{announcements.map(a => <span key={a.id}>{a.title}: {a.content}</span>)}</div>
      )}
      <div className="shell">
        <aside className="card side">
          {logo}
          <div className="portrait"><img src={profile.avatar} alt={profile.name} /></div>
          <h2 className="greet">{c.hey} <span className="mark">{firstName}</span></h2>
          <p className="role">{e.role}</p>
          <div className="pills">
            <span className="pill"><i /> ISTE</span>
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
              <span className="stat"><b>{certificates.length}</b> {c.certificates}</span>
              <span className="stat" title={c.languageList}><b>3</b> {c.languages}</span>
            </div>
            <div className="links">
              <button className="link" onClick={() => go('posts')}>{t.nav.posts}</button>
              <button className="link" onClick={() => go('game')}>{t.nav.game}</button>
              <button className="link" onClick={() => go('contact')}>{t.nav.contact}</button>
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
