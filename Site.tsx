import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Github, Instagram, Linkedin, Mail, Moon, Sun, Twitter } from 'lucide-react';
import {
  Language, Announcement, Project, BlogPost, SiteProfile, AcademicsInfo,
  CertificateItem, SkillsData, ContactInfo,
} from './types';
import { translations } from './translations';
import './site.css';

const COPY = {
  en: {
    hey: "Hey, I'm", from: 'from', experience: 'Experience', projects: 'Projects', certificates: 'Certificates', allProjects: 'Projects', certsNav: 'Certificates', aboutNav: 'About me',
    languages: 'Languages', work: 'Selected work', items: 'items', web: 'Web Development', backend: 'Backend',
    mobile: 'Mobile Apps', read: 'Read article', about: 'About & Skills', education: 'Education', back: 'Back', copy: 'Copy', copied: 'Copied',
    together: "Let's work together", based: 'Based in', source: 'Source code', view: 'View certificate', demo: 'Live demo',
  },
  tr: {
    hey: 'Merhaba, ben', from: '', experience: 'Deneyim', projects: 'Proje', certificates: 'Sertifika', allProjects: 'Projeler', certsNav: 'Sertifikalar', aboutNav: 'Hakkımda',
    languages: 'Dil', work: 'Seçili çalışmalar', items: 'öğe', web: 'Web Geliştirme', backend: 'Backend',
    mobile: 'Mobil Uygulamalar', read: 'Makaleyi oku', about: 'Hakkımda', education: 'Eğitim', back: 'Geri', copy: 'Kopyala', copied: 'Kopyalandı',
    together: 'Birlikte çalışalım', based: 'Konum:', source: 'Kaynak kod', view: 'Sertifikayı gör', demo: 'Canlı demo',
  },
  ar: {
    hey: 'أهلاً، أنا', from: 'من', experience: 'الخبرة', projects: 'مشروع', certificates: 'شهادة', allProjects: 'المشاريع', certsNav: 'الشهادات', aboutNav: 'عني',
    languages: 'لغات', work: 'أعمال مختارة', items: 'عنصر', web: 'تطوير الويب', backend: 'الواجهات الخلفية',
    mobile: 'تطبيقات الموبايل', read: 'اقرأ المقال', about: 'عني ومهاراتي', education: 'التعليم', back: 'رجوع', copy: 'نسخ', copied: 'تم النسخ',
    together: 'لنعمل معاً', based: 'أقيم في', source: 'الكود المصدري', view: 'عرض الشهادة', demo: 'عرض حي',
  },
};

