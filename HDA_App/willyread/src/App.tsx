import { useEffect, useMemo, useRef, useState } from "react";
import {
  Home,
  BookOpen,
  Headphones,
  Users,
  User2,
  Search,
  Globe2,
  Sun,
  Moon,
  Star,
  Music4,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  ShoppingCart,
  Shield,
  X,
  Maximize2,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DBUser } from "@/lib/db";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { db, seedIfEmpty } from "@/lib/db";

const API_BASE = (import.meta as any).env?.VITE_API_BASE as string | undefined;

type Language = "fr" | "en";

type Chapter = { id: string; title: string; paragraphs: string[]; audio?: string };

type Attachment = { id?: number; bookId: string; chapterId?: string; type: 'image'|'video'|'audio'|'illustration'; title?: string; url: string; lang?: Language|'any' };

type Book = {
  id: string;
  title: string;
  subtitle?: string;
  series?: string;
  languages: Language[];
  tags: string[];
  availability: { ebook?: boolean; audiobook?: boolean; music?: boolean; physicalLink?: string };
  rating?: number;
  cover?: string;
  description: string;
  illustrations?: string[];
  chapters?: Chapter[];
};

type Track = { id: string; title: string; url: string; theme: string; cover?: string };

type Playlist = { id: string; title: string; theme: string; tracks: Track[] };

type Prefs = { lang: Language; theme: "light" | "dark"; kids: boolean };

type Review = { name: string; rating: number; comment: string; ts: number };

const DICT: Record<Language, Record<string, string>> = {
  fr: {
    Accueil: "Accueil",
    Bibliothèque: "Bibliothèque",
    Audio: "Audio",
    Communauté: "Communauté",
    Profil: "Profil",
    Rechercher: "Rechercher",
    Lire: "Lire",
    Écouter: "Écouter",
    Acheter: "Acheter",
    Ambiance: "Ambiance",
    Disponible: "Disponible",
    langues: "langues",
    Collections: "Collections",
    Nouveautés: "Nouveautés",
    Playlists: "Playlists",
    ToutVoir: "Tout voir",
    ModeJeunesse: "Mode jeunesse",
    Thème: "Thème",
    Clair: "Clair",
    Sombre: "Sombre",
    TailleTexte: "Taille du texte",
    Signet: "Ajouter un signet",
    Fermer: "Fermer",
    Avis: "Avis",
    VotreNom: "Votre nom",
    VotreAvis: "Votre avis",
    Publier: "Publier",
    Noter: "Noter",
    Citation: "Citation",
    GénérerImage: "Générer l'image",
    Lecture: "Lecture",
    VoirPlus: "Voir plus",
    AucunRésultat: "Aucun résultat",
    Continuer: "Continuer",
    Langue: "Langue",
    Paramètres: "Paramètres",
    Déconnexion: "Déconnexion",
    Connexion: "Connexion",
    AcheterSurAmazon: "Acheter sur Amazon KDP",
    Livres: "Livres",
    KidsSetTitle: "Définir un mot de passe parental",
    KidsSetDesc: "Ce mot de passe sera requis pour activer/désactiver le mode jeunesse.",
    KidsPassword: "Mot de passe",
    KidsConfirm: "Confirmer le mot de passe",
    Valider: "Valider",
    Annuler: "Annuler",
    KidsErrMatch: "Les mots de passe ne correspondent pas",
    KidsErrShort: "Le mot de passe doit contenir au moins 4 caractères",
    KidsEnterTitle: "Saisir le mot de passe parental",
    Incorrect: "Incorrect",
    CollectionsView: "Collections",
    EffacerFiltre: "Effacer le filtre",
    MasquerBarreAudio: "Masquer",
    OuvrirLecteur: "Ouvrir le lecteur",
    "S'inscrire": "S'inscrire",
    Nom: "Nom",
    Email: "Email",
    MotDePasse: "Mot de passe",
  },
  en: {
    Accueil: "Home",
    Bibliothèque: "Library",
    Audio: "Audio",
    Communauté: "Community",
    Profil: "Profile",
    Rechercher: "Search",
    Lire: "Read",
    Écouter: "Listen",
    Acheter: "Buy",
    Ambiance: "Ambience",
    Disponible: "Available",
    langues: "languages",
    Collections: "Collections",
    Nouveautés: "New",
    Playlists: "Playlists",
    ToutVoir: "See all",
    ModeJeunesse: "Kids mode",
    Thème: "Theme",
    Clair: "Light",
    Sombre: "Dark",
    TailleTexte: "Text size",
    Signet: "Bookmark",
    Fermer: "Close",
    Avis: "Reviews",
    VotreNom: "Your name",
    VotreAvis: "Your review",
    Publier: "Post",
    Noter: "Rate",
    Citation: "Quote",
    GénérerImage: "Generate image",
    Lecture: "Reading",
    VoirPlus: "See more",
    AucunRésultat: "No results",
    Continuer: "Continue",
    Langue: "Language",
    Paramètres: "Settings",
    Déconnexion: "Sign out",
    Connexion: "Sign in",
    AcheterSurAmazon: "Buy on Amazon KDP",
    Livres: "Books",
    KidsSetTitle: "Set a parental password",
    KidsSetDesc: "This password will be required to toggle kids mode on/off.",
    KidsPassword: "Password",
    KidsConfirm: "Confirm password",
    Valider: "Confirm",
    Annuler: "Cancel",
    KidsErrMatch: "Passwords don't match",
    KidsErrShort: "Password must be at least 4 characters",
    KidsEnterTitle: "Enter parental password",
    Incorrect: "Incorrect",
    CollectionsView: "Collections",
    EffacerFiltre: "Clear filter",
    MasquerBarreAudio: "Hide",
    OuvrirLecteur: "Open player",
    "S'inscrire": "Sign up",
    Nom: "Name",
    Email: "Email",
    MotDePasse: "Password",
  },
};

function cn(...a: Array<string | undefined | false>) {
  return a.filter(Boolean).join(" ");
}

const safeGet = (k: string) => {
  try { return localStorage.getItem(k); } catch { return null; }
};
const safeSet = (k: string, v: string) => {
  try { localStorage.setItem(k, v); } catch {}
};

