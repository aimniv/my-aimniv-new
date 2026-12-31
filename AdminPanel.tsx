import React, { useEffect, useState } from 'react';
import {
  Language, Announcement, Project, BlogPost, SiteProfile, AcademicsInfo,
  CertificateItem, ExperienceItem, SkillsData, ContactInfo,
} from './types';
import {
  ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Download, FileText, ImagePlus, LogOut, Moon, Plus,
  Save, Sun, Trash2, Upload,
} from 'lucide-react';
import { Folder } from './Site';
import { ask, tell } from './dialog';
import './site.css';
import './admin.css';

type Set<T> = React.Dispatch<React.SetStateAction<T>>;

export interface AdminPanelProps {
  onLogout: () => void;
  onReturnToPortfolio: () => void;
  announcements: Announcement[]; setAnnouncements: Set<Announcement[]>;
  projects: Project[]; setProjects: Set<Project[]>;
  blogs: BlogPost[]; setBlogs: Set<BlogPost[]>;
  profile: SiteProfile; setProfile: Set<SiteProfile>;
  academics: AcademicsInfo; setAcademics: Set<AcademicsInfo>;
  certificates: CertificateItem[]; setCertificates: Set<CertificateItem[]>;
  skills: SkillsData; setSkills: Set<SkillsData>;
  contact: ContactInfo; setContact: Set<ContactInfo>;
  onSaveAll: () => Promise<boolean>;
}

const LANGS: [Language, string][] = [['tr', 'Türkçe'], ['en', 'English'], ['ar', 'العربية']];
const emptyText = () => ({ tr: '', en: '', ar: '' });

const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const Block: React.FC<{ title?: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <section className="card block">
    {title && <div><h2>{title}</h2>{hint && <p>{hint}</p>}</div>}
    {children}
  </section>
);

const Field: React.FC<{ label: string; value?: string; onChange: (v: string) => void; placeholder?: string; rows?: number; mono?: boolean; rtl?: boolean }> =
  ({ label, value = '', onChange, placeholder, rows, mono, rtl }) => (
    <label className="field">
      <span>{label}</span>
      {rows
        ? <textarea className={mono ? 'mono' : undefined} dir={rtl ? 'rtl' : mono ? 'ltr' : undefined} rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input dir={rtl ? 'rtl' : undefined} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </label>
  );

// The same text in the three site languages, side by side.
const Tri: React.FC<{ label: string; value?: Record<Language, string>; onChange: (v: Record<Language, string>) => void; rows?: number }> =
  ({ label, value = emptyText(), onChange, rows }) => (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
      {LANGS.map(([l, name]) => (
        <Field key={l} label={`${label} (${name})`} value={value[l]} rows={rows} rtl={l === 'ar'} onChange={v => onChange({ ...value, [l]: v })} />
      ))}
    </div>
  );

// One entry per line. Empty lines are ignored by the site.
const Lines: React.FC<{ label: string; value?: string[]; onChange: (v: string[]) => void }> = ({ label, value = [], onChange }) => (
  <Field label={`${label} (her satıra bir tane)`} rows={Math.min(Math.max(value.length + 1, 4), 16)} value={value.join('\n')} onChange={v => onChange(v ? v.split('\n') : [])} />
);

// Click or drop a file. The file is uploaded to storage when the changes are saved.
const PhotoField: React.FC<{ label: string; value?: string; onChange: (v: string) => void; pdf?: boolean }> = ({ label, value = '', onChange, pdf }) => {
  const take = async (file?: File) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024 && (pdf || file.type === 'image/gif')) { tell('Dosya 4 MB\'tan küçük olmalı.'); return; }
    onChange(await readFile(file));
  };
  return (
    <div className="field">
      <span>{label}</span>
      <label className="drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files[0]); }}>
        {value && !pdf ? <img src={value} alt="" /> : pdf ? <FileText size={28} /> : <ImagePlus size={28} />}
        {value ? (pdf ? 'PDF hazır, değiştirmek için tıklayın' : 'Değiştirmek için tıklayın') : (pdf ? 'PDF yükle' : 'Fotoğraf yükle')}
        {value.startsWith('data:') && <small>Kaydedince yayınlanır</small>}
        <input type="file" hidden accept={pdf ? 'application/pdf' : 'image/jpeg,image/png,image/webp,image/gif'} onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      <div className="bar" style={{ marginTop: 8 }}>
        {value && !value.startsWith('data:') && <a className="ghost" href={value} target="_blank" rel="noopener noreferrer">Aç</a>}
        {value && <button type="button" className="ghost danger" onClick={() => onChange('')}><Trash2 size={14} /> {pdf ? 'PDF\'i kaldır' : 'Fotoğrafı kaldır'}</button>}
      </div>
    </div>
  );
};