const readPage = () => window.location.hash.replace(/^#\/?/, '') || 'home';
const isWebLink = (url?: string) => /^https?:\/\//.test(url || '');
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

export const Folder: React.FC<FolderProps> = ({ tone, title, count, images = [], labels = [], onClick }) => (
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
  projects: Project[];
  blogs: BlogPost[];
}

export const Site: React.FC<SiteProps> = ({
  lang, setLang, profile, cvUrl, academics, certificates, skills, contact, announcements,
  projects, blogs,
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

  const firstName = (profile.name || '').split(' ')[0];
  // The name is stored in Latin letters; the Arabic greeting spells it in Arabic.
  const greetName = lang === 'ar' && firstName === 'Aymen' ? 'أيمن' : firstName;
  const city = (contact.location?.[lang] || '').split(/[,،]/)[0];
  // Empty lines typed in the admin panel are dropped here.
  const clean = (list?: string[]) => (list || []).map(x => x.trim()).filter(Boolean);
  const aiTools = clean(skills.aiTools);
  const aiMl = clean(skills.aiMl);
  const web = clean(skills.web);
  const programming = clean(skills.programming);
  const spoken = clean(skills.spoken);
  const experience = academics.experience || [];
  const hasStudy = [academics.degree, academics.uni, academics.year].some(x => x?.[lang]);
  const categories = ([['web', c.web], ['backend', c.backend], ['mobile', c.mobile]] as const)
    .map(([id, label]) => ({ id, label, list: projects.filter(p => p.category === id) }))
    .filter(category => category.list.length > 0);
  const category = page === 'projects' ? { id: 'projects', label: c.allProjects, list: projects } : categories.find(x => x.id === page);
  const paragraphs = clean(profile.bioParagraphs?.[lang]);
  const socials = [
    { name: 'GitHub', url: contact.github, Icon: Github },
    { name: 'LinkedIn', url: contact.linkedin, Icon: Linkedin },
    { name: 'Instagram', url: contact.instagram, Icon: Instagram },
    { name: 'X', url: contact.twitter, Icon: Twitter },
  ].filter(s => s.url);

  const cvButton = cvUrl && (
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

  const hasAbout = !!(profile.bioGreeting?.[lang] || paragraphs.length || experience.length || web.length || programming.length || aiTools.length || aiMl.length);

  let content: React.ReactNode;
  if (category) {
    content = (
      <>
        {heading(category.label, `${category.list.length} ${c.projects}`)}
        <div className="cards">
          {category.list.map(p => (
            <article key={p.id} className="card item">
              {p.image && <img src={p.image} alt="" loading="lazy" />}
              <div className="body">
                <div className="tags">{clean(p.tags).map(tag => <span key={tag} className="tag">{tag}</span>)}</div>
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
        {(profile.bioGreeting?.[lang] || paragraphs.length > 0) && <div className="card block">
          <h2>{profile.bioGreeting?.[lang]}</h2>
          {paragraphs.map((text, i) => <p key={i}>{text}</p>)}
        </div>}
        {experience.length > 0 && <div className="rule">{c.experience} <i /></div>}
        <div className="cards" style={{ marginBottom: 24 }}>
          {experience.map(x => (
            <article key={x.id} className="card block job">
              {x.period && <span className="tag" dir="ltr">{x.period}</span>}
              <h2>{x.role[lang]}</h2>
              <p>{x.org}</p>
            </article>
          ))}
        </div>
        {[
          { label: 'AI Tools', list: aiTools }, { label: 'AI / ML', list: aiMl },
          { label: t.about.webTech, list: web }, { label: t.about.programmingLanguages, list: programming },
        ].filter(group => group.list.length > 0).map(({ label, list }) => (
          <div key={label} className="card block">
            <h2>{label}</h2>
            <div className="tags" dir="ltr">{list.map(x => <span key={x} className="tag">{x}</span>)}</div>
          </div>
        ))}
      </>
    );
  } else if (page === 'education') {
    content = (
      <>
        {heading(`${c.education} · ${c.certsNav}`)}
        {hasStudy && <div className="card block">
          <h2>{academics.degree?.[lang]}</h2>
          <p>{academics.uni?.[lang]}</p>
          <p>{academics.year?.[lang]}</p>
        </div>}
        {certificates.length > 0 && <div className="rule">{c.certsNav} <i /></div>}
        <div className="cards">
          {certificates.map(cert => (
            <article key={cert.id} className="card item">
              {cert.image && <img src={cert.image} alt={cert.title?.[lang]} loading="lazy" />}
              <div className="body">
                {cert.title?.[lang] && <h3>{cert.title[lang]}</h3>}
                {cert.description?.[lang] && <p>{cert.description[lang]}</p>}
                {cert.link && /^https?:\/\//.test(cert.link) && (
                  <div className="actions"><a href={cert.link} target="_blank" rel="noopener noreferrer">{c.view}</a></div>
                )}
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
          {blogs.map(post => {
            const excerpt = post.excerpt[lang] || post.excerpt.en;
            return (
              <article key={post.id} className="card item">
                <div className="body">
                <div className="tags">{[post.category, post.date].filter(Boolean).map((x, i) => <span key={i} className="tag" dir="auto">{x}</span>)}</div>
                <h3 dir="auto">{post.title[lang] || post.title.en || post.title.tr}</h3>
                {excerpt && <p dir="auto">{excerpt}</p>}
                <div className="actions">
                  {isWebLink(post.link) && <a href={post.link} target="_blank" rel="noopener noreferrer">{post.link!.includes('doi.org/') ? 'DOI' : c.read}</a>}
                  {isWebLink(post.aperta) && <a href={post.aperta} target="_blank" rel="noopener noreferrer">Aperta</a>}
                  {post.pdf && <a href={post.pdf} target="_blank" rel="noopener noreferrer">PDF</a>}
                </div>
                </div>
              </article>
            );
          })}
        </div>
      </>
    );
  } else if (page === 'contact') {
    content = (
      <>
        {heading(c.together)}
        <div className="cards">
          {contact.email && <div className="card channel">
            <div className="label"><i><Mail size={18} /></i> {t.contact.emailLabel}</div>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <button className="copy" onClick={() => navigator.clipboard?.writeText(contact.email).then(() => setCopied(true))}>
              {copied ? c.copied : c.copy}
            </button>
          </div>}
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
    const [lead, ...rest] = (profile.heroDescription?.[lang] || '').split(/(?<=[.!؟])\s+/);
    const folders: Omit<FolderProps, 'tone'>[] = [
      ...categories.map(x => ({
        title: x.label, count: `${x.list.length} ${c.projects}`, images: x.list.map(p => p.image).filter(Boolean), onClick: () => go(x.id),
      })),
      ...(hasAbout ? [{ title: c.about, count: `${web.length + programming.length + aiTools.length + aiMl.length} ${c.items}`, labels: ['JS', 'Py', 'C#'], onClick: () => go('about') }] : []),
      ...(hasStudy || certificates.length ? [{ title: c.education, count: certificates.length ? `${certificates.length} ${c.certificates}` : undefined, images: certificates.flatMap(x => x.image ? [x.image] : []), labels: ['🎓', '📜', '🏅'], onClick: () => go('education') }] : []),
      ...(blogs.length ? [{ title: t.blog.title, count: `${blogs.length} ${c.items}`, labels: ['Aa', '✍️', '</>'], onClick: () => go('blog') }] : []),
    ];
    content = (
      <>
        {lead && <p className="intro">{lead} <span>{rest.join(' ')}</span></p>}
        {folders.length > 0 && <div className="rule">{c.work} <i /> {projects.length} {c.projects}</div>}
        <div className="folders">
          {folders.map((folder, i) => <Folder key={folder.title} tone={i} {...folder} />)}
        </div>
        {profile.codeCard?.trim() && (
          <div className="card code" dir="ltr">
            <div className="code-bar"><i /><i /><i /><span>{(firstName || 'code').toLowerCase()}.ts</span></div>
            <pre><code>
              {profile.codeCard.split(/(\bconst\b|'[^'\n]*')/).map((part, i) =>
                part === 'const' ? <b key={i}>{part}</b> : part.startsWith("'") ? <em key={i}>{part}</em> : part)}
            </code></pre>
          </div>
        )}
      </>
    );
  }

  const logo = <button className="logo" onClick={home}>{profile.logo}</button>;

  return (
    <div className={light ? 'site light' : 'site'} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {announcements.length > 0 && (
        <div className="ticker">{announcements.map(a => <span key={a.id}>{a.title}: {a.content}</span>)}</div>
      )}
      <div className="shell">
        <aside className="card side">
          {logo}
          <div className="photo">
            {profile.liveCode?.trim() && <pre className="live-code" aria-hidden="true" dir="ltr">{[0, 1].map(i => <span key={i}>{profile.liveCode + '\n' + profile.liveCode}</span>)}</pre>}
            {profile.avatar && <img className="portrait" src={profile.avatar} alt={profile.name} />}
          </div>
          {firstName && <h2 className="greet">{c.hey}<br /><span className="mark">{greetName}</span></h2>}
          <div className="pills">
            {profile.role?.[lang] && <span className="pill"><i /> {profile.role[lang]}</span>}
            {city && <Clockface city={city} />}
          </div>
          <div className="socials">
            {socials.map(({ name, url, Icon }) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name}><Icon size={18} /></a>
            ))}
            {contact.email && <a href={`mailto:${contact.email}`} aria-label="Email"><Mail size={18} /></a>}
          </div>
        </aside>

        <div className="main">
          <header className="card top">
            <div className="stats">
              {projects.length > 0 && <span className="stat"><b>{projects.length}</b> {c.projects}</span>}
              {certificates.length > 0 && <span className="stat"><b>{certificates.length}</b> {c.certificates}</span>}
              {spoken.length > 0 && <span className="stat" title={spoken.join(' · ')}><b>{spoken.length}</b> {c.languages}</span>}
            </div>
            <div className="links">
              <button className="link" onClick={() => go('projects')}>{c.allProjects}</button>
              <button className="link" onClick={() => go('about')}>{c.aboutNav}</button>
              {blogs.length > 0 && <button className="link" onClick={() => go('blog')}>{t.blog.title}</button>}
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
                {contact.location?.[lang] && <p>{c.based} {contact.location[lang]}</p>}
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
