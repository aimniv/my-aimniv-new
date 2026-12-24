import React, { useEffect, useState } from 'react';
import {
  Language, Announcement, Project, BlogPost, SiteProfile, AcademicsInfo,
  CertificateItem, ExperienceItem, SkillsData, ContactInfo,
} from './types';
import {
  LayoutDashboard, Megaphone, Layers, Edit3, User, Award, Code, AtSign, Settings, LogOut, Plus,
  Trash2, Save, Check, ArrowLeft, Download, Upload, Briefcase, Terminal,
} from 'lucide-react';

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
const INPUT = 'w-full bg-black/30 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:border-orange-500';
const LABEL = 'text-[10px] font-black uppercase text-zinc-500 tracking-wider block mb-1.5';
const emptyText = () => ({ tr: '', en: '', ar: '' });

const Card: React.FC<{ title?: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <section className="p-6 bg-zinc-900/50 border border-white/5 rounded-3xl space-y-4">
    {title && (
      <div>
        <h3 className="text-lg font-black uppercase tracking-tight text-orange-500">{title}</h3>
        {hint && <p className="text-xs text-zinc-400">{hint}</p>}
      </div>
    )}
    {children}
  </section>
);

const Field: React.FC<{ label: string; value?: string; onChange: (v: string) => void; placeholder?: string; rows?: number; code?: boolean; rtl?: boolean }> =
  ({ label, value = '', onChange, placeholder, rows, code, rtl }) => (
    <label className="block">
      <span className={LABEL}>{label}</span>
      {rows
        ? <textarea className={`${INPUT} leading-relaxed ${code ? 'font-mono text-xs' : ''}`} dir={rtl ? 'rtl' : code ? 'ltr' : undefined} rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input className={INPUT} dir={rtl ? 'rtl' : undefined} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </label>
  );

// The same text in the three site languages, side by side.
const Tri: React.FC<{ label: string; value?: Record<Language, string>; onChange: (v: Record<Language, string>) => void; rows?: number }> =
  ({ label, value = emptyText(), onChange, rows }) => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      {LANGS.map(([l, name]) => (
        <Field key={l} label={`${label} (${name})`} value={value[l]} rows={rows} rtl={l === 'ar'} onChange={v => onChange({ ...value, [l]: v })} />
      ))}
    </div>
  );

// One entry per line. Empty lines are ignored by the site.
const Lines: React.FC<{ label: string; value?: string[]; onChange: (v: string[]) => void }> = ({ label, value = [], onChange }) => (
  <Field label={`${label} (her satıra bir tane)`} rows={Math.min(Math.max(value.length + 1, 4), 16)} value={value.join('\n')} onChange={v => onChange(v.split('\n'))} />
);

const ImageField: React.FC<{ label: string; value?: string; onChange: (v: string) => void }> = ({ label, value = '', onChange }) => {
  const upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };
  return (
    <div className="flex items-end gap-3">
      {value && <img src={value} alt="" className="w-20 h-20 rounded-xl object-cover border border-white/10 shrink-0" />}
      <div className="flex-1 min-w-0">
        <Field label={label} value={value.startsWith('data:') ? '' : value} placeholder={value.startsWith('data:') ? 'Yeni resim seçildi, kaydedin' : 'https://...'} onChange={onChange} />
      </div>
      <label className="px-4 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold cursor-pointer shrink-0">
        Resim Yükle
        <input type="file" accept="image/*" className="hidden" onChange={upload} />
      </label>
    </div>
  );
};