// A list of records: open one to edit it, reorder, delete one or all.
function Items<T extends { id: number | string }>({ list, setList, create, addLabel, summary, extra, children }: {
  list: T[]; setList: Set<T[]>; create: () => T; addLabel: string;
  summary: (item: T) => { title?: string; note?: string; image?: string };
  extra?: React.ReactNode;
  children: (item: T, change: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState<T['id'] | null>(null);
  const move = (index: number, step: number) => setList(current => {
    const next = [...current];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    return next;
  });
  return (
    <>
      <div className="bar">
        <button className="btn" onClick={() => { const item = create(); setList(current => [item, ...current]); setOpen(item.id); }}>
          <Plus size={16} /> {addLabel}
        </button>
        {extra}
        {list.length > 0 && (
          <button className="ghost danger" style={{ marginInlineStart: 'auto' }} onClick={async () => { if (await ask(`Listedeki ${list.length} kaydın hepsi silinsin mi?`)) setList([]); }}>
            <Trash2 size={14} /> Tümünü sil
          </button>
        )}
      </div>
      {list.length === 0 && <div className="card empty">Henüz bir şey yok. Yukarıdaki düğmeyle ekleyin.</div>}
      {list.map((item, index) => {
        const { title, note, image } = summary(item);
        return (
          <section key={item.id} className="card block">
            <div className="row-head">
              <button className="open" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? null : item.id)}>
                {image ? <img src={image} alt="" /> : <span className="noimg" />}
                <span style={{ minWidth: 0 }}><b>{title || 'Başlıksız'}</b><small>{note}</small></span>
                <ChevronDown size={18} style={{ marginInlineStart: 'auto', flex: 'none' }} />
              </button>
              <button className="ghost" aria-label="Yukarı taşı" disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={14} /></button>
              <button className="ghost" aria-label="Aşağı taşı" disabled={index === list.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14} /></button>
              <button className="ghost danger" aria-label="Sil" onClick={async () => { if (await ask('Bu kayıt silinsin mi?')) setList(current => current.filter(x => x.id !== item.id)); }}><Trash2 size={14} /></button>
            </div>
            {open === item.id && children(item, patch => setList(current => current.map(x => x.id === item.id ? { ...x, ...patch } : x)))}
          </section>
        );
      })}
    </>
  );
}