const SAMPLE_TRACKS: Track[] = [
  { id: "t1", title: "Tambours de l'indépendance", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", theme: "Révolution", cover: "https://images.unsplash.com/photo-1528701800489-20be3c20f35c?q=80&w=1200&auto=format&fit=crop" },
  { id: "t2", title: "Chants des héroïnes", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", theme: "Femmes inspirantes", cover: "https://images.unsplash.com/photo-1549880338-65ddcdfd017b?q=80&w=1200&auto=format&fit=crop" },
  { id: "t3", title: "Palais de Gao", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", theme: "Empires africains", cover: "https://images.unsplash.com/photo-1542623024-a797a755b8bd?q=80&w=1200&auto=format&fit=crop" },
  { id: "t4", title: "Veillée des conteurs", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", theme: "Contes", cover: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?q=80&w=1200&auto=format&fit=crop" },
];

const PLAYLISTS: Playlist[] = [
  { id: "p1", title: "Révolutions", theme: "Révolution", tracks: [SAMPLE_TRACKS[0], SAMPLE_TRACKS[2]] },
  { id: "p2", title: "Femmes inspirantes", theme: "Femmes inspirantes", tracks: [SAMPLE_TRACKS[1]] },
  { id: "p3", title: "Empires africains", theme: "Empires africains", tracks: [SAMPLE_TRACKS[2]] },
  { id: "p4", title: "Enfance & Contes", theme: "Contes", tracks: [SAMPLE_TRACKS[3]] },
];

const HERO_SLIDES = [
  { id: "h1", img: "https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=1600&auto=format&fit=crop", title: "WILLY REGIT ENT.", text: "Lecture • musique • histoire" },
  { id: "h2", img: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?q=80&w=1600&auto=format&fit=crop", title: "HÉROS D’AFRIQUE", text: "Illustrations, playlists et audiobooks" },
  { id: "h3", img: "https://images.unsplash.com/photo-1519337265831-281ec6cc8514?q=80&w=1600&auto=format&fit=crop", title: "Clubs & communautés", text: "Citations, avis, clubs de lecture" },
];

const BOOKS: Book[] = [
  {
    id: "b1",
    title: "HÉROS D’AFRIQUE: Pères de l’indépendance",
    subtitle: "Biographies illustrées",
    series: "HÉROS D’AFRIQUE",
    languages: ["fr", "en"],
    tags: ["Histoire", "Biographies", "Afrique"],
    availability: { ebook: true, music: true, physicalLink: "https://amazon.com" },
    rating: 4.8,
    cover: "linear-gradient(135deg,#0b1221,#1f3c88)",
    description:
      "Des portraits vivants des leaders de l’indépendance africaine, enrichis d’illustrations et d’ambiances sonores.",
    chapters: [
      { id: "c1", title: "Au seuil des libertés", paragraphs: [
        "L’Afrique s’éveille au rythme des tambours et des voix qui réclament justice.",
        "Dans chaque capitale, des silhouettes se dressent, portent l’espérance et affrontent la nuit.",
        "Les voix se répondent d’un rivage à l’autre et la marche devient histoire."], audio: SAMPLE_TRACKS[0].url },
      { id: "c2", title: "Construire la nation", paragraphs: [
        "L’indépendance ouvre les pages blanches de la nation.",
        "Il faut écrire avec patience, débat et élan collectif.",
        "Les cicatrices demeurent mais l’avenir se dessine au présent."], audio: SAMPLE_TRACKS[2].url },
    ],
  },
  {
    id: "b2",
    title: "Femmes battantes",
    subtitle: "Figures de courage",
    series: "HÉROS D’AFRIQUE",
    languages: ["fr", "en"],
    tags: ["Femmes", "Inspiration"],
    availability: { music: true, ebook: false, physicalLink: "https://amazon.com" },
    rating: 4.7,
    cover: "linear-gradient(135deg,#2a0f1e,#a23b72)",
    description: "Des parcours de femmes qui changent le monde, portés par des ambiances musicales.",
  },
  {
    id: "b3",
    title: "Rois légendaires",
    subtitle: "Empires et royaumes",
    series: "HÉROS D’AFRIQUE",
    languages: ["fr"],
    tags: ["Empires", "Culture"],
    availability: { audiobook: true, physicalLink: "https://amazon.com" },
    rating: 4.6,
    cover: "linear-gradient(135deg,#0f2a26,#0e7a62)",
    description: "Une traversée des empires, palais et lignages qui ont façonné l’histoire.",
  },
  {
    id: "b4",
    title: "Héritage révolutionnaire",
    subtitle: "Chronologies et cartes",
    series: "HÉROS D’AFRIQUE",
    languages: ["fr", "en"],
    tags: ["Chronologies", "Cartes"],
    availability: { ebook: true, music: false, physicalLink: "https://amazon.com" },
    rating: 4.5,
    cover: "linear-gradient(135deg,#22160a,#c58c1f)",
    description: "Frises chronologiques et cartes pour situer événements et figures majeures.",
    chapters: [
      { id: "c1", title: "Repères", paragraphs: [
        "Des repères nets permettent d’habiter le temps et de lire le monde.",
        "L’histoire se fait boussole quand elle raconte les visages et leurs liens."], },
    ],
  },
];

const ATTACHMENTS: Attachment[] = [
  { bookId: 'b1', type: 'image', title: 'Affiche de l’époque', url: 'https://images.unsplash.com/photo-1545987796-200677ee1011?q=80&w=1600&auto=format&fit=crop', lang: 'any' },
  { bookId: 'b1', type: 'video', title: 'Discours historique', url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', lang: 'any' },
  { bookId: 'b1', type: 'audio', title: 'Discours audio', url: SAMPLE_TRACKS[0].url, lang: 'fr' },
  { bookId: 'b4', type: 'illustration', title: 'Carte ancienne', url: 'https://images.unsplash.com/photo-1470167290877-7d5d3446de4c?q=80&w=1600&auto=format&fit=crop', lang: 'any' },
];

const LOGO_LIGHT = 'https://cdn.jsdelivr.net/gh/willyregit/willyread@main/assets/LogoWillyRead-Black.png'
const LOGO_DARK = 'https://cdn.jsdelivr.net/gh/willyregit/willyread@main/assets/LogoWillyRead-White.png'

export default function App() {
  const [prefs, setPrefs] = useState<Prefs>(() => {
    const s = safeGet("willyread_prefs");
    return s ? JSON.parse(s) : { lang: "fr", theme: "dark", kids: false };
  });
  const [tab, setTab] = useState<"accueil" | "bibliotheque" | "audio" | "communaute" | "profil">("accueil");
  const [query, setQuery] = useState("");
  const [book, setBook] = useState<Book | null>(null);
  const [showBook, setShowBook] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [fontSize, setFontSize] = useState(18);
  const [readerTheme, setReaderTheme] = useState<"light" | "dark" | "sepia">("dark");

  const [libraryMode, setLibraryMode] = useState<"books" | "collections">("books");
  const [seriesFilter, setSeriesFilter] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<DBUser | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() => safeGet('willyread_onboarded') !== '1');

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioBarHidden, setAudioBarHidden] = useState<boolean>(() => safeGet("willyread_audio_bar_hidden") === "1");
  const audioRef = useRef<HTMLAudioElement>(null);

  const [reviews, setReviews] = useState<Record<string, Review[]>>(() => {
    const s = safeGet("willyread_reviews");
    return s ? JSON.parse(s) : {};
  });

  // Kids password modal states
  const [kidsHash, setKidsHash] = useState<string | null>(() => safeGet("willyread_kids_pwd"));
  const [pwdMode, setPwdMode] = useState<"set" | "verify" | null>(null);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwd1, setPwd1] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [pwdErr, setPwdErr] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", prefs.theme === "dark");
    safeSet("willyread_prefs", JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    const uid = safeGet('willyread_user');
    if (uid) { db.users.get(Number(uid)).then(u => u && setCurrentUser(u)); }
  }, []);

  useEffect(() => {
    // Seed DB on first run
    seedIfEmpty({
      books: BOOKS.map(b => ({ id: b.id, title: b.title, series: b.series, languages: b.languages, rating: b.rating, cover: b.cover, description: b.description })),
      tracks: SAMPLE_TRACKS.map(t => ({ id: t.id, title: t.title, url: t.url, theme: t.theme, cover: t.cover })),
      attachments: ATTACHMENTS.map(a => ({ ...a, createdAt: Date.now() }))
    }).catch(()=>{})
  }, []);

  const getSid = () => {
    let s = safeGet('wr_sid');
    if (!s) { s = Math.random().toString(16).slice(2)+Math.random().toString(16).slice(2); safeSet('wr_sid', s); }
    return s;
  }
  const track = (path: string) => {
    if (!API_BASE) return; // pas encore déployé
    const payload = {
      sid: getSid(),
      path,
      referrer: document.referrer || null,
      lang: prefs.lang,
      screen_w: window.innerWidth,
      screen_h: window.innerHeight,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
    };
    fetch(`${API_BASE}/analytics/track`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) }).catch(()=>{});
  }
  useEffect(() => { track('/'+tab); }, [tab]);
  useEffect(() => { if (showBook && book) track('/book/'+book.id); }, [showBook, book?.id]);

  useEffect(() => { safeSet("willyread_reviews", JSON.stringify(reviews)); }, [reviews]);

  useEffect(() => {
    if (!audioRef.current) return;
    const el = audioRef.current;
    const onTime = () => setCurrentTime(el.currentTime || 0);
    const onMeta = () => setDuration(el.duration || 0);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("ended", () => setIsPlaying(false));
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
    };
  }, []);

  useEffect(() => {
    if (!audioRef.current) return;
    if (currentTrack) {
      audioRef.current.src = currentTrack.url;
      if (isPlaying) audioRef.current.play().catch(() => {});
    }
  }, [currentTrack]);

  useEffect(() => {
    if (!audioRef.current) return;
    if (isPlaying) audioRef.current.play().catch(() => {}); else audioRef.current.pause();
  }, [isPlaying]);

  const t = (k: string) => DICT[prefs.lang][k] ?? k;

  const ensureOnboarded = () => { setOnboardingOpen(false); safeSet('willyread_onboarded','1'); setAuthOpen(true); };

  const registerEmail = async (name: string, email: string, password: string) => {
    const exists = await db.users.where('email').equals(email).first();
    if (exists) throw new Error('Email déjà utilisé');
    const passwordHash = await hash(password);
    const id = await db.users.add({ name, email, provider: 'email', passwordHash, createdAt: Date.now() });
    const user = await db.users.get(id);
    if (user) { setCurrentUser(user); safeSet('willyread_user', String(id)); setAuthOpen(false); setOnboardingOpen(false); }
  };

  const loginEmail = async (email: string, password: string) => {
    const user = await db.users.where('email').equals(email).first();
    if (!user || !user.passwordHash) throw new Error('Compte introuvable');
    const ok = (await hash(password)) === user.passwordHash; if (!ok) throw new Error('Mot de passe invalide');
    setCurrentUser(user); safeSet('willyread_user', String(user.id)); setAuthOpen(false); setOnboardingOpen(false);
  };

  const socialLogin = async (provider: 'google'|'facebook'|'apple') => {
    const email = `${provider}-${Date.now()}@willyread.local`;
    const id = await db.users.add({ email, name: provider.toUpperCase(), provider, createdAt: Date.now() });
    const user = await db.users.get(id);
    if (user) { setCurrentUser(user); safeSet('willyread_user', String(id)); setAuthOpen(false); setOnboardingOpen(false); }
  };

  const tabs = useMemo(() => {
    const base = [
      { key: "accueil", label: t("Accueil"), icon: Home },
      { key: "bibliotheque", label: t("Bibliothèque"), icon: BookOpen },
      { key: "audio", label: t("Audio"), icon: Headphones },
      ...(prefs.kids ? [] : [{ key: "communaute", label: t("Communauté"), icon: Users } as const]),
      { key: "profil", label: t("Profil"), icon: User2 },
    ] as const;
    return base as any;
  }, [prefs.lang, prefs.kids]);

  const filtered = useMemo(() => {
    let items = BOOKS;
    if (seriesFilter) items = items.filter(b => b.series === seriesFilter);
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        (b.subtitle?.toLowerCase().includes(q) ?? false) ||
        b.tags.join(" ").toLowerCase().includes(q) ||
        (b.series?.toLowerCase().includes(q) ?? false)
    );
  }, [query, seriesFilter]);

  const startReading = (b: Book, idx = 0) => {
    setBook(b);
    setChapterIndex(idx);
    setReaderOpen(true);
  };

  const startListening = (url?: string, tr?: Track) => {
    if (tr) setCurrentTrack(tr);
    else if (!url && !currentTrack && SAMPLE_TRACKS.length) setCurrentTrack(SAMPLE_TRACKS[0]);
    else if (url) setCurrentTrack({ id: "current", title: "Ambiance", url, theme: "custom" });
    setIsPlaying(true);
    setAudioBarHidden(false); safeSet("willyread_audio_bar_hidden","0");
    setTab("audio");
  };

  const toggleTrack = (tr: Track) => {
    if (!currentTrack || currentTrack.id !== tr.id) {
      setCurrentTrack(tr);
      setIsPlaying(true);
      setAudioBarHidden(false); safeSet("willyread_audio_bar_hidden","0");
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const formatTime = (s: number) => {
    if (!isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const ss = Math.floor(s % 60).toString().padStart(2, "0");
    return `${m}:${ss}`;
  };

  // Kids password helpers
  const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
  const hash = async (text: string) => {
    try {
      const enc = new TextEncoder().encode(text);
      const buf = await crypto.subtle.digest("SHA-256", enc);
      return hex(buf);
    } catch {
      return btoa(text); // fallback
    }
  };

  const handleKidsToggle = async () => {
    if (!kidsHash) { setPwdMode("set"); setPwdOpen(true); setPwdErr(null); setPwd1(""); setPwd2(""); return; }
    setPwdMode("verify"); setPwdOpen(true); setPwdErr(null); setPwd1(""); setPwd2("");
  };

  const submitSetPwd = async () => {
    if (pwd1.length < 4) { setPwdErr(t("KidsErrShort")); return; }
    if (pwd1 !== pwd2) { setPwdErr(t("KidsErrMatch")); return; }
    const h = await hash(pwd1);
    safeSet("willyread_kids_pwd", h);
    setKidsHash(h);
    setPwdOpen(false);
    setPrefs({ ...prefs, kids: true });
  };

  const submitVerifyPwd = async () => {
    const h = await hash(pwd1);
    if (h !== kidsHash) { setPwdErr(t("Incorrect")); return; }
    setPwdOpen(false);
    setPrefs({ ...prefs, kids: !prefs.kids });
  };

  const BookCard = ({ b }: { b: Book }) => (
    <div className="rounded-xl p-4 card-glass hover:shadow-md transition">
      <div className="h-40 w-full rounded-lg" style={{ background: b.cover }} />
      <div className="mt-3 space-y-1">
        <div className="text-sm text-muted-foreground">{b.series}</div>
        <div className="text-base font-semibold">{b.title}</div>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1"><Star size={14} className="text-yellow-400" /> {b.rating?.toFixed(1)}</span>
          <span className="opacity-60">•</span>
          <span>
            {t("Disponible")} {b.languages.length} {t("langues")}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          {b.availability.ebook && (
            <Button size="sm" onClick={() => startReading(b)} className="bg-primary/90 hover:bg-primary">
              <BookOpen size={16} className="mr-1" /> {t("Lire")}
            </Button>
          )}
          {b.availability.audiobook && (
            <Button size="sm" variant="outline" onClick={() => startListening(SAMPLE_TRACKS[0].url)}>
              <Headphones size={16} className="mr-1" /> {t("Écouter")}
            </Button>
          )}
          {b.availability.music && (
            <Button size="sm" variant="ghost" onClick={() => startListening(SAMPLE_TRACKS[0].url)}>
              <Music4 size={16} className="mr-1" /> {t("Ambiance")}
            </Button>
          )}
          {b.availability.physicalLink && (
            <a href={b.availability.physicalLink} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline">
                <ShoppingCart size={16} className="mr-1" /> {t("Acheter")}
              </Button>
            </a>
          )}
        </div>
      </div>
      <button className="mt-3 text-sm text-primary" onClick={() => { setBook(b); setShowBook(true); }}>{t("VoirPlus")}</button>
    </div>
  );

  const Header = () => (
    <header className="sticky top-0 z-30 border-b bg-background/70 backdrop-blur">
      <div className="mx-auto max-w-screen-sm px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src={prefs.theme==='dark'?LOGO_DARK:LOGO_LIGHT} alt="Willyread" className="h-8 w-auto" />
            <div className="font-serif text-2xl brand leading-none">Willyread</div>
          </div>
          <div className="flex items-center gap-2">
            {audioBarHidden && currentTrack && (
              <Button size="icon" variant="outline" title={t("OuvrirLecteur")} onClick={() => { setAudioBarHidden(false); safeSet("willyread_audio_bar_hidden","0"); }}>
                <Music4 size={18} />
              </Button>
            )}
            <div className="hidden sm:flex items-center gap-2">
              <Globe2 size={18} className="opacity-80" />
              <select
                value={prefs.lang}
                onChange={(e) => setPrefs({ ...prefs, lang: e.target.value as Language })}
                className="rounded-md border bg-transparent px-2 py-1 text-sm"
              >
                <option value="fr">FR</option>
                <option value="en">EN</option>
              </select>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setPrefs({ ...prefs, theme: prefs.theme === "dark" ? "light" : "dark" })}>
              {prefs.theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <Button variant={prefs.kids ? "default" : "outline"} size="sm" onClick={handleKidsToggle}>
              <Shield size={16} className="mr-1" /> {t("ModeJeunesse")}
            </Button>
          </div>
        </div>
        <div className="mt-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" size={18} />
            <input
              placeholder={`${t("Rechercher")}…`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border bg-card px-9 py-2 text-sm"
            />
          </div>
        </div>
      </div>
    </header>
  );

  const Onboarding = () => {
    const slides = [
      { img: HERO_SLIDES[0].img, title: 'Lire, écouter, explorer', text: 'Ebooks, audiobooks, ambiances musicales et contenus interactifs' },
      { img: HERO_SLIDES[1].img, title: 'HÉROS D’AFRIQUE', text: 'Biographies, chronologies, cartes et illustrations originales' },
      { img: HERO_SLIDES[2].img, title: 'Communauté', text: 'Citations à partager, avis, clubs de lecture' },
      { img: HERO_SLIDES[0].img, title: 'Prêt ?', text: 'Crée ton compte et commence l’aventure Willyread' },
    ]
    const [api, setApi] = useState<any>(null)
    const [index, setIndex] = useState(0)
    useEffect(() => { if (!api) return; const onSel = () => setIndex(api.selectedScrollSnap()); api.on('select', onSel); const id = setInterval(()=>api?.scrollNext(), 3500); return ()=>{ clearInterval(id); api.off?.('select', onSel) } }, [api])
    return (
      <div className="fixed inset-0 z-[60] bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-screen-sm px-4 py-6">
          <div className="flex justify-end"><button className="text-sm opacity-80" onClick={()=>{ ensureOnboarded(); }}>{t('Continuer')}</button></div>
          <div className="rounded-2xl overflow-hidden">
            <Carousel setApi={setApi} opts={{ loop: true }}>
              <CarouselContent>
                {slides.map((s, i) => (
                  <CarouselItem key={i}>
                    <div className="relative h-80 w-full overflow-hidden rounded-2xl">
                      <img src={s.img} className="h-full w-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                      <div className="absolute left-5 bottom-6 text-white">
                        <div className="text-2xl font-serif">{s.title}</div>
                        <div className="text-sm opacity-90 max-w-md">{s.text}</div>
                      </div>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious />
              <CarouselNext />
            </Carousel>
            <div className="mt-3 flex items-center justify-center gap-2">
              {slides.map((_, i) => (<span key={i} className={cn('h-1.5 w-1.5 rounded-full', i===index?'bg-primary':'bg-white/30')} />))}
            </div>
          </div>
          <div className="mt-6 grid gap-2">
            <Button onClick={()=>{ ensureOnboarded(); }}>{t('Continuer')}</Button>
            <Button variant="outline" onClick={()=>setAuthOpen(true)}>{t('Connexion')}</Button>
          </div>
        </div>
      </div>
    )
  }

  const Hero = () => {
    const [api, setApi] = useState<any>(null)
    const [index, setIndex] = useState(0)
    useEffect(() => {
      if (!api) return
      const onSel = () => setIndex(api.selectedScrollSnap())
      api.on('select', onSel)
      const id = setInterval(()=>{ if (api) api.scrollNext(); }, 4500)
      return () => { clearInterval(id); api.off?.('select', onSel) }
    }, [api])
    return (
      <div className="rounded-2xl overflow-hidden">
        <Carousel setApi={setApi} opts={{ loop: true }}>
          <CarouselContent>
            {HERO_SLIDES.map((s) => (
              <CarouselItem key={s.id}>
                <div className="relative h-48 w-full overflow-hidden rounded-2xl">
                  <img src={s.img} alt="slide" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                  <div className="absolute left-5 top-5 text-white">
                    <div className="text-xs uppercase tracking-widest/relaxed opacity-90">{s.title}</div>
                    <h1 className="mt-1 font-serif text-2xl sm:text-3xl">{s.text}</h1>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
        <div className="mt-2 flex items-center justify-center gap-2">
          {HERO_SLIDES.map((_, i) => (
            <span key={i} className={cn("h-1.5 w-1.5 rounded-full", i===index? 'bg-primary' : 'bg-white/30')} />
          ))}
        </div>
      </div>
    )
  };

  const HomePage = () => (
    <div className="mx-auto max-w-screen-sm space-y-6 px-4 py-4">
      <Hero />

      <Section title={t("Nouveautés")} onViewAll={() => { setSeriesFilter(null); setLibraryMode("books"); setTab("bibliotheque"); }}>
        <div className="grid grid-cols-2 gap-4">
          {filtered.slice(0, 4).map((b) => (
            <BookCard key={b.id} b={b} />
          ))}
        </div>
      </Section>

      <Section title={t("Collections")} onViewAll={() => { setSeriesFilter(null); setLibraryMode("collections"); setTab("bibliotheque"); }}>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {Array.from(new Set(BOOKS.map((b) => b.series))).map((s) => (
            <div key={s} className="min-w-[70%] rounded-xl p-5 card-glass">
              <div className="text-sm opacity-70">Collection</div>
              <div className="text-lg font-semibold">{s}</div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {BOOKS.filter((b) => b.series === s).slice(0, 3).map((b) => (
                  <div key={b.id} onClick={() => { setBook(b); setShowBook(true); }} className="h-20 rounded-lg cursor-pointer" style={{ background: b.cover }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t("Playlists")} onViewAll={() => setTab("audio")}>
        <div className="grid grid-cols-2 gap-4">
          {PLAYLISTS.map((p) => (
            <div key={p.id} className="rounded-xl p-4 card-glass">
              <div className="text-sm opacity-70">{p.title}</div>
              <div className="mt-2 flex items-center gap-2 text-primary"><Music4 size={16} /> {p.tracks.length} tracks</div>
              <Button className="mt-3 w-full" onClick={() => { setTab("audio"); setCurrentTrack(p.tracks[0]); setIsPlaying(true); }}>{t("Écouter")}</Button>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );

  const LibraryPage = () => (
    <div className="mx-auto max-w-screen-sm space-y-4 px-4 py-4">
      <div className="flex items-center gap-2">
        <Button size="sm" variant={libraryMode === "books" ? "default" : "outline"} onClick={() => setLibraryMode("books")}>{t("Livres")}</Button>
        <Button size="sm" variant={libraryMode === "collections" ? "default" : "outline"} onClick={() => setLibraryMode("collections")}>{t("CollectionsView")}</Button>
        {seriesFilter && (
          <Button size="sm" variant="ghost" onClick={() => setSeriesFilter(null)}>{t("EffacerFiltre")}</Button>
        )}
      </div>

      {libraryMode === "books" ? (
        <>
          {filtered.length === 0 && (
            <div className="text-center text-sm opacity-70">{t("AucunRésultat")}</div>
          )}
          <div className="grid grid-cols-2 gap-4 pt-2">
            {filtered.map((b) => (
              <BookCard key={b.id} b={b} />
            ))}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-3 pt-2">
          {Array.from(new Set(BOOKS.map(b => b.series))).map((s) => (
            <div key={s} className="rounded-xl p-4 card-glass cursor-pointer" onClick={() => { setSeriesFilter(s || null); setLibraryMode("books"); }}>
              <div className="text-sm opacity-70">Collection</div>
              <div className="text-lg font-semibold">{s}</div>
              <div className="mt-2 flex gap-2">
                {BOOKS.filter(b => b.series === s).slice(0, 4).map((b) => (
                  <div key={b.id} className="h-16 w-20 rounded-lg" style={{ background: b.cover }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const AudioPage = () => (
    <div className="mx-auto max-w-screen-sm space-y-6 px-4 py-4">
      <div className="rounded-xl p-4 card-glass">
        <div className="flex items-center gap-2 text-lg font-semibold"><Headphones size={18} /> {t("Audio")}</div>
        <div className="mt-3 grid grid-cols-1 gap-3">
          {SAMPLE_TRACKS.map((tr) => {
            const isCur = currentTrack?.id === tr.id;
            return (
              <div key={tr.id} className="flex items-center justify-between gap-3 rounded-lg border bg-card p-3" onClick={() => toggleTrack(tr)}>
                <div className="flex items-center gap-3">
                  <img src={tr.cover} className="h-10 w-10 rounded object-cover"/>
                  <div>
                    <div className="font-medium">{tr.title}</div>
                    <div className="text-xs opacity-70">{tr.theme}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); toggleTrack(tr); }}>
                    {isCur && isPlaying ? <Pause size={18} /> : <Play size={18} />}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="text-sm font-semibold opacity-80">{t("Playlists")}</div>
        {PLAYLISTS.map((p) => (
          <div key={p.id} className="rounded-xl p-4 card-glass">
            <div className="font-medium">{p.title}</div>
            <div className="mt-2 flex items-center gap-2 text-sm opacity-80">
              <Music4 size={16} /> {p.tracks.length} tracks
            </div>
            <div className="mt-2 flex gap-2">
              {p.tracks.map((tr) => {
                const isCur = currentTrack?.id === tr.id;
                return (
                  <Button key={tr.id} variant={isCur ? "default" : "outline"} size="sm" onClick={() => toggleTrack(tr)}>
                    {isCur && isPlaying ? <Pause size={16} /> : <Play size={16} />}
                    <span className="ml-1">{tr.title}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const CommunityPage = () => (
    <div className="mx-auto max-w-screen-sm space-y-6 px-4 py-4">
      <div className="rounded-xl p-4 card-glass">
        <div className="text-lg font-semibold flex items-center gap-2"><Users size={18} /> {t("Communauté")}</div>
        <div className="mt-3 grid grid-cols-1 gap-3">
          {BOOKS.map((b) => (
            <div key={b.id} className="rounded-lg border bg-card p-3">
              <div className="font-medium">{b.title}</div>
              <ReviewBox bookId={b.id} />
              <ReviewList bookId={b.id} />
            </div>
          ))}
        </div>
      </div>

      <QuoteMaker />

      <div className="rounded-xl p-4 card-glass">
        <div className="font-semibold">Club de lecture</div>
        <div className="mt-2 text-sm opacity-80">Discussion thématique mensuelle. Prochaine session: dernier samedi du mois, 18:00 GMT.</div>
      </div>
    </div>
  );

  const ProfilePage = () => (
    <div className="mx-auto max-w-screen-sm space-y-6 px-4 py-4">
      <div className="rounded-xl p-4 card-glass">
        <div className="text-lg font-semibold flex items-center gap-2"><User2 size={18} /> {t("Profil")}</div>
        <div className="mt-3 grid gap-3">
          {currentUser ? (
            <>
              <div className="text-sm opacity-80">{currentUser.email}</div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => { safeSet('willyread_user',''); setCurrentUser(null); safeSet('willyread_onboarded','0'); setAuthOpen(false); setOnboardingOpen(true); }}>{t('Déconnexion')}</Button>
              </div>
              {currentUser.provider === 'email' && (
                <ChangePassword />
              )}
            </>
          ) : (
            <div className="text-sm opacity-80">Non connecté</div>
          )}
          <div className="grid grid-cols-2 items-center gap-2">
            <div className="text-sm opacity-80">{t("Langue")}</div>
            <select value={prefs.lang} onChange={(e) => setPrefs({ ...prefs, lang: e.target.value as Language })} className="rounded-md border bg-transparent px-2 py-1 text-sm">
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="grid grid-cols-2 items-center gap-2">
            <div className="text-sm opacity-80">{t("Thème")}</div>
            <div className="flex items-center gap-2">
              <Button variant={prefs.theme === "light" ? "default" : "outline"} size="sm" onClick={() => setPrefs({ ...prefs, theme: "light" })}>{t("Clair")}</Button>
              <Button variant={prefs.theme === "dark" ? "default" : "outline"} size="sm" onClick={() => setPrefs({ ...prefs, theme: "dark" })}>{t("Sombre")}</Button>
            </div>
          </div>
          <div className="grid grid-cols-2 items-center gap-2">
            <div className="text-sm opacity-80">{t("ModeJeunesse")}</div>
            <div>
              <Button variant={prefs.kids ? "default" : "outline"} size="sm" onClick={handleKidsToggle}>{prefs.kids ? "ON" : "OFF"}</Button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl p-4 card-glass">
        <div className="font-semibold">Paiements et accès</div>
        <div className="mt-2 text-sm opacity-80">Intégration Google Pay, Apple Pay, PayPal et Mastercard prévue. Pour le moment, les achats redirigent vers Amazon KDP.</div>
      </div>

      <div className="rounded-xl p-4 card-glass">
        <div className="font-semibold">RGPD et sécurité</div>
        <div className="mt-2 text-sm opacity-80">Données chiffrées en transit (TLS). Contrôle parental activable via le mode jeunesse.</div>
      </div>
    </div>
  );

  const ChangePassword = () => {
    const [oldp, setOld] = useState("");
    const [p1, setP1] = useState("");
    const [p2, setP2] = useState("");
    const [msg, setMsg] = useState<string|null>(null)
    const submit = async () => {
      if (!currentUser) return;
      const ok = !currentUser.passwordHash || (await hash(oldp)) === currentUser.passwordHash
      if (!ok) { setMsg('Ancien mot de passe invalide'); return; }
      if (p1.length < 6) { setMsg('6 caractères minimum'); return; }
      if (p1 !== p2) { setMsg('Les mots de passe ne correspondent pas'); return; }
      const ph = await hash(p1); await db.users.update(currentUser.id!, { passwordHash: ph }); setMsg('Mot de passe modifié');
    }
    return (
      <div className="rounded-lg border bg-card p-3">
        <div className="font-medium mb-2">Modifier le mot de passe</div>
        <div className="grid gap-2">
          <input type="password" placeholder="Ancien mot de passe" value={oldp} onChange={e=>setOld(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
          <input type="password" placeholder="Nouveau mot de passe" value={p1} onChange={e=>setP1(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
          <input type="password" placeholder="Confirmer" value={p2} onChange={e=>setP2(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
          {msg && <div className="text-xs opacity-80">{msg}</div>}
          <div className="flex justify-end"><Button size="sm" onClick={submit}>{t('Valider')}</Button></div>
        </div>
      </div>
    )
  }

  const Section = ({ title, children, onViewAll }: { title: string; children: any; onViewAll?: () => void }) => (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold opacity-80">{title}</div>
        {onViewAll && (
          <button className="text-xs text-primary" onClick={onViewAll}>{t("ToutVoir")}</button>
        )}
      </div>
      {children}
    </section>
  );

  const ReviewBox = ({ bookId }: { bookId: string }) => {
    const [name, setName] = useState("");
    const [comment, setComment] = useState("");
    const [rating, setRating] = useState(5);

    const add = () => {
      if (!name || !comment) return;
      const r: Review = { name, rating, comment, ts: Date.now() };
      setReviews((cur) => ({ ...cur, [bookId]: [r, ...(cur[bookId] || [])] }));
      setName("");
      setComment("");
      setRating(5);
    };

    return (
      <div className="mt-3 grid gap-2">
        <div className="grid grid-cols-2 gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("VotreNom")} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
          <div className="flex items-center gap-2">
            <span className="text-sm opacity-80">{t("Noter")}</span>
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="rounded-md border bg-transparent px-2 py-1 text-sm">
              {[5,4,3,2,1].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("VotreAvis")} className="min-h-[60px] rounded-md border bg-transparent px-2 py-1 text-sm" />
        <div className="flex justify-end">
          <Button size="sm" onClick={add}>{t("Publier")}</Button>
        </div>
      </div>
    );
  };

  const ReviewList = ({ bookId }: { bookId: string }) => (
    <div className="mt-3 space-y-2">
      {(reviews[bookId] || []).map((r, i) => (
        <div key={i} className="rounded-md border bg-card p-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span>{r.name}</span>
            <span className="flex items-center gap-1 text-yellow-400">
              <Star size={14} /> {r.rating}
            </span>
          </div>
          <div className="text-sm opacity-80">{r.comment}</div>
        </div>
      ))}
    </div>
  );

  const QuoteMaker = () => {
    const [text, setText] = useState("La culture est un voyage partagé.");

    const renderCanvas = async (): Promise<HTMLCanvasElement> => {
      const logoDark = 'https://cdn.jsdelivr.net/gh/willyregit/willyread@main/assets/LogoWillyRead-White.png'
      const logoLight = 'https://cdn.jsdelivr.net/gh/willyregit/willyread@main/assets/LogoWillyRead-Black.png'
      const logoUrl = prefs.theme === 'dark' ? logoDark : logoLight
      const canvas = document.createElement("canvas");
      const w = 1080; const h = 1080; canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d"); if (!ctx) return canvas;
      ctx.fillStyle = "#0b0b0c"; ctx.fillRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, w, h); grad.addColorStop(0, "#c58c1f"); grad.addColorStop(1, "#1f3c88");
      ctx.globalAlpha = 0.08; ctx.fillStyle = grad; for (let i = 0; i < 24; i++) ctx.fillRect(i * 45, 0, 24, h); ctx.globalAlpha = 1;
      // Quote text
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 48px Manrope";
      const lines = wrapText(ctx, text, w - 160); let y = h / 2 - (lines.length * 56) / 2;
      lines.forEach((line) => { const m = ctx.measureText(line); ctx.fillText(line, (w - m.width) / 2, y); y += 56; });
      // Footer
      ctx.font = "24px Manrope"; ctx.globalAlpha = 0.9; const footer = "Willyread • WILLY REGIT ENT."; const fm = ctx.measureText(footer); ctx.fillText(footer, (w - fm.width) / 2, h - 80);
      // Logo (from /logo.png if exists else /vite.svg)
      await new Promise<void>((resolve)=>{
        const img = new Image(); img.crossOrigin = 'anonymous';
        img.onload = ()=>{ ctx.globalAlpha = 1; const targetW = 260; const ratio = img.naturalHeight / img.naturalWidth; const targetH = Math.round(targetW * ratio); ctx.drawImage(img, 40, h-40-targetH, targetW, targetH); resolve(); };
        img.onerror = ()=>resolve();
        img.src = logoUrl;
      });
      return canvas;
    }

    const download = async () => {
      const canvas = await renderCanvas();
      const a = document.createElement("a");
      a.download = "willyread-citation.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    };

    const share = async () => {
      const canvas = await renderCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) return download();
        const file = new File([blob], "willyread-citation.png", { type: "image/png" });
        // Web Share API with files (mobile support)
        // @ts-ignore
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          // @ts-ignore
          await navigator.share({ files: [file], title: 'Willyread', text });
        } else {
          // Fallback: open Twitter share with text
          const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text + ' — Willyread')}`;
          window.open(url, '_blank');
        }
      }, 'image/png');
    }

    return (
      <div className="rounded-xl p-4 card-glass">
        <div className="font-semibold flex items-center gap-2"><Sparkles size={16} /> {t("Citation")}</div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} className="mt-2 min-h-[80px] w-full rounded-md border bg-transparent p-2 text-sm" />
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={share}>Partager</Button>
          <Button size="sm" onClick={download}>{t("GénérerImage")}</Button>
        </div>
      </div>
    );
  };

  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + " ";
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        lines.push(line.trim());
        line = words[n] + " ";
      } else {
        line = testLine;
      }
    }
    lines.push(line.trim());
    return lines;
  };

  const closeOverlays = () => {
    setShowBook(false);
    setReaderOpen(false);
    setPlayerOpen(false);
  };

  const ChapterMedia = ({ chapterId }: { chapterId: string }) => {
    const items = ATTACHMENTS.filter(a => a.bookId === book?.id && a.chapterId === chapterId && (!a.lang || a.lang === prefs.lang || a.lang === 'any'))
    if (items.length === 0) return null
    return (
      <div className="mt-3 grid grid-cols-2 gap-3">
        {items.map((m, idx) => (<MediaCard key={idx} m={m} />))}
      </div>
    )
  }

  const MediaCard = ({ m }: { m: Attachment }) => {
    if (m.type === 'image' || m.type === 'illustration') {
      return (
        <a href={m.url} target="_blank" className="block overflow-hidden rounded-lg border bg-card">
          <img src={m.url} alt={m.title||'image'} className="h-28 w-full object-cover" />
          {m.title && <div className="px-2 py-1 text-xs opacity-80">{m.title}</div>}
        </a>
      )
    }
    if (m.type === 'video') {
      return (
        <div className="overflow-hidden rounded-lg border bg-card">
          <video src={m.url} controls className="h-28 w-full object-cover" />
          {m.title && <div className="px-2 py-1 text-xs opacity-80">{m.title}</div>}
        </div>
      )
    }
    return (
      <div className="overflow-hidden rounded-lg border bg-card p-2">
        <div className="text-xs opacity-80 mb-1">{m.title||'Audio'}</div>
        <audio src={m.url} controls className="w-full" />
      </div>
    )
  }

  const ReaderOverlay = () => {
    if (!book) return null;
    const chapter = book.chapters?.[chapterIndex];
    return (
      <div className={cn("fixed inset-0 z-50", readerOpen ? "" : "hidden")}>
        <div className="absolute inset-0 bg-black/50" onClick={() => setReaderOpen(false)} />
        <div className="absolute inset-x-0 bottom-0 top-10 mx-auto max-w-screen-sm rounded-t-2xl bg-card">
          <div className="sticky top-0 z-10 border-b bg-card/80 backdrop-blur">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="font-semibold">{book.title}{chapter ? ` — ${chapter.title}` : ""}</div>
              <Button variant="ghost" onClick={() => setReaderOpen(false)}>{t("Fermer")}</Button>
            </div>
            <div className="flex items-center gap-2 px-4 pb-3">
              <div className="text-sm opacity-80">{t("TailleTexte")}</div>
              <input type="range" min={14} max={28} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
              <div className="ml-auto flex items-center gap-1">
                <Button size="sm" variant={readerTheme === "light" ? "default" : "outline"} onClick={() => setReaderTheme("light")}>{t("Clair")}</Button>
                <Button size="sm" variant={readerTheme === "sepia" ? "default" : "outline"} onClick={() => setReaderTheme("sepia")}>Sépia</Button>
                <Button size="sm" variant={readerTheme === "dark" ? "default" : "outline"} onClick={() => setReaderTheme("dark")}>{t("Sombre")}</Button>
                {chapter?.audio && (
                  <Button size="sm" variant="outline" onClick={() => startListening(chapter.audio)} className="ml-2">
                    <Music4 size={16} className="mr-1" /> {t("Ambiance")}
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className={cn("mx-auto max-w-screen-sm space-y-4 px-4 py-4", readerTheme === "light" && "bg-white text-black", readerTheme === "sepia" && "bg-[hsl(39,60%,92%)] text-black", readerTheme === "dark" && "bg-card text-card-foreground")}
            style={{ fontSize }}
          >
            <ChapterMedia chapterId={chapter?.id || ''} />
            {chapter?.paragraphs?.map((p, i) => (
              <p key={i} className="leading-relaxed">{p}</p>
            ))}
            <div className="mt-6 flex items-center justify-between">
              <Button variant="outline" onClick={() => setChapterIndex(Math.max(0, chapterIndex - 1))}><SkipBack size={16} className="mr-1" /> Précédent</Button>
              <Button onClick={() => setChapterIndex(Math.min((book.chapters?.length || 1) - 1, chapterIndex + 1))}>Suivant <SkipForward size={16} className="ml-1" /></Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const SeekBar = ({ value, max, onSeek }: { value: number; max: number; onSeek: (n:number)=>void }) => {
    const pct = max ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
    const barRef = useRef<HTMLDivElement>(null)
    const seek = (clientX: number) => {
      const el = barRef.current; if (!el) return
      const rect = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, (clientX - rect.left)/rect.width))
      onSeek(p * max)
    }
    return (
      <div className="w-full">
        <div ref={barRef} className="relative h-2 w-full cursor-pointer rounded-full bg-white/15" onClick={(e)=>seek(e.clientX)}
          onMouseDown={(e)=>{
            const move = (ev: MouseEvent)=>seek(ev.clientX); const up=()=>{window.removeEventListener('mousemove',move); window.removeEventListener('mouseup',up)}
            window.addEventListener('mousemove',move); window.addEventListener('mouseup',up)
          }}>
          <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: pct+"%" }} />
          <div className="absolute -top-1.5 h-5 w-5 rounded-full bg-white shadow ring-1 ring-black/10" style={{ left: `calc(${pct}% - 10px)` }} />
        </div>
      </div>
    )
  }

  const AuthOverlay = () => {
    const [mode, setMode] = useState<'signin'|'signup'>('signin')
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [captcha, setCaptcha] = useState('')
    const [a, b] = useMemo(()=>[Math.floor(3+Math.random()*7), Math.floor(3+Math.random()*7)], [])
    const [msg, setMsg] = useState<string|null>(null)
    const submit = async () => {
      setMsg(null)
      if (String(Number(captcha)) !== String(a+b)) { setMsg('Captcha incorrect'); return; }
      try {
        if (mode==='signup') await registerEmail(name || 'Utilisateur', email, password)
        else await loginEmail(email, password)
      } catch (e:any) { setMsg(e.message || 'Erreur') }
    }
    return (
      <div className={cn('fixed inset-0 z-[70]', authOpen ? '' : 'hidden')}>
        <div className="absolute inset-0 bg-black/50" onClick={()=>setAuthOpen(false)} />
        <div className="absolute inset-x-0 top-16 mx-auto max-w-sm rounded-xl bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="font-semibold">{mode==='signin'?t('Connexion'):t("S'inscrire")}</div>
            <Button variant="ghost" onClick={()=>setAuthOpen(false)}>{t('Fermer')}</Button>
          </div>
          <div className="mt-3 grid gap-2">
            <div className="flex gap-2">
              <Button variant={mode==='signin'?'default':'outline'} size="sm" onClick={()=>setMode('signin')}>{t('Connexion')}</Button>
              <Button variant={mode==='signup'?'default':'outline'} size="sm" onClick={()=>setMode('signup')}>{t("S'inscrire")}</Button>
            </div>
            {mode==='signup' && <input placeholder={t('Nom')||'Nom'} value={name} onChange={e=>setName(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />}
            <input type="email" placeholder={t('Email')||'Email'} value={email} onChange={e=>setEmail(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
            <input type="password" placeholder={t('MotDePasse')||'Mot de passe'} value={password} onChange={e=>setPassword(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
            <div className="text-xs opacity-80">Captcha: {a} + {b} = ?</div>
            <input placeholder="Réponse" value={captcha} onChange={e=>setCaptcha(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
            {msg && <div className="text-xs text-red-500">{msg}</div>}
            <Button onClick={submit}>{mode==='signin'?t('Connexion'):t("S'inscrire")}</Button>
            <div className="mt-2 grid gap-2">
              <Button variant="outline" onClick={()=>socialLogin('google')}>Continuer avec Google</Button>
              <Button variant="outline" onClick={()=>socialLogin('facebook')}>Continuer avec Facebook</Button>
              <Button variant="outline" onClick={()=>socialLogin('apple')}>Continuer avec Apple</Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const PlayerOverlay = () => {
    const tr = currentTrack;
    return (
      <div className={cn("fixed inset-0 z-50", playerOpen ? "" : "hidden")}>
        <div className="absolute inset-0 bg-black/50" onClick={() => setPlayerOpen(false)} />
        <div className="absolute inset-x-0 bottom-0 top-10 mx-auto max-w-screen-sm rounded-t-2xl bg-card">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div className="font-semibold">{tr?.title || ""}</div>
            <Button variant="ghost" onClick={() => setPlayerOpen(false)}>{t("Fermer")}</Button>
          </div>
          <div className="px-6 py-6 grid place-items-center gap-4">
            <div className="h-56 w-56 rounded-xl overflow-hidden shadow">
              <img src={tr?.cover} alt="cover" className="h-full w-full object-cover" />
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold">{tr?.title}</div>
              <div className="text-xs opacity-70">{tr?.theme}</div>
            </div>
            <div className="w-full">
              <SeekBar value={currentTime} max={duration || 1} onSeek={(n)=>{ if (audioRef.current) audioRef.current.currentTime = n }} />
              <div className="mt-1 flex justify-between text-xs opacity-70">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button size="icon" variant="outline" onClick={() => { if (audioRef.current) audioRef.current.currentTime = Math.max(0, (audioRef.current.currentTime || 0) - 10); }}><SkipBack /></Button>
              <Button size="icon" onClick={() => setIsPlaying(!isPlaying)}>{isPlaying ? <Pause /> : <Play />}</Button>
              <Button size="icon" variant="outline" onClick={() => { if (audioRef.current) audioRef.current.currentTime = (audioRef.current.currentTime || 0) + 10; }}><SkipForward /></Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const BookOverlay = () => {
    if (!book) return null;
    const media = ATTACHMENTS.filter(a => a.bookId === book.id && (!a.lang || a.lang === prefs.lang || a.lang === 'any'));
    return (
      <div className={cn("fixed inset-0 z-50", showBook ? "" : "hidden")}>
        <div className="absolute inset-0 bg-black/50" onClick={closeOverlays} />
        <div className="absolute inset-x-0 bottom-0 top-10 mx-auto max-w-screen-sm overflow-auto rounded-t-2xl bg-card">
          <div className="sticky top-0 z-10 border-b bg-card/80 backdrop-blur">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="font-semibold">{book.title}</div>
              <Button variant="ghost" onClick={closeOverlays}>{t("Fermer")}</Button>
            </div>
          </div>

          <div className="px-4 py-4">
            <div className="h-48 w-full rounded-xl" style={{ background: book.cover }} />
            <div className="mt-3 text-sm text-muted-foreground">{book.series}</div>
            <div className="text-xl font-semibold">{book.title}</div>
            {book.subtitle && <div className="text-sm opacity-80">{book.subtitle}</div>}
            <div className="mt-2 text-sm opacity-80">{book.description}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {book.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">{tag}</span>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {book.availability.ebook && (
                <Button onClick={() => { setReaderOpen(true); setShowBook(false); }}>{t("Lire")}</Button>
              )}
              {book.availability.audiobook && (
                <Button variant="outline" onClick={() => { setTab("audio"); setShowBook(false); }}>{t("Écouter")}</Button>
              )}
              {book.availability.music && (
                <Button variant="secondary" onClick={() => { startListening(SAMPLE_TRACKS[0].url); setShowBook(false); }}>{t("Ambiance")}</Button>
              )}
              {book.availability.physicalLink && (
                <a href={book.availability.physicalLink} target="_blank" rel="noreferrer">
                  <Button variant="outline" className="w-full">{t("AcheterSurAmazon")}</Button>
                </a>
              )}
            </div>

            {book.chapters && (
              <div className="mt-6">
                <div className="text-sm font-semibold opacity-80">Chapitres</div>
                <div className="mt-2 space-y-2">
                  {book.chapters.map((c, i) => (
                    <div key={c.id} className="rounded-lg border bg-card p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{c.title}</div>
                          <div className="text-xs opacity-70">{c.paragraphs.length} paragraphes</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={() => { setChapterIndex(i); setReaderOpen(true); setShowBook(false); }}>{t("Lire")}</Button>
                          {c.audio && (
                            <Button size="sm" variant="outline" onClick={() => startListening(c.audio)}>
                              <Music4 size={16} className="mr-1" /> {t("Ambiance")}
                            </Button>
                          )}
                        </div>
                      </div>
                      {/* chapter attachments */}
                      <ChapterMedia chapterId={c.id} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {media.length > 0 && (
              <div className="mt-6">
                <div className="text-sm font-semibold opacity-80">Archives & médias</div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {media.map((m, idx) => (
                    <MediaCard key={idx} m={m} />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <div className="text-sm font-semibold opacity-80">{t("Avis")}</div>
              <ReviewBox bookId={book.id} />
              <ReviewList bookId={book.id} />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const TabBar = () => (
    <nav className="tabbar">
      {tabs.map((tdef: any) => {
        const active = tab === tdef.key;
        const Icon = tdef.icon as any;
        return (
          <button key={tdef.key} onClick={() => setTab(tdef.key)} className={cn("flex flex-col items-center justify-center gap-1 py-2 text-xs", active ? "text-primary" : "opacity-70")}> 
            <Icon size={20} />
            <span>{tdef.label}</span>
          </button>
        );
      })}
    </nav>
  );

  const AudioBar = () => (
    <div className={cn("audio-bar", currentTrack && !audioBarHidden ? "" : "hidden")}>
      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-3">
          <img src={currentTrack?.cover} className="h-10 w-10 rounded object-cover"/>
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{currentTrack?.title}</div>
            <div className="text-xs opacity-70 truncate">{currentTrack?.theme}</div>
          </div>
        </div>
        <div className="hidden sm:block w-56">
          <SeekBar value={currentTime} max={duration || 1} onSeek={(n)=>{ if (audioRef.current) audioRef.current.currentTime = n }} />
        </div>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost" onClick={() => { if (audioRef.current) { audioRef.current.currentTime = Math.max(0, (audioRef.current.currentTime || 0) - 10); } }}>
            <SkipBack size={18} />
          </Button>
          <Button size="icon" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </Button>
          <Button size="icon" variant="ghost" onClick={() => { if (audioRef.current) { audioRef.current.currentTime = (audioRef.current.currentTime || 0) + 10; } }}>
            <SkipForward size={18} />
          </Button>
          <Button size="icon" variant="ghost" title={t("OuvrirLecteur")} onClick={() => setPlayerOpen(true)}><Maximize2 size={16} /></Button>
          <Button size="icon" variant="ghost" title={t("MasquerBarreAudio")} onClick={() => { setIsPlaying(false); if (audioRef.current) audioRef.current.pause(); setAudioBarHidden(true); safeSet("willyread_audio_bar_hidden","1"); }}><X size={16} /></Button>
          <Volume2 size={16} className="opacity-70" />
        </div>
      </div>
      <audio ref={audioRef} />
    </div>
  );

  const KidsPasswordModal = () => (
    <div className={cn("fixed inset-0 z-50", pwdOpen ? "" : "hidden")}>
      <div className="absolute inset-0 bg-black/50" onClick={() => setPwdOpen(false)} />
      <div className="absolute inset-x-0 top-20 mx-auto max-w-sm rounded-xl bg-card p-4">
        <div className="text-lg font-semibold">{pwdMode === "set" ? t("KidsSetTitle") : t("KidsEnterTitle")}</div>
        {pwdMode === "set" && <p className="mt-1 text-sm opacity-80">{t("KidsSetDesc")}</p>}
        <div className="mt-3 grid gap-2">
          <input type="password" placeholder={t("KidsPassword")} value={pwd1} onChange={(e)=>setPwd1(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
          {pwdMode === "set" && (
            <input type="password" placeholder={t("KidsConfirm")} value={pwd2} onChange={(e)=>setPwd2(e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm" />
          )}
          {pwdErr && <div className="text-xs text-red-500">{pwdErr}</div>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={()=>setPwdOpen(false)}>{t("Annuler")}</Button>
            {pwdMode === "set" ? (
              <Button size="sm" onClick={submitSetPwd}>{t("Valider")}</Button>
            ) : (
              <Button size="sm" onClick={submitVerifyPwd}>{t("Valider")}</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={cn("min-h-screen bg-background bg-bogolan", currentTrack && !audioBarHidden ? "pb-44" : "pb-24")}> 
      {onboardingOpen && !currentUser && <Onboarding />}
      {authOpen && !currentUser && <AuthOverlay />}
      <Header />

      {tab === "accueil" && <HomePage />}
      {tab === "bibliotheque" && <LibraryPage />}
      {tab === "audio" && <AudioPage />}
      {!prefs.kids && tab === "communaute" && <CommunityPage />}
      {tab === "profil" && <ProfilePage />}

      <BookOverlay />
      <ReaderOverlay />
      <PlayerOverlay />
      <KidsPasswordModal />

      <AudioBar />
      <TabBar />
    </div>
  );
}