// A list of records with add and delete.
function Items<T extends { id: number | string }>({ list, setList, create, addLabel, children }: {
  list: T[]; setList: Set<T[]>; create: () => T; addLabel: string;
  children: (item: T, change: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  return (
    <>
      <button onClick={() => setList(current => [create(), ...current])} className="flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-500 rounded-xl text-xs font-black uppercase">
        <Plus size={14} /> {addLabel}
      </button>
      {list.length === 0 && <p className="text-center py-10 text-zinc-500 text-sm">Henüz bir şey eklenmedi.</p>}
      {list.map(item => (
        <Card key={item.id}>
          {children(item, patch => setList(current => current.map(x => x.id === item.id ? { ...x, ...patch } : x)))}
          <button
            onClick={() => { if (confirm('Bu kayıt silinsin mi?')) setList(current => current.filter(x => x.id !== item.id)); }}
            className="flex items-center gap-2 px-3 py-2 text-red-400 hover:bg-red-500/10 rounded-xl text-xs font-bold"
          >
            <Trash2 size={14} /> Sil
          </button>
        </Card>
      ))}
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
        alert('Yedek yüklendi. Kalıcı olması için "Değişiklikleri Kaydet" düğmesine basın.');
      } catch {
        alert('Geçersiz JSON dosyası!');
      }
    };
    reader.readAsText(file);
  };

  const tabs = [
    { id: 'dash', label: 'Genel Bakış', icon: LayoutDashboard },
    { id: 'profile', label: 'Profil & Biyografi', icon: User },
    { id: 'projects', label: 'Projeler', icon: Layers, count: projects.length },
    { id: 'experience', label: 'Deneyim', icon: Briefcase, count: experience.length },
    { id: 'academics', label: 'Eğitim & Sertifikalar', icon: Award, count: certificates.length },
    { id: 'skills', label: 'Yetenekler & Diller', icon: Code },
    { id: 'code', label: 'Kod Animasyonu', icon: Terminal },
    { id: 'blogs', label: 'Blog & Yazılar', icon: Edit3, count: blogs.length },
    { id: 'announcements', label: 'Duyuru Bandı', icon: Megaphone, count: announcements.length },
    { id: 'contact', label: 'İletişim & Sosyal', icon: AtSign },
    { id: 'backup', label: 'Yedekleme', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col md:flex-row font-jakarta antialiased">
      {toast && (
        <div className="fixed top-6 right-6 z-[100] flex items-center gap-3 px-6 py-4 bg-green-600 rounded-2xl shadow-2xl">
          <Check size={20} /> <span className="font-black text-sm">Kaydedildi. Sitede yayında.</span>
        </div>
      )}

      <aside className="w-full md:w-72 bg-zinc-900/60 border-r border-white/5 p-5 flex flex-col justify-between gap-6 shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-white/5">
            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center font-black text-lg">A</div>
            <h2 className="font-black text-sm uppercase tracking-wider">Yönetim Paneli</h2>
          </div>
          <nav className="flex flex-col gap-1">
            {tabs.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${tab === id ? 'bg-orange-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
              >
                <span className="flex items-center gap-3"><Icon size={16} /> {label}</span>
                {!!count && <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-white/10">{count}</span>}
              </button>
            ))}
          </nav>
        </div>
        <div className="pt-4 border-t border-white/5 space-y-2">
          <button onClick={onReturnToPortfolio} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold">
            <ArrowLeft size={16} /> Siteyi Gör
          </button>
          <button
            onClick={() => { if (!dirty || confirm('Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?')) onLogout(); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-red-400 hover:bg-red-500/10 rounded-xl text-xs font-bold"
          >
            <LogOut size={16} /> Güvenli Çıkış
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-10 overflow-y-auto md:max-h-screen">
        <div className="sticky top-0 z-10 bg-zinc-950 flex flex-wrap justify-between items-center gap-4 mb-8 py-4 border-b border-white/5">
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tight">{tabs.find(x => x.id === tab)?.label}</h1>
          <div className="flex items-center gap-4">
            {dirty && <span className="text-xs font-bold text-amber-400">Kaydedilmemiş değişiklik var</span>}
            <button onClick={save} disabled={isSaving} className="flex items-center gap-2 px-6 py-3.5 bg-orange-600 hover:bg-orange-500 rounded-2xl font-black text-xs uppercase tracking-wider disabled:opacity-60">
              <Save size={16} /> {isSaving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {tab === 'dash' && (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                ['projects', 'Projeler', projects.length], ['experience', 'Deneyim', experience.length],
                ['academics', 'Sertifikalar', certificates.length], ['skills', 'AI Araçları', (skills.aiTools || []).filter(Boolean).length],
                ['blogs', 'Blog Yazıları', blogs.length], ['announcements', 'Duyurular', announcements.length],
              ].map(([id, label, value]) => (
                <button key={id} onClick={() => setTab(id as string)} className="text-left p-6 bg-zinc-900/50 border border-white/5 hover:border-orange-600/40 rounded-3xl">
                  <p className={LABEL}>{label}</p>
                  <p className="text-3xl font-black">{value}</p>
                </button>
              ))}
            </div>
          )}

          {tab === 'profile' && (
            <>
              <Card title="Temel Bilgiler">
                <Field label="Ad Soyad (ilk kelime ana sayfada görünür)" value={profile.name} onChange={name => setProfile({ ...profile, name })} />
                <Tri label="Ünvan" value={profile.role} onChange={role => setProfile({ ...profile, role })} />
                <ImageField label="Profil Fotoğrafı" value={profile.avatar} onChange={avatar => setProfile(p => ({ ...p, avatar }))} />
                <Field label="CV Bağlantısı" value={profile.cvUrl} onChange={cvUrl => setProfile({ ...profile, cvUrl })} />
              </Card>
              <Card title="Ana Sayfa Cümlesi">
                <Tri label="Cümle" rows={3} value={profile.heroDescription} onChange={heroDescription => setProfile({ ...profile, heroDescription })} />
              </Card>
              <Card title="Hakkımda" hint="Paragrafları boş bir satırla ayırın.">
                <Tri label="Selam" value={profile.bioGreeting} onChange={bioGreeting => setProfile({ ...profile, bioGreeting })} />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                  {LANGS.map(([l, name]) => (
                    <Field
                      key={l} label={`Biyografi (${name})`} rows={10} rtl={l === 'ar'}
                      value={(profile.bioParagraphs?.[l] || []).join('\n\n')}
                      onChange={v => setProfile({ ...profile, bioParagraphs: { ...profile.bioParagraphs, [l]: v.split('\n\n') } })}
                    />
                  ))}
                </div>
              </Card>
            </>
          )}

          {tab === 'projects' && (
            <Items<Project>
              list={projects} setList={setProjects} addLabel="Yeni Proje"
              create={() => ({ id: Date.now(), title: emptyText(), description: emptyText(), tags: [], category: 'web', github: '', demo: '', image: '' })}
            >
              {(p, change) => (
                <>
                  <Tri label="Başlık" value={p.title} onChange={title => change({ title })} />
                  <Tri label="Açıklama" rows={3} value={p.description} onChange={description => change({ description })} />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="block">
                      <span className={LABEL}>Klasör</span>
                      <select className={`${INPUT} bg-zinc-800`} value={p.category} onChange={e => change({ category: e.target.value as Project['category'] })}>
                        <option value="web">Web</option>
                        <option value="backend">Backend</option>
                        <option value="mobile">Mobil</option>
                      </select>
                    </label>
                    <Field label="Teknolojiler (virgülle)" value={p.tags.join(',')} onChange={v => change({ tags: v.split(',') })} />
                    <Field label="GitHub Bağlantısı" value={p.github} placeholder="https://github.com/aimniv/..." onChange={github => change({ github })} />
                    <Field label="Canlı Demo Bağlantısı" value={p.demo} placeholder="https://..." onChange={demo => change({ demo })} />
                  </div>
                  <ImageField label="Proje Görseli" value={p.image} onChange={image => change({ image })} />
                </>
              )}
            </Items>
          )}

          {tab === 'experience' && (
            <Items<ExperienceItem>
              list={experience} setList={setExperience} addLabel="Yeni Deneyim"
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
          )}

          {tab === 'academics' && (
            <>
              <Card title="Eğitim">
                <Tri label="Bölüm" value={academics.degree} onChange={degree => setAcademics({ ...academics, degree })} />
                <Tri label="Üniversite" value={academics.uni} onChange={uni => setAcademics({ ...academics, uni })} />
                <Tri label="Yıl" value={academics.year} onChange={year => setAcademics({ ...academics, year })} />
              </Card>
              <Items<CertificateItem>
                list={certificates} setList={setCertificates} addLabel="Yeni Sertifika"
                create={() => ({ id: Date.now(), title: emptyText(), description: emptyText(), link: '', image: '' })}
              >
                {(cert, change) => (
                  <>
                    <Tri label="Başlık" value={cert.title} onChange={title => change({ title })} />
                    <Tri label="Açıklama" value={cert.description} onChange={description => change({ description })} />
                    <Field label="Sertifika Bağlantısı" value={cert.link} placeholder="https://..." onChange={link => change({ link })} />
                    <ImageField label="Sertifika Görseli" value={cert.image} onChange={image => change({ image })} />
                  </>
                )}
              </Items>
            </>
          )}

          {tab === 'skills' && (
            <Card>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Lines label="AI Araçları" value={skills.aiTools} onChange={aiTools => setSkills({ ...skills, aiTools })} />
                <Lines label="AI / ML" value={skills.aiMl} onChange={aiMl => setSkills({ ...skills, aiMl })} />
                <Lines label="Web Teknolojileri" value={skills.web} onChange={web => setSkills({ ...skills, web })} />
                <Lines label="Programlama Dilleri" value={skills.programming} onChange={programming => setSkills({ ...skills, programming })} />
                <Lines label="Konuştuğum Diller" value={skills.spoken} onChange={spoken => setSkills({ ...skills, spoken })} />
              </div>
            </Card>
          )}

          {tab === 'code' && (
            <Card hint="Boş bırakırsanız sitede görünmez." title="Sitedeki Kodlar">
              <Field label="Fotoğrafın arkasında akan kod" rows={16} code value={profile.liveCode} onChange={liveCode => setProfile({ ...profile, liveCode })} />
              <Field label="Ana sayfanın altındaki kod kartı" rows={11} code value={profile.codeCard} onChange={codeCard => setProfile({ ...profile, codeCard })} />
            </Card>
          )}

          {tab === 'blogs' && (
            <Items<BlogPost>
              list={blogs} setList={setBlogs} addLabel="Yeni Yazı"
              create={() => ({ id: Date.now(), title: emptyText(), excerpt: emptyText(), date: new Date().toISOString().split('T')[0], category: '' })}
            >
              {(post, change) => (
                <>
                  <Tri label="Başlık" value={post.title} onChange={title => change({ title })} />
                  <Tri label="Özet" rows={3} value={post.excerpt} onChange={excerpt => change({ excerpt })} />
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
              list={announcements} setList={setAnnouncements} addLabel="Yeni Duyuru"
              create={() => ({ id: Date.now().toString(), title: '', content: '', date: new Date().toLocaleDateString('tr-TR'), status: 'published' })}
            >
              {(ann, change) => (
                <>
                  <Field label="Başlık" value={ann.title} onChange={title => change({ title })} />
                  <Field label="Metin" value={ann.content} onChange={text => change({ content: text })} />
                  <label className="flex items-center gap-2 text-xs font-bold text-zinc-300">
                    <input type="checkbox" checked={ann.status === 'published'} onChange={e => change({ status: e.target.checked ? 'published' : 'draft' })} />
                    Sitede göster
                  </label>
                </>
              )}
            </Items>
          )}

          {tab === 'contact' && (
            <Card title="İletişim">
              <Field label="E-posta" value={contact.email} onChange={email => setContact({ ...contact, email })} />
              <Tri label="Konum" value={contact.location} onChange={location => setContact({ ...contact, location })} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="GitHub" value={contact.github} onChange={github => setContact({ ...contact, github })} />
                <Field label="LinkedIn" value={contact.linkedin} onChange={linkedin => setContact({ ...contact, linkedin })} />
                <Field label="Instagram" value={contact.instagram} onChange={instagram => setContact({ ...contact, instagram })} />
                <Field label="X (Twitter)" value={contact.twitter} onChange={twitter => setContact({ ...contact, twitter })} />
              </div>
            </Card>
          )}

          {tab === 'backup' && (
            <Card title="Yedekleme" hint="Tüm içeriği bir dosyaya indirin veya o dosyadan geri yükleyin.">
              <div className="flex flex-wrap gap-3">
                <button onClick={exportBackup} className="flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-black uppercase">
                  <Download size={16} /> Yedek İndir
                </button>
                <label className="flex items-center gap-2 px-5 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-black uppercase cursor-pointer">
                  <Upload size={16} /> Yedek Yükle
                  <input type="file" accept=".json" className="hidden" onChange={importBackup} />
                </label>
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};