export const AdminPanel: React.FC<AdminPanelProps> = props => {
  const {
    onLogout, onReturnToPortfolio, onSaveAll,
    announcements, setAnnouncements, projects, setProjects, blogs, setBlogs, profile, setProfile,
    academics, setAcademics, certificates, setCertificates, skills, setSkills, contact, setContact,
  } = props;

  const [tab, setTab] = useState('dash');
  const [light, setLight] = useState(() => localStorage.getItem('site_theme') === 'light');
  const toggleTheme = () => {
    localStorage.setItem('site_theme', light ? 'dark' : 'light');
    setLight(!light);
  };
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(false);

  // Unsaved-changes tracking: compare with what was last loaded or saved.
  const content = { profile, academics, certificates, skills, contact, announcements, projects, blogs };
  const snapshot = JSON.stringify(content);
  const [saved, setSaved] = useState<string | null>(snapshot);
  useEffect(() => { if (saved === null) setSaved(snapshot); }, [saved, snapshot]);
  const dirty = saved !== null && saved !== snapshot;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = async () => {
    if (isSaving) return;
    setIsSaving(true);
    const ok = await onSaveAll();
    setIsSaving(false);
    if (ok) {
      setSaved(null);
      setToast(true);
      setTimeout(() => setToast(false), 2500);
    }
  };

  const experience = academics.experience || [];
  const setExperience: Set<ExperienceItem[]> = update => setAcademics(a => ({
    ...a, experience: typeof update === 'function' ? update(a.experience || []) : update,
  }));

  const exportBackup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-yedek-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        if (data.profile) setProfile(data.profile);
        if (data.academics) setAcademics(data.academics);
        if (data.certificates) setCertificates(data.certificates);
        if (data.skills) setSkills(data.skills);
        if (data.contact) setContact(data.contact);
        if (data.announcements) setAnnouncements(data.announcements);
        if (data.projects) setProjects(data.projects);
        if (data.blogs) setBlogs(data.blogs);
        tell('Yedek yüklendi. Kalıcı olması için "Değişiklikleri Kaydet" düğmesine basın.');
      } catch {
        tell('Geçersiz JSON dosyası!');
      }
    };
    reader.readAsText(file);
  };

  // Empties every section so the site can be filled again from scratch. Nothing is final until saved.
  const clearAll = async () => {
    if (!await ask('Sitedeki BÜTÜN içerik (yazılar, fotoğraflar, listeler) silinsin mi? Kaydetmeden kalıcı olmaz.')) return;
    setProfile({
      name: '', title: '', signature: '', avatar: '', cvUrl: '', logo: '', liveCode: '', codeCard: '', liveProjectsAdded: true, articlesAdded: true,
      role: emptyText(), heroGreeting: emptyText(), heroDescription: emptyText(), bioGreeting: emptyText(),
      bioParagraphs: { tr: [], en: [], ar: [] },
    });
    setAcademics({ degree: emptyText(), uni: emptyText(), year: emptyText(), experience: [] });
    setContact({ email: '', github: '', linkedin: '', instagram: '', twitter: '', location: emptyText(), nationality: emptyText() });
    setSkills({ web: [], programming: [], aiTools: [], aiMl: [], spoken: [] });
    setProjects([]); setCertificates([]); setBlogs([]); setAnnouncements([]);
  };

  // Every chosen photo becomes its own certificate.
  const addCertificatePhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const images = await Promise.all(files.map(readFile));
    setCertificates(current => [
      ...images.map((image, i) => ({ id: Date.now() + i, title: emptyText(), description: emptyText(), link: '', image })),
      ...current,
    ]);
  };

  const tabs: { id: string; label: string; icon: string; count?: number }[] = [
    { id: 'dash', label: 'Genel Bakış', icon: '🏠' },
    { id: 'profile', label: 'Profil & Fotoğraf', icon: '🙂' },
    { id: 'projects', label: 'Projeler', icon: '🗂️', count: projects.length },
    { id: 'certificates', label: 'Sertifikalar', icon: '📜', count: certificates.length },
    { id: 'education', label: 'Eğitim & Deneyim', icon: '🎓', count: experience.length },
    { id: 'skills', label: 'Yetenekler & Diller', icon: '🧠' },
    { id: 'code', label: 'Kod Animasyonu', icon: '💻' },
    { id: 'blogs', label: 'Makaleler', icon: '✍️', count: blogs.length },
    { id: 'announcements', label: 'Duyuru Bandı', icon: '📣', count: announcements.length },
    { id: 'contact', label: 'İletişim & Sosyal', icon: '✉️' },
    { id: 'backup', label: 'Yedek & Temizlik', icon: '🧹' },
  ];
  const current = tabs.find(x => x.id === tab)!;

  return (
    <div className={light ? 'site adm light' : 'site adm'}>
      {toast && <div className="toast">Kaydedildi. Sitede yayında.</div>}
      <div className="shell">
        <aside className="card side">
          <span className="logo">{profile.logo || 'PANEL'}</span>
          <div className="who">
            {profile.avatar && <img src={profile.avatar} alt="" />}
            <div><b>{profile.name || 'Yönetim'}</b><small>Yönetim paneli</small></div>
          </div>
          <nav className="menu">
            {tabs.map(x => (
              <button key={x.id} aria-current={tab === x.id ? 'page' : undefined} onClick={() => setTab(x.id)}>
                <span aria-hidden="true">{x.icon}</span> {x.label} {!!x.count && <em>{x.count}</em>}
              </button>
            ))}
          </nav>
          <div className="side-actions">
            <button className="ghost" onClick={onReturnToPortfolio}><ArrowLeft size={15} /> Siteyi gör</button>
            <button className="ghost danger" onClick={async () => { if (!dirty || await ask('Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?', 'Evet, çık')) onLogout(); }}>
              <LogOut size={15} /> Çıkış
            </button>
          </div>
        </aside>

        <div className="main">
          <header className="card top">
            <span className="stat"><b>{current.label}</b></span>
            <div className="links">
              {dirty && <span className="dirty">Kaydedilmemiş değişiklik var</span>}
              <button className="theme" onClick={toggleTheme} aria-label={light ? 'Koyu mod' : 'Açık mod'}>{light ? <Moon size={16} /> : <Sun size={16} />}</button>
              <button className="btn" onClick={save} disabled={isSaving}><Save size={15} /> {isSaving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}</button>
            </div>
          </header>

          <main className="page">
            {tab === 'dash' && (
              <div className="folders">
                {tabs.slice(1).map((x, i) => (
                  <Folder key={x.id} tone={i} title={x.label} count={x.count === undefined ? undefined : `${x.count} kayıt`} labels={[x.icon, x.icon, x.icon]} onClick={() => setTab(x.id)} />
                ))}
              </div>
            )}

            {tab === 'profile' && (
              <>
                <Block title="Fotoğraf ve CV">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <PhotoField label="Profil fotoğrafı" value={profile.avatar} onChange={avatar => setProfile(p => ({ ...p, avatar }))} />
                    <PhotoField label="CV (PDF)" pdf value={profile.cvUrl} onChange={cvUrl => setProfile(p => ({ ...p, cvUrl }))} />
                  </div>
                </Block>
                <Block title="Temel bilgiler">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Field label="Ad Soyad (ilk kelime ana sayfada görünür)" value={profile.name} onChange={name => setProfile({ ...profile, name })} />
                    <Field label="Logo yazısı" value={profile.logo} onChange={logo => setProfile({ ...profile, logo })} />
                  </div>
                  <Tri label="Ünvan" value={profile.role} onChange={role => setProfile({ ...profile, role })} />
                  <Tri label="Ana sayfa cümlesi" rows={3} value={profile.heroDescription} onChange={heroDescription => setProfile({ ...profile, heroDescription })} />
                </Block>
                <Block title="Hakkımda" hint="Paragrafları boş bir satırla ayırın.">
                  <Tri label="Selam" value={profile.bioGreeting} onChange={bioGreeting => setProfile({ ...profile, bioGreeting })} />
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                    {LANGS.map(([l, name]) => (
                      <Field
                        key={l} label={`Biyografi (${name})`} rows={10} rtl={l === 'ar'}
                        value={(profile.bioParagraphs?.[l] || []).join('\n\n')}
                        onChange={v => setProfile({ ...profile, bioParagraphs: { ...profile.bioParagraphs, [l]: v ? v.split('\n\n') : [] } })}
                      />
                    ))}
                  </div>
                </Block>
              </>
            )}

            {tab === 'projects' && (
              <Items<Project>
                list={projects} setList={setProjects} addLabel="Yeni proje"
                summary={p => ({ title: p.title.tr || p.title.en, note: p.category, image: p.image })}
                create={() => ({ id: Date.now(), title: emptyText(), description: emptyText(), tags: [], category: 'web', github: '', demo: '', image: '' })}
              >
                {(p, change) => (
                  <>
                    <PhotoField label="Proje fotoğrafı" value={p.image} onChange={image => change({ image })} />
                    <Tri label="Başlık" value={p.title} onChange={title => change({ title })} />
                    <Tri label="Açıklama" rows={3} value={p.description} onChange={description => change({ description })} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <label className="field">
                        <span>Klasör</span>
                        <select value={p.category} onChange={e => change({ category: e.target.value as Project['category'] })}>
                          <option value="web">Web</option>
                          <option value="backend">Backend</option>
                          <option value="mobile">Mobil</option>
                        </select>
                      </label>
                      <Field label="Teknolojiler (virgülle)" value={p.tags.join(',')} onChange={v => change({ tags: v.split(',') })} />
                      <Field label="GitHub bağlantısı" value={p.github} placeholder="https://github.com/aimniv/..." onChange={github => change({ github })} />
                      <Field label="Canlı demo bağlantısı" value={p.demo} placeholder="https://..." onChange={demo => change({ demo })} />
                    </div>
                  </>
                )}
              </Items>
            )}

            {tab === 'certificates' && (
              <Items<CertificateItem>
                list={certificates} setList={setCertificates} addLabel="Boş sertifika"
                summary={x => ({ title: x.title?.tr || x.title?.en, note: x.image ? 'Fotoğraflı' : 'Fotoğraf yok', image: x.image })}
                create={() => ({ id: Date.now(), title: emptyText(), description: emptyText(), link: '', image: '' })}
                extra={(
                  <label className="btn" style={{ cursor: 'pointer' }}>
                    <ImagePlus size={16} /> Sertifika fotoğrafı ekle
                    <input type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={addCertificatePhotos} />
                  </label>
                )}
              >
                {(cert, change) => (
                  <>
                    <PhotoField label="Sertifika fotoğrafı" value={cert.image} onChange={image => change({ image })} />
                    <Tri label="Başlık" value={cert.title} onChange={title => change({ title })} />
                    <Tri label="Açıklama" value={cert.description} onChange={description => change({ description })} />
                    <Field label="Sertifika bağlantısı" value={cert.link} placeholder="https://..." onChange={link => change({ link })} />
                  </>
                )}
              </Items>
            )}

            {tab === 'education' && (
              <>
                <Block title="Eğitim">
                  <Tri label="Bölüm" value={academics.degree} onChange={degree => setAcademics({ ...academics, degree })} />
                  <Tri label="Üniversite" value={academics.uni} onChange={uni => setAcademics({ ...academics, uni })} />
                  <Tri label="Yıl" value={academics.year} onChange={year => setAcademics({ ...academics, year })} />
                </Block>
                <Items<ExperienceItem>
                  list={experience} setList={setExperience} addLabel="Yeni deneyim"
                  summary={x => ({ title: x.role.tr || x.role.en, note: [x.org, x.period].filter(Boolean).join(' · ') })}
                  create={() => ({ id: Date.now(), period: '', org: '', role: emptyText() })}
                >
                  {(x, change) => (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Field label="Tarih" value={x.period} placeholder="07/2025 – 09/2025" onChange={period => change({ period })} />
                        <Field label="Kurum" value={x.org} onChange={org => change({ org })} />
                      </div>
                      <Tri label="Görev" value={x.role} onChange={role => change({ role })} />
                    </>
                  )}
                </Items>
              </>
            )}

            {tab === 'skills' && (
              <Block>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Lines label="AI Araçları" value={skills.aiTools} onChange={aiTools => setSkills({ ...skills, aiTools })} />
                  <Lines label="AI / ML" value={skills.aiMl} onChange={aiMl => setSkills({ ...skills, aiMl })} />
                  <Lines label="Web Teknolojileri" value={skills.web} onChange={web => setSkills({ ...skills, web })} />
                  <Lines label="Programlama Dilleri" value={skills.programming} onChange={programming => setSkills({ ...skills, programming })} />
                  <Lines label="Konuştuğum Diller" value={skills.spoken} onChange={spoken => setSkills({ ...skills, spoken })} />
                </div>
              </Block>
            )}

            {tab === 'code' && (
              <Block title="Sitedeki kodlar" hint="Boş bırakırsanız sitede görünmez.">
                <Field label="Fotoğrafın arkasında akan kod" rows={16} mono value={profile.liveCode} onChange={liveCode => setProfile({ ...profile, liveCode })} />
                <Field label="Ana sayfanın altındaki kod kartı" rows={11} mono value={profile.codeCard} onChange={codeCard => setProfile({ ...profile, codeCard })} />
              </Block>
            )}

            {tab === 'blogs' && (
              <Items<BlogPost>
                list={blogs} setList={setBlogs} addLabel="Yeni makale"
                summary={x => ({ title: x.title.tr || x.title.en, note: x.date })}
                create={() => ({ id: Date.now(), title: emptyText(), excerpt: emptyText(), date: new Date().toISOString().split('T')[0], category: '', link: '', aperta: '', pdf: '' })}
              >
                {(post, change) => (
                  <>
                    <Tri label="Başlık" value={post.title} onChange={title => change({ title })} />
                    <Tri label="Özet" rows={3} value={post.excerpt} onChange={excerpt => change({ excerpt })} />
                    <Field label="Makale bağlantısı (DOI vb.)" value={post.link} placeholder="https://doi.org/..." onChange={link => change({ link })} />
                    <Field label="Aperta bağlantısı" value={post.aperta} placeholder="https://aperta.ulakbim.gov.tr/records/..." onChange={aperta => change({ aperta })} />
                    <PhotoField label="Makale dosyası (PDF)" pdf value={post.pdf} onChange={pdf => change({ pdf })} />
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Kategori" value={post.category} onChange={category => change({ category })} />
                      <Field label="Tarih" value={post.date} onChange={date => change({ date })} />
                    </div>
                  </>
                )}
              </Items>
            )}

            {tab === 'announcements' && (
              <Items<Announcement>
                list={announcements} setList={setAnnouncements} addLabel="Yeni duyuru"
                summary={x => ({ title: x.title, note: x.status === 'published' ? 'Sitede görünüyor' : 'Gizli' })}
                create={() => ({ id: Date.now().toString(), title: '', content: '', date: new Date().toLocaleDateString('tr-TR'), status: 'published' })}
              >
                {(ann, change) => (
                  <>
                    <Field label="Başlık" value={ann.title} onChange={title => change({ title })} />
                    <Field label="Metin" value={ann.content} onChange={text => change({ content: text })} />
                    <label className="bar">
                      <input type="checkbox" checked={ann.status === 'published'} onChange={e => change({ status: e.target.checked ? 'published' : 'draft' })} />
                      Sitede göster
                    </label>
                  </>
                )}
              </Items>
            )}

            {tab === 'contact' && (
              <Block title="İletişim" hint="Boş bıraktığınız alan sitede görünmez.">
                <Field label="E-posta" value={contact.email} onChange={email => setContact({ ...contact, email })} />
                <Tri label="Konum" value={contact.location} onChange={location => setContact({ ...contact, location })} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Field label="GitHub" value={contact.github} onChange={github => setContact({ ...contact, github })} />
                  <Field label="LinkedIn" value={contact.linkedin} onChange={linkedin => setContact({ ...contact, linkedin })} />
                  <Field label="Instagram" value={contact.instagram} onChange={instagram => setContact({ ...contact, instagram })} />
                  <Field label="X (Twitter)" value={contact.twitter} onChange={twitter => setContact({ ...contact, twitter })} />
                </div>
              </Block>
            )}

            {tab === 'backup' && (
              <>
                <Block title="Yedek" hint="Tüm içeriği bir dosyaya indirin veya o dosyadan geri yükleyin.">
                  <div className="bar">
                    <button className="btn" onClick={exportBackup}><Download size={16} /> Yedek indir</button>
                    <label className="ghost">
                      <Upload size={15} /> Yedek yükle
                      <input type="file" accept=".json" hidden onChange={importBackup} />
                    </label>
                  </div>
                </Block>
                <Block title="Sıfırdan başla" hint="Bütün listeleri, yazıları ve fotoğrafları boşaltır. Önce yedek indirin. Kaydedene kadar site değişmez.">
                  <div className="bar">
                    <button className="ghost danger" onClick={clearAll}><Trash2 size={15} /> Tüm içeriği sil</button>
                  </div>
                </Block>
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
