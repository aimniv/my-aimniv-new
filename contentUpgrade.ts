// Brings content saved before the redesign up to the current shape. Anything saved
// from the current admin panel is returned as it is, so edits always stick.
import {
  INITIAL_PROFILE, INITIAL_ACADEMICS, INITIAL_SKILLS, INITIAL_CONTACT,
  OLD_BIO_PARAGRAPHS, OLD_LOCATION, OLD_CERTIFICATES, OLD_LINKEDIN, LIVE_PROJECTS,
  BLOG_POSTS, SAMPLE_POST_TITLES,
} from './constants';
import { SiteContent } from './contentSync';

const OLD_CV_URL = 'https://aimnux.netlify.app/aymen_ibrahim_hmood_cv.pdf';
// The same file without its version: browsers cache it for hours, so a new CV needs a new address.
const UNVERSIONED_CV_URL = '/Aymen_Ibrahim_Hammood_CV.pdf';
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Saved text still spelling the surname the old way. Only the full name is replaced,
// so the email address stays as it is.
const fixName = <T,>(v: T): T => JSON.parse(JSON.stringify(v).replaceAll('Aymen Ibrahim Hmood', 'Aymen Ibrahim Hammood'));

export const upgradeContent = (c: SiteContent): SiteContent => {
  // Only content from before the redesign has no role on the profile.
  const legacy = !c.profile?.role;
  const next: SiteContent = { ...c };
  if (c.profile) {
    const { role, liveCode, codeCard, logo } = INITIAL_PROFILE;
    next.profile = { role, liveCode, codeCard, logo, ...c.profile };
    if (next.profile.cvUrl === UNVERSIONED_CV_URL) next.profile.cvUrl = INITIAL_PROFILE.cvUrl;
    if (legacy) {
      if (!next.profile.cvUrl || next.profile.cvUrl === OLD_CV_URL) next.profile.cvUrl = INITIAL_PROFILE.cvUrl;
      if (same(next.profile.bioParagraphs, OLD_BIO_PARAGRAPHS)) next.profile.bioParagraphs = INITIAL_PROFILE.bioParagraphs;
    }
  }
  // Add the live sites once. The flag is saved with the profile, so deleting one later sticks.
  if (next.profile && !next.profile.liveProjectsAdded && c.projects) {
    const missing = LIVE_PROJECTS.filter(p => !c.projects!.some(x => x.id === p.id || x.demo === p.demo));
    next.projects = [...missing, ...c.projects];
    next.profile = { ...next.profile, liveProjectsAdded: true };
  }
  // Same for the published articles, which replace the sample posts.
  if (next.profile && !next.profile.articlesAdded && c.blogs) {
    const own = c.blogs.filter(x => !SAMPLE_POST_TITLES.includes(x.title?.en) && !BLOG_POSTS.some(a => a.link === x.link));
    next.blogs = [...BLOG_POSTS, ...own];
    next.profile = { ...next.profile, articlesAdded: true };
  }
  // Articles saved before the Aperta links get them; a link cleared in the panel stays empty.
  if (next.blogs) {
    next.blogs = next.blogs.map(x => {
      const known = x.aperta === undefined && BLOG_POSTS.find(a => a.link === x.link);
      return known ? { ...x, aperta: known.aperta } : x;
    });
  }
  if (c.skills) {
    const { aiTools, aiMl, spoken } = INITIAL_SKILLS;
    next.skills = { aiTools, aiMl, spoken, ...c.skills };
  }
  if (c.academics) next.academics = { experience: INITIAL_ACADEMICS.experience, ...c.academics };
  if (c.contact) {
    next.contact = { ...INITIAL_CONTACT, ...c.contact };
    // Saved content still holding the previous LinkedIn address gets the new one.
    if (next.contact.linkedin === OLD_LINKEDIN) next.contact.linkedin = INITIAL_CONTACT.linkedin;
    if (legacy && same(next.contact.location, OLD_LOCATION)) next.contact.location = INITIAL_CONTACT.location;
  }
  if (legacy && c.certificates && same(c.certificates, OLD_CERTIFICATES)) next.certificates = [];
  return fixName(next);
};
