"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import homepageShopProducts from "../data/homepage-shop-products.json";
import { STEM_DISPLAY } from "../lib/birthChartStem";
import { publicAssetPath } from "../lib/publicAssetPath";
import { shopifyStorefrontProductUrl } from "../lib/shopifyStorefrontProductUrl";

type Language = "en" | "zh" | "es";
type ReadingMode = "selfie" | "palm" | "wealth" | "home";
type SectionId = "daily" | "calendar" | "photo" | "meditation" | "social" | "shop";
type ScanState = "empty" | "scanning" | "ready";
type QuickActionId = "fortune" | "decision" | "calendar" | "ritual";
type ShareSubject = "oracle" | "decision" | "photo";
type ShareSheetState = { mode: "share" | "invite"; subject: ShareSubject };

const sections: Array<{ id: SectionId; label: Record<Language, string> }> = [
  { id: "daily", label: { en: "DAILY", zh: "今日", es: "DIARIO" } },
  { id: "calendar", label: { en: "CALENDAR", zh: "日程", es: "CALENDARIO" } },
  { id: "photo", label: { en: "FATE", zh: "FATE", es: "FATE" } },
  { id: "meditation", label: { en: "MEDITATION", zh: "冥想灵修", es: "MEDITACION" } },
  { id: "social", label: { en: "SOCIAL", zh: "社交货币", es: "SOCIAL" } },
  { id: "shop", label: { en: "SHOP", zh: "商城", es: "TIENDA" } },
];

const navTabs = ["daily", "photo", "calendar", "meditation", "shop"].map((id) =>
  sections.find((section) => section.id === id),
) as Array<{ id: SectionId; label: Record<Language, string> }>;

const copy = {
  en: {
    brand: "Dao Daily",
    eyebrow: "Eastern Mystic Life Companion",
    headline: "Turn every morning into a calm ritual of fortune, focus, and social magic.",
    subhead:
      "A US-first, global-ready lifestyle platform blending Daoist culture, photo readings, calendar guidance, meditation, and shareable spiritual reports.",
    signIn: "Sign in for today",
    demoSignIn: "Simulate Google sign in",
    signedIn: "Signed in",
    language: "Language",
    freePreview: "Free preview",
    unlock: "Unlock full report",
    calendarCta: "Add ritual to calendar",
    uploadCta: "Upload a photo",
    cameraCta: "Open camera",
    galleryCta: "Choose from album",
    scanning: "Scanning energy field...",
    scanReady: "Scan ready",
    reportTitle: "Today Report Preview",
    paywall: "The first three lines are free. Unlock the full reading, timing map, and product recommendations.",
    noLoginCta: "SIGN IN",
    noLoginHint: "Reveal your personal daily fortune.",
    birthChartEyebrow: "Birth chart",
    birthChartTitle: "Fortune from birth date & time",
    birthChartHint: "Enter your solar calendar birth date and local birth time for a sample reading.",
    birthChartDateLabel: "Birth date",
    birthChartTimeLabel: "Birth time",
    birthChartSubmit: "FATE REPORT",
    birthChartClear: "Clear",
    birthChartErrorDate: "Please enter a valid birth date.",
    birthChartResultTitle: "Sample reading",
    birthChartBornLabel: "Birth moment",
    birthChartLine1:
      "Your preview leans toward {stem}. This demo blends day energy with hour tone; a full chart needs place of birth and professional casting.",
    birthChartLine2: "Keep mornings slow and intentional; your best focus window lands after the first meal.",
    birthChartLine3: "Protect sleep and avoid sharp debates after sunset—soft light and breathwork help.",
    birthChartLine4:
      "Marriage & partnerships: softer language opens doors; postpone ultimatums until you feel grounded.",
    birthChartLine5: "Family & household: a small repair or declutter clears stagnant qi; elder voices carry extra wisdom now.",
    birthChartLine6:
      "Career & reputation: one documented win becomes leverage; mentors notice consistency more than charisma spikes.",
    birthChartLine7:
      "Study & exams: fifty-minute blocks with breaks outperform midnight marathons; keep notes visually tidy.",
    birthChartLine8: "Wealth & opportunity: steady small deposits signal trust to the field; say no to flashy shortcuts this month.",
    birthChartFreeNote: "The first three lines are free to read. The rest stays soft until you open the full report.",
    birthChartViewFull: "View full report",
  },
  zh: {
    brand: "Dao Daily",
    eyebrow: "东方神秘主义生活助手",
    headline: "把每天早晨变成运势、专注力与社交话题的东方仪式。",
    subhead:
      "面向美国市场、兼顾全球用户，融合道家文化、拍照命理、日程能量、冥想灵修、分享报告和商城转化。",
    signIn: "登录查看今日",
    demoSignIn: "模拟 Google 登录",
    signedIn: "已登录",
    language: "语言",
    freePreview: "免费预览",
    unlock: "解锁完整报告",
    calendarCta: "加入日程提醒",
    uploadCta: "上传照片",
    cameraCta: "现场拍照",
    galleryCta: "相册上传",
    scanning: "正在扫描能量场...",
    scanReady: "扫描完成",
    reportTitle: "今日报告预览",
    paywall: "前三行免费。解锁后查看完整解读、吉时安排和商品建议。",
    noLoginCta: "登录",
    noLoginHint: "查看你的个人今日运势。",
    birthChartEyebrow: "命盘",
    birthChartTitle: "出生运势报告",
    birthChartHint: "填写公历出生年月日与出生时辰，生成本页样例运势解读（非完整四柱排盘）。",
    birthChartDateLabel: "出生日期",
    birthChartTimeLabel: "出生时间",
    birthChartSubmit: "FATE REPORT",
    birthChartClear: "清空",
    birthChartErrorDate: "请填写有效的出生日期。",
    birthChartResultTitle: "样例解读",
    birthChartBornLabel: "出生时刻",
    birthChartLine1:
      "预览以「{stem}」气机为线索。完整命盘需出生地、节气与专业排盘，此处仅供体验。",
    birthChartLine2: "宜放慢晨间节奏，第一餐后再处理重要事务，更易稳住心神。",
    birthChartLine3: "日落后少争执、少冲动消费；柔光环境与呼吸练习有助于收神。",
    birthChartLine4: "婚姻与伴侣：语气放软更容易谈拢；心绪未稳前不宜下最后通牒。",
    birthChartLine5: "家庭与居所：小修小补或整理一角，有助疏通滞气；长辈的话里往往藏着当下最该听的提醒。",
    birthChartLine6: "事业与口碑：把一件成绩写清楚、留证据，比一时风头更管用；贵人更看重稳定而非夸张。",
    birthChartLine7: "学业与进修：分段专注胜过通宵硬撑；书写整齐、睡眠充足，对考试与记忆都有帮助。",
    birthChartLine8: "财运与机会：细水长流的小额积累更能养住财气；本月忌贪快钱与投机捷径。",
    birthChartFreeNote: "前三行可免费查看，其后内容已做淡化处理，进入完整报告页即可解锁阅读。",
    birthChartViewFull: "查看完整报告",
  },
  es: {
    brand: "Dao Daily",
    eyebrow: "Companero mistico oriental",
    headline: "Convierte cada manana en un ritual de suerte, calma y conexion social.",
    subhead:
      "Una plataforma global con sabiduria taoista, lecturas por foto, calendario, meditacion, reportes y tienda.",
    signIn: "Iniciar para hoy",
    demoSignIn: "Simular Google",
    signedIn: "Conectado",
    language: "Idioma",
    freePreview: "Vista gratis",
    unlock: "Desbloquear reporte",
    calendarCta: "Agregar al calendario",
    uploadCta: "Subir foto",
    cameraCta: "Abrir camara",
    galleryCta: "Elegir album",
    scanning: "Escaneando energia...",
    scanReady: "Escaneo listo",
    reportTitle: "Vista del reporte",
    paywall: "Las primeras tres lineas son gratis. Desbloquea la lectura completa y recomendaciones.",
    noLoginCta: "ENTRAR",
    noLoginHint: "Descubre tu fortuna diaria personal.",
    birthChartEyebrow: "Carta natal",
    birthChartTitle: "Informe de energia por fecha y hora",
    birthChartHint: "Introduce tu fecha solar y hora local para una lectura de muestra.",
    birthChartDateLabel: "Fecha de nacimiento",
    birthChartTimeLabel: "Hora de nacimiento",
    birthChartSubmit: "FATE REPORT",
    birthChartClear: "Borrar",
    birthChartErrorDate: "Introduce una fecha de nacimiento valida.",
    birthChartResultTitle: "Lectura de muestra",
    birthChartBornLabel: "Momento de nacimiento",
    birthChartLine1:
      "La vista previa se orienta a {stem}. Esto no sustituye un Ba Zi completo; es una demostracion.",
    birthChartLine2: "Protege las mananas lentas; el foco profundo llega mejor despues del primer descanso.",
    birthChartLine3: "Evita debates duros al anochecer; luz suave y respiracion ayudan a cerrar el dia.",
    birthChartLine4:
      "Matrimonio y pareja: un tono suave abre puertas; evita ultimatos hasta sentirte centrado.",
    birthChartLine5: "Familia y hogar: una reparacion menor o ordenar un rincon mueve el qi quieto; escucha a los mayores.",
    birthChartLine6:
      "Carrera e imagen: una victoria documentada suma; los mentores valoran constancia mas que picos de carisma.",
    birthChartLine7:
      "Estudio y examenes: bloques de cincuenta minutos con pausas rinden mas que maratones nocturnas.",
    birthChartLine8: "Dinero y oportunidad: pequenos ahorros constantes generan confianza; evita atajos llamativos este mes.",
    birthChartFreeNote: "Las primeras tres lineas se leen gratis. El resto aparece suave hasta abrir el informe completo.",
    birthChartViewFull: "Ver informe completo",
  },
} satisfies Record<Language, Record<string, string>>;

type BirthReportResult = { stemIndex: number; summaryDate: string };

function parseBirthDateTime(dateStr: string, timeStr: string): Date | null {
  const trimmed = dateStr.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  const tt = timeStr.trim();
  const tm = tt ? /^(\d{1,2}):(\d{2})/.exec(tt) : null;
  const hh = tm ? Math.min(23, Math.max(0, Number(tm[1]))) : 12;
  const min = tm ? Math.min(59, Math.max(0, Number(tm[2]))) : 0;
  if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  const d = new Date(y, mo - 1, da, hh, min, 0, 0);
  if (Number.isNaN(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
  const now = new Date();
  if (d.getTime() > now.getTime()) return null;
  return d;
}

function stemIndexFromBirth(d: Date): number {
  return (d.getFullYear() + (d.getMonth() + 1) + d.getDate() + d.getHours()) % 10;
}

const COMPASS_DEG = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 } as const;

type DailySignal = {
  label: string;
  value: string;
  note: string;
  kind: "color" | "direction" | "keyword" | "drink";
  swatch?: string;
  bearing?: keyof typeof COMPASS_DEG;
};

const dailySignals: DailySignal[] = [
  {
    label: "Lucky Color",
    value: "Jade green",
    note: "Wear it for meetings and first impressions.",
    kind: "color",
    swatch: "#7F9A78",
  },
  {
    label: "Lucky Direction",
    value: "Southeast",
    note: "Face this way for the first focused task.",
    kind: "direction",
    bearing: "SE",
  },
  { label: "Energy Keyword", value: "Gentle Momentum", note: "Move slowly, but do not postpone.", kind: "keyword" },
  {
    label: "Lucky Drink",
    value: "Matcha latte",
    note: "Earth and wood balance for a softer start.",
    kind: "drink",
  },
];

const calendarEvents = [
  {
    title: "Morning alignment ritual",
    time: "7:40 AM",
    advice: "Three breaths, jade color cue, review the hardest meeting first.",
    type: "Mindfulness",
  },
  {
    title: "High-stakes work block",
    time: "10:30 AM",
    advice: "Best window for proposals, negotiation, and clear writing.",
    type: "Career",
  },
  {
    title: "Social reconnection",
    time: "6:20 PM",
    advice: "Send one warm message. Avoid proving a point in group chats.",
    type: "Social",
  },
];

const readingModes: Record<ReadingMode, { title: string; detail: string; lines: string[] }> = {
  selfie: {
    title: "Face Energy Reading",
    detail: "Self-image, presence, charisma, emotional weather.",
    lines: [
      "Your face energy leans toward calm authority today.",
      "People may trust your first answer, so speak with care.",
      "A softer color near the neckline strengthens social ease.",
      "Full report maps career timing, attraction field, and confidence rituals.",
      "It also suggests a daily affirmation and a shareable mystic card.",
    ],
  },
  palm: {
    title: "Palm Destiny Reading",
    detail: "Career line, money flow, relationship rhythm.",
    lines: [
      "Your palm pattern suggests money grows through steady systems.",
      "Avoid impulsive upgrades before noon.",
      "A useful contact may return through a casual message.",
      "Full report adds wealth cycles, emotional decision points, and lucky objects.",
      "It also creates a printable palm map for your archive.",
    ],
  },
  wealth: {
    title: "Wealth Corner Scan",
    detail: "Desk, room, or doorway energy for the wealth position.",
    lines: [
      "Your wealth corner wants less visual noise and one stable anchor.",
      "Place a living plant, warm lamp, or gold-toned bowl in the southeast zone.",
      "Do not store broken items near your payment tools.",
      "Full report marks the exact direction map, object placement, and weekly ritual.",
      "It also recommends matching shop items and reminder times.",
    ],
  },
  home: {
    title: "Home Feng Shui Brief",
    detail: "Bedroom, living room, entryway, and office flow.",
    lines: [
      "Your space needs a clearer arrival point before energy can settle.",
      "The first visible surface should be calm, clean, and intentionally lit.",
      "Move sharp clutter away from sleep and video-call backgrounds.",
      "Full report includes room-by-room guidance, sleep ritual, and money corner plan.",
      "It also exports a seven-day reset checklist.",
    ],
  },
};

const meditations = [
  { title: "One-Minute Breath Gate", duration: "1 min", goal: "Reset before work or school." },
  { title: "Five Elements Body Scan", duration: "7 min", goal: "Balance wood, fire, earth, metal, water." },
  { title: "Sleep Return Ritual", duration: "9 min", goal: "Close the day and preview tomorrow." },
  { title: "Abundance Bowl Practice", duration: "4 min", goal: "Pair wealth corner setup with intention." },
];

const shopItems = homepageShopProducts as readonly {
  name: string;
  price: string;
  tag: string;
  hook: string;
  image: string;
  handle: string;
  priceAmount: string;
}[];

function shopProductUrl(handle: string): string | undefined {
  return shopifyStorefrontProductUrl(handle);
}

const authProviders = [
  { name: "Google", mark: "G" },
  { name: "Microsoft", mark: "M" },
  { name: "Apple", mark: "A" },
  { name: "Facebook", mark: "f" },
  { name: "Email", mark: "@" },
];

const energyScore = 86;
const defaultEnergyRingColor = "#B89B5E";
const luckyColorMap: Record<string, string> = {
  "Jade green": "#7F9A78",
};

const quickActions: Array<{
  id: QuickActionId;
  label: string;
  glyph: string;
  title: string;
  hint: string;
}> = [
  { id: "fortune", label: "Oracle", glyph: "✽", title: "Daily Oracle", hint: "Draw one lot for timing, mood, and direction." },
  { id: "decision", label: "Decide", glyph: "◎", title: "Wu Zhu Decision", hint: "Choose love, money, family, or timing. Toss coins for counsel." },
  { id: "calendar", label: "Calendar", glyph: "□", title: "Daily Timing", hint: "Sync lucky windows with your day." },
  { id: "ritual", label: "Ritual", glyph: "◌", title: "Ritual Reset", hint: "Start a one-minute breath practice." },
];

const decisionCategories = [
  { id: "love", label: "Love", question: "Should I move closer, wait, or speak first?" },
  { id: "money", label: "Money", question: "Should I spend, hold, or negotiate?" },
  { id: "family", label: "Family", question: "How should I handle this bond?" },
  { id: "timing", label: "Timing", question: "Is today the right window?" },
] as const;

type DecisionCategory = (typeof decisionCategories)[number]["id"];
type DecisionLine = { coins: string[]; value: number; line: "yin" | "yang"; changing: boolean };
type DecisionCast = {
  category: DecisionCategory;
  lines: DecisionLine[];
  reading: { title: string; level: string; advice: string };
  mark: string;
};

const decisionReadings = [
  {
    title: "Advance Softly",
    level: "Favorable",
    advice: "The door is open, but pressure weakens the field. Make one clear move and leave space for response.",
  },
  {
    title: "Hold the Center",
    level: "Wait",
    advice: "Do not chase the loudest signal. Gather one more fact, sleep once, then decide with a quieter mind.",
  },
  {
    title: "Change the Angle",
    level: "Adjust",
    advice: "The question is real, but the current framing is tight. Reword the ask or choose a smaller first step.",
  },
  {
    title: "Name the Boundary",
    level: "Protect",
    advice: "Your answer improves when the limit is visible. Say what is acceptable before offering more energy.",
  },
] as const;

const oracleLots = [
  {
    no: 7,
    adjective: "Quiet",
    name: "Quiet Gate",
    level: "Small Blessing",
    text: "Pause before the first answer. The right door opens after the second breath.",
    direction: "Southeast",
    art: "gate",
  },
  {
    no: 23,
    adjective: "Gentle",
    name: "Gentle Momentum",
    level: "Balanced Sign",
    text: "Move slowly, answer clearly, and face southeast before the first important decision.",
    direction: "Southeast",
    art: "wave",
  },
  {
    no: 36,
    adjective: "Hidden",
    name: "Hidden Current",
    level: "Inner Work",
    text: "Do not force the river. Remove one obstacle and the next step will reveal itself.",
    direction: "East",
    art: "current",
  },
  {
    no: 51,
    adjective: "Returning",
    name: "Returning Light",
    level: "Good Turn",
    text: "A delayed message brings useful warmth. Keep your tone simple and generous.",
    direction: "South",
    art: "sun",
  },
  {
    no: 64,
    adjective: "Still",
    name: "Still Water",
    level: "Protective Sign",
    text: "Hold your center. What looks slow today is protecting tomorrow's timing.",
    direction: "Northwest",
    art: "water",
  },
];

type OracleLot = (typeof oracleLots)[number];

function DailySignalAccent({ signal }: { signal: DailySignal }) {
  if (signal.kind === "color" && signal.swatch) {
    return (
      <div
        aria-hidden
        className="glass-card-swatch glass-card-swatch--color"
        style={{ background: signal.swatch }}
        title={signal.value}
      />
    );
  }
  if (signal.kind === "direction" && signal.bearing) {
    const deg = COMPASS_DEG[signal.bearing];
    const rad = ((-90 + deg) * Math.PI) / 180;
    const x2 = 16 + 11 * Math.cos(rad);
    const y2 = 16 + 11 * Math.sin(rad);
    return (
      <div className="glass-card-swatch glass-card-swatch--direction" aria-hidden>
        <svg className="direction-compass-svg" viewBox="0 0 32 32">
          <circle cx="16" cy="16" fill="#1a1814" r="13" stroke="rgba(184,155,94,0.45)" strokeWidth="1" />
          <text dominantBaseline="middle" fill="#b89b5e" fontSize="6.5" fontWeight="700" textAnchor="middle" x="16" y="7.5">
            N
          </text>
          <text dominantBaseline="middle" fill="#6b5c4a" fontSize="5" fontWeight="600" textAnchor="middle" x="27" y="16.5">
            E
          </text>
          <text dominantBaseline="middle" fill="#6b5c4a" fontSize="5" fontWeight="600" textAnchor="middle" x="16" y="28">
            S
          </text>
          <text dominantBaseline="middle" fill="#6b5c4a" fontSize="5" fontWeight="600" textAnchor="middle" x="5" y="16.5">
            W
          </text>
          <line stroke="#e8d8b8" strokeLinecap="round" strokeWidth="2" x1="16" x2={x2} y1="16" y2={y2} />
          <circle cx="16" cy="16" fill="#b89b5e" r="2" />
        </svg>
      </div>
    );
  }
  if (signal.kind === "keyword") {
    return (
      <div className="glass-card-swatch glass-card-swatch--icon" aria-hidden>
        <svg className="keyword-glyph-svg" viewBox="0 0 32 32">
          <path
            d="M6 18 Q11 11 16 17 Q21 23 26 17"
            fill="none"
            stroke="#b89b5e"
            strokeLinecap="round"
            strokeWidth="1.6"
          />
          <path
            d="M6 23 Q11 16 16 22 Q21 28 26 22"
            fill="none"
            stroke="#8c7a62"
            strokeLinecap="round"
            strokeWidth="1.25"
          />
          <circle cx="11" cy="10" fill="#e8d8b8" opacity="0.85" r="2" />
        </svg>
      </div>
    );
  }
  if (signal.kind === "drink") {
    return (
      <div className="glass-card-swatch glass-card-swatch--icon" aria-hidden>
        <svg className="drink-glyph-svg" viewBox="0 0 32 32">
          <path
            d="M10 11h11l-1.4 13.2a3.6 3.6 0 0 1-7.2 0L10 11z"
            fill="none"
            stroke="#b89b5e"
            strokeWidth="1.35"
          />
          <path d="M8.5 11h14" stroke="#8c7a62" strokeLinecap="round" strokeWidth="1.15" />
          <path
            d="M12 7c1.8-1.6 4.2-1.6 6 0"
            fill="none"
            stroke="#e8d8b8"
            strokeLinecap="round"
            strokeWidth="1"
            opacity="0.75"
          />
        </svg>
      </div>
    );
  }
  return null;
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [activeTab, setActiveTab] = useState<SectionId>("daily");
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [showFortune, setShowFortune] = useState(false);
  const [showOracleSheet, setShowOracleSheet] = useState(false);
  const [showDecisionSheet, setShowDecisionSheet] = useState(false);
  const [showCalendarSheet, setShowCalendarSheet] = useState(false);
  const [showRitualSheet, setShowRitualSheet] = useState(false);
  const [selectedOracle, setSelectedOracle] = useState<OracleLot | null>(null);
  const [hasDrawnToday, setHasDrawnToday] = useState(false);
  const [shareSheet, setShareSheet] = useState<ShareSheetState | null>(null);
  const [decisionCategory, setDecisionCategory] = useState<DecisionCategory>("love");
  const [decisionCast, setDecisionCast] = useState<DecisionCast | null>(null);
  const [isDecisionCasting, setIsDecisionCasting] = useState(false);
  const [activeRitualIndex, setActiveRitualIndex] = useState(0);
  const [isRitualRunning, setIsRitualRunning] = useState(false);
  const [readingMode, setReadingMode] = useState<ReadingMode>("wealth");
  const [imagePreview, setImagePreview] = useState<string>("");
  const [scanState, setScanState] = useState<ScanState>("empty");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showAuthSheet, setShowAuthSheet] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [birthReport, setBirthReport] = useState<BirthReportResult | null>(null);
  const [birthChartError, setBirthChartError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const router = useRouter();
  const t = copy[language];
  const reading = readingModes[readingMode];
  const todayLuckyColor = dailySignals.find((signal) => signal.label === "Lucky Color")?.value;
  const energyRingColor = todayLuckyColor ? luckyColorMap[todayLuckyColor] ?? defaultEnergyRingColor : defaultEnergyRingColor;

  const calendarLinks = useMemo(() => buildCalendarLinks(), []);
  const [icsLink, setIcsLink] = useState("");

  useEffect(() => {
    setIcsLink(buildCalendarLinks().ics);
    const savedOracle = loadTodayOracle();
    if (savedOracle) {
      setSelectedOracle(savedOracle);
      setHasDrawnToday(true);
    }
  }, []);

  useEffect(() => {
    if (!isCameraOpen) return;

    let isActive = true;

    async function startCamera() {
      setCameraError("");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });

        if (!isActive) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setCameraError("Camera permission is blocked or unavailable. Use album upload as fallback.");
      }
    }

    startCamera();

    return () => {
      isActive = false;
      stopCamera();
    };
  }, [isCameraOpen]);

  function handleSignIn() {
    setIsSignedIn(true);
    setShowAuthSheet(false);
    setShowFortune(true);
  }

  function localDateInputMax() {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  }

  function handleBirthChartSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const d = parseBirthDateTime(birthDate, birthTime);
    if (!d) {
      setBirthChartError(t.birthChartErrorDate);
      setBirthReport(null);
      return;
    }
    setBirthChartError("");
    const locale = language === "zh" ? "zh-CN" : language === "es" ? "es-ES" : "en-US";
    const dateLabel = d.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
    const timeLabel =
      birthTime.trim() ||
      (language === "zh" ? "12:00（默认）" : language === "es" ? "12:00 (defecto)" : "12:00 (default)");
    setBirthReport({
      stemIndex: stemIndexFromBirth(d),
      summaryDate: `${dateLabel} · ${timeLabel}`,
    });
  }

  function resetBirthChart() {
    setBirthDate("");
    setBirthTime("");
    setBirthReport(null);
    setBirthChartError("");
  }

  function handleImageInput(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
    setScanState("scanning");
    setIsUnlocked(false);
    window.setTimeout(() => setScanState("ready"), 1400);
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function closeCamera() {
    stopCamera();
    setIsCameraOpen(false);
  }

  function captureCameraPhoto() {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1080;
    canvas.height = video.videoHeight || 1440;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setImagePreview(canvas.toDataURL("image/png"));
    setScanState("scanning");
    setIsUnlocked(false);
    window.setTimeout(() => setScanState("ready"), 1400);
    closeCamera();
  }

  function handleQuickAction(actionId: QuickActionId) {
    if (actionId === "fortune") {
      const savedOracle = loadTodayOracle();
      setSelectedOracle(savedOracle);
      setHasDrawnToday(Boolean(savedOracle));
      setShowOracleSheet(true);
      return;
    }

    if (actionId === "decision") {
      setShowDecisionSheet(true);
      return;
    }

    if (actionId === "calendar") {
      setShowCalendarSheet(true);
      return;
    }

    setShowRitualSheet(true);
  }

  function playOracleSound() {
    const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const AudioContextClass = window.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextClass) return;
    const audioContext = new AudioContextClass();
    const now = audioContext.currentTime;

    [0, 0.07, 0.14].forEach((offset, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(420 + index * 90, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.13, now + offset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.13);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + 0.14);
    });

    window.setTimeout(() => void audioContext.close(), 650);
  }

  function playCoinSound() {
    const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const AudioContextClass = window.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextClass) return;
    const audioContext = new AudioContextClass();
    const now = audioContext.currentTime;

    [0, 0.08, 0.16, 0.46, 0.56, 0.66].forEach((offset, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = index < 3 ? "square" : "triangle";
      oscillator.frequency.setValueAtTime(index < 3 ? 920 - index * 90 : 520 + index * 36, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(index < 3 ? 0.08 : 0.12, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.08);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now + offset);
      oscillator.stop(now + offset + 0.09);
    });

    window.setTimeout(() => void audioContext.close(), 900);
  }

  function drawOracleLot() {
    if (hasDrawnToday) return;
    const randomValues = new Uint32Array(1);
    window.crypto.getRandomValues(randomValues);
    const nextLot = oracleLots[randomValues[0] % oracleLots.length];
    setSelectedOracle(nextLot);
    setHasDrawnToday(true);
    window.localStorage.setItem("reverent-oracle-date", getOracleDateKey());
    window.localStorage.setItem("reverent-oracle-no", String(nextLot.no));
    playOracleSound();
  }

  function castDecisionCoins() {
    if (isDecisionCasting) return;
    const randomValues = new Uint32Array(18);
    window.crypto.getRandomValues(randomValues);
    setIsDecisionCasting(true);
    setDecisionCast(null);
    playCoinSound();

    const lines = Array.from({ length: 6 }, (_, lineIndex) => {
      const coins = Array.from({ length: 3 }, (_, coinIndex) =>
        randomValues[lineIndex * 3 + coinIndex] % 2 === 0 ? "zhu" : "wu",
      );
      const value = coins.reduce((sum, coin) => sum + (coin === "wu" ? 3 : 2), 0);
      return {
        coins,
        value,
        line: value % 2 === 1 ? "yang" : "yin",
        changing: value === 6 || value === 9,
      } satisfies DecisionLine;
    });

    const score = lines.reduce((sum, line, index) => sum + line.value * (index + 1), 0);
    const changingCount = lines.filter((line) => line.changing).length;
    const reading = decisionReadings[(score + changingCount) % decisionReadings.length];
    const mark = lines
      .map((line) => (line.line === "yang" ? "—" : "– –"))
      .reverse()
      .join(" ");

    window.setTimeout(() => {
      setDecisionCast({ category: decisionCategory, lines, reading, mark });
      setIsDecisionCasting(false);
      playOracleSound();
    }, 880);
  }

  function getOracleShareText(lot = selectedOracle) {
    if (!lot) return "";
    return `I drew REVERENT Oracle No. ${lot.no}: ${lot.adjective} · ${lot.name}\n${lot.text}\nDirection: ${lot.direction}`;
  }

  function getDecisionShareText(cast = decisionCast) {
    if (!cast) return "";
    const category = decisionCategories.find((item) => item.id === cast.category)?.label ?? "Decision";
    return `I asked REVERENT Decision about ${category}: ${cast.reading.title}\n${cast.reading.advice}\nLines: ${cast.mark}`;
  }

  function openShareSheet(mode: "share" | "invite", subject: ShareSubject = "oracle") {
    if (mode === "share" && subject === "oracle" && !selectedOracle) return;
    if (mode === "share" && subject === "decision" && !decisionCast) return;
    setShareSheet({ mode, subject });
  }

  function getSharePayload(mode: "share" | "invite") {
    const subject = shareSheet?.subject ?? "oracle";
    const url = `${window.location.origin}${mode === "invite" ? `?invite=${subject}` : ""}`;
    const text =
      mode === "invite"
        ? subject === "decision"
          ? "Ask REVERENT Decision with me. Choose a question and toss the Wu Zhu coins."
          : subject === "photo"
            ? "Try REVERENT Photo Oracle with me. Open the camera and scan your daily energy."
            : "Draw your daily REVERENT Oracle with me."
        : subject === "decision"
          ? getDecisionShareText(decisionCast)
          : subject === "photo"
            ? "Try REVERENT Photo Oracle: camera-based readings for wealth corner, palm, face, and home energy."
            : getOracleShareText(selectedOracle);
    return { text, url };
  }

  function shareToPlatform(platform: "facebook" | "x" | "whatsapp" | "telegram") {
    if (!shareSheet) return;

    const { text, url } = getSharePayload(shareSheet.mode);
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(text);
    const shareUrls = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      x: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    };

    window.open(shareUrls[platform], "_blank", "noopener,noreferrer");
    setShareSheet(null);
  }

  async function nativeShareCurrent() {
    if (!shareSheet) return;
    const { text, url } = getSharePayload(shareSheet.mode);

    if (navigator.share) {
      await navigator.share({
        title:
          shareSheet.mode === "invite"
            ? shareSheet.subject === "decision"
              ? "Ask REVERENT Decision"
              : shareSheet.subject === "photo"
                ? "Try REVERENT Photo Oracle"
                : "Draw your REVERENT Oracle"
            : shareSheet.subject === "decision"
              ? "REVERENT Decision"
              : shareSheet.subject === "photo"
                ? "REVERENT Photo Oracle"
                : `REVERENT Oracle No. ${selectedOracle?.no}`,
        text,
        url,
      });
      return;
    }

    await navigator.clipboard.writeText(`${text}\n${url}`);
  }

  async function copyShareLink() {
    if (!shareSheet) return;
    const { text, url } = getSharePayload(shareSheet.mode);
    await navigator.clipboard.writeText(`${text}\n${url}`);
    setShareSheet(null);
  }

  async function saveOraclePoster() {
    if (!selectedOracle) return;

    const homepageUrl = window.location.origin;
    const qrDataUrl = await QRCode.toDataURL(homepageUrl, {
      color: { dark: "#1F1D1D", light: "#E8D8B8" },
      margin: 1,
      width: 220,
    });
    const qrImage = await loadImage(qrDataUrl);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1600;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.fillStyle = "#3A1F1F";
    context.fillRect(0, 0, canvas.width, canvas.height);
    const gradient = context.createRadialGradient(540, 140, 80, 540, 360, 760);
    gradient.addColorStop(0, "rgba(184,155,94,0.24)");
    gradient.addColorStop(1, "rgba(31,29,29,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);

    roundRect(context, 86, 96, 908, 1180, 52);
    context.fillStyle = "#1F1D1D";
    context.fill();
    context.strokeStyle = "rgba(184,155,94,0.42)";
    context.lineWidth = 3;
    context.stroke();

    context.fillStyle = "#B89B5E";
    context.font = "700 34px Arial";
    context.fillText("REVERENT ORACLE", 140, 184);

    context.fillStyle = "#E8D8B8";
    context.font = "700 96px Georgia";
    context.fillText(`No. ${selectedOracle.no}`, 140, 330);

    context.font = "700 68px Arial";
    wrapCanvasText(context, `${selectedOracle.adjective} · ${selectedOracle.name}`, 140, 430, 780, 78);

    context.fillStyle = "#9C8F85";
    context.font = "700 34px Arial";
    context.fillText(selectedOracle.level, 140, 560);

    context.fillStyle = "#E8D8B8";
    context.font = "400 46px Georgia";
    wrapCanvasText(context, selectedOracle.text, 140, 680, 790, 64);

    context.fillStyle = "#B89B5E";
    context.font = "700 32px Arial";
    context.fillText(`Direction: ${selectedOracle.direction}`, 140, 1088);

    context.drawImage(qrImage, 140, 1320, 170, 170);
    context.fillStyle = "#E8D8B8";
    context.font = "700 34px Arial";
    context.fillText("Scan for your daily oracle", 340, 1388);
    context.fillStyle = "#9C8F85";
    context.font = "400 28px Arial";
    context.fillText("REVERENT谒问东方", 340, 1434);

    const link = document.createElement("a");
    link.download = `reverent-oracle-${selectedOracle.no}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <main className="page-shell">
      {showFortune && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="fortune-modal">
            <p className="eyebrow">Daily Fortune</p>
            <h2>Your energy opens through quiet confidence.</h2>
            <p>
              Start southeast, wear jade or cream, and schedule your most delicate conversation after the first work block.
            </p>
            <button className="primary-btn" onClick={() => setShowFortune(false)} type="button">
              Begin the day
            </button>
          </div>
        </div>
      )}

      {showOracleSheet && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Daily oracle draw">
          <div className="oracle-sheet">
            <div className="auth-sheet-head">
              <div>
                <p className="eyebrow">Daily Oracle</p>
                <h2>One draw per day</h2>
              </div>
              <button onClick={() => setShowOracleSheet(false)} type="button">
                ×
              </button>
            </div>
            <div className={selectedOracle ? "oracle-lot revealed" : "oracle-lot"}>
              <span className={`oracle-art ${selectedOracle?.art ?? "sealed"}`} aria-hidden="true" />
              <strong className="oracle-main-title">
                {selectedOracle
                  ? selectedOracle.adjective
                  : "Tap to receive today’s sign"}
              </strong>
              {selectedOracle && <em className="oracle-sub-title">{selectedOracle.name}</em>}
              {selectedOracle && <small>No. {selectedOracle.no} · {selectedOracle.level}</small>}
              <p>
                {selectedOracle
                  ? selectedOracle.text
                  : "Your daily lot can be drawn once. It stays with you until tomorrow."}
              </p>
            </div>
            <div className="oracle-actions">
              {!selectedOracle ? (
                <button className="primary-btn oracle-draw-btn" onClick={drawOracleLot} type="button">
                  Draw
                </button>
              ) : (
                <>
                  <button className="secondary-btn" onClick={() => openShareSheet("share", "oracle")} type="button">
                    <span className="ios-share-icon" aria-hidden="true" />
                    Share
                  </button>
                  <button className="secondary-btn" onClick={saveOraclePoster} type="button">
                    <span className="ios-save-icon" aria-hidden="true" />
                    Save
                  </button>
                  <button className="secondary-btn" onClick={() => openShareSheet("invite", "oracle")} type="button">
                    <span className="ios-invite-icon" aria-hidden="true" />
                    Invite
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showDecisionSheet && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Wu Zhu decision oracle">
          <div className="decision-sheet">
            <div className="auth-sheet-head">
              <div>
                <p className="eyebrow">Decision</p>
                <h2>Wu Zhu Counsel</h2>
              </div>
              <button onClick={() => setShowDecisionSheet(false)} type="button">
                ×
              </button>
            </div>
            <p className="decision-rule">
              Choose one life question. The app tosses three Wu Zhu coins six times, using the familiar
              Western I Ching coin rule: 6 and 9 are changing lines, 7 and 8 are stable lines.
            </p>
            <div className="decision-category-grid">
              {decisionCategories.map((category) => (
                <button
                  className={decisionCategory === category.id ? "active" : ""}
                  key={category.id}
                  onClick={() => {
                    setDecisionCategory(category.id);
                    setDecisionCast(null);
                    setIsDecisionCasting(false);
                  }}
                  type="button"
                >
                  <span>{category.label}</span>
                  <small>{category.question}</small>
                </button>
              ))}
            </div>
            <div className={`coin-cast-card ${isDecisionCasting ? "is-casting" : ""}`}>
              <div className="coin-lines" aria-hidden="true">
                {(decisionCast?.lines ?? Array.from({ length: 6 })).map((line, index) => (
                  <span className={line ? `coin-line ${line.line} ${line.changing ? "changing" : ""}` : "coin-line empty"} key={index}>
                    {line && <i>{line.value}</i>}
                  </span>
                ))}
              </div>
              <div>
                <div className="coin-toss-stage" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <strong>{decisionCast ? decisionCast.reading.title : "Ask once, then toss"}</strong>
                <p>
                  {isDecisionCasting
                    ? "The coins are turning. Let the lines settle before reading the answer."
                    : decisionCast
                      ? decisionCast.reading.advice
                      : "Best for love, money, family, and timing questions that need a calm first direction."}
                </p>
                {decisionCast && <small>{decisionCast.reading.level} · {decisionCast.mark}</small>}
              </div>
            </div>
            <div className="oracle-actions">
              <button className="primary-btn oracle-draw-btn" disabled={isDecisionCasting} onClick={castDecisionCoins} type="button">
                {isDecisionCasting ? "Casting..." : "Toss Coins"}
              </button>
              {decisionCast && (
                <>
                  <button className="secondary-btn" onClick={() => openShareSheet("share", "decision")} type="button">
                    <span className="ios-share-icon" aria-hidden="true" />
                    Share
                  </button>
                  <button className="secondary-btn" onClick={() => openShareSheet("invite", "decision")} type="button">
                    <span className="ios-invite-icon" aria-hidden="true" />
                    Invite
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showCalendarSheet && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Daily timing calendar">
          <div className="calendar-sheet">
            <div className="auth-sheet-head">
              <div>
                <p className="eyebrow">Calendar</p>
                <h2>Sync today&apos;s timing</h2>
              </div>
              <button onClick={() => setShowCalendarSheet(false)} type="button">
                ×
              </button>
            </div>
            <div className="calendar-pulse-card">
              <span>Best first ritual</span>
              <strong>{calendarEvents[0].time}</strong>
              <p>{calendarEvents[0].advice}</p>
            </div>
            <div className="calendar-mini-timeline">
              {calendarEvents.map((event) => (
                <article key={event.title}>
                  <time>{event.time}</time>
                  <div>
                    <span>{event.type}</span>
                    <strong>{event.title}</strong>
                  </div>
                </article>
              ))}
            </div>
            <div className="calendar-actions sheet-actions">
              <a className="primary-btn" href={calendarLinks.google} rel="noreferrer" target="_blank">
                Google
              </a>
              <a className="secondary-btn" href={calendarLinks.outlook} rel="noreferrer" target="_blank">
                Outlook
              </a>
              <a className="secondary-btn" download="dao-daily-ritual.ics" href={icsLink || undefined}>
                Apple / Android
              </a>
            </div>
          </div>
        </div>
      )}

      {showRitualSheet && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Ritual reset">
          <div className="ritual-sheet">
            <div className="auth-sheet-head">
              <div>
                <p className="eyebrow">Ritual</p>
                <h2>One-minute reset</h2>
              </div>
              <button
                onClick={() => {
                  setShowRitualSheet(false);
                  setIsRitualRunning(false);
                }}
                type="button"
              >
                ×
              </button>
            </div>
            <div className={isRitualRunning ? "ritual-orb is-running" : "ritual-orb"}>
              <span>{isRitualRunning ? "Inhale" : "Ready"}</span>
              <strong>4 - 7 - 8</strong>
              <small>{meditations[activeRitualIndex].duration}</small>
            </div>
            <div className="ritual-choice-list">
              {meditations.map((item, index) => (
                <button
                  className={activeRitualIndex === index ? "active" : ""}
                  key={item.title}
                  onClick={() => {
                    setActiveRitualIndex(index);
                    setIsRitualRunning(false);
                  }}
                  type="button"
                >
                  <span>{item.duration}</span>
                  <strong>{item.title}</strong>
                  <small>{item.goal}</small>
                </button>
              ))}
            </div>
            <div className="oracle-actions">
              <button className="primary-btn oracle-draw-btn" onClick={() => setIsRitualRunning((value) => !value)} type="button">
                {isRitualRunning ? "Pause" : "Begin"}
              </button>
              <a className="secondary-btn" download="dao-daily-ritual.ics" href={icsLink || undefined}>
                Schedule
              </a>
            </div>
          </div>
        </div>
      )}

      {showAuthSheet && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Sign in options">
          <div className="auth-sheet">
            <div className="auth-sheet-head">
              <div>
                <p className="eyebrow">Sign in</p>
                <h2>Continue with</h2>
              </div>
              <button onClick={() => setShowAuthSheet(false)} type="button">
                ×
              </button>
            </div>
            <div className="auth-provider-list">
              {authProviders.map((provider) => (
                <button key={provider.name} onClick={handleSignIn} type="button">
                  <span>{provider.mark}</span>
                  {provider.name}
                </button>
              ))}
            </div>
            <p>Save reports, alerts, scans, and unlocked readings.</p>
          </div>
        </div>
      )}

      {shareSheet && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Share options">
          <div className="share-sheet">
            <div className="auth-sheet-head">
              <div>
                <p className="eyebrow">{shareSheet.mode === "invite" ? "Invite" : "Share"}</p>
                <h2>
                  {shareSheet.mode === "invite"
                    ? shareSheet.subject === "decision"
                      ? "Call a friend to decide"
                      : shareSheet.subject === "photo"
                        ? "Call a friend to scan"
                        : "Call a friend to draw"
                    : shareSheet.subject === "decision"
                      ? "Send your counsel"
                      : shareSheet.subject === "photo"
                        ? "Send photo oracle"
                        : "Send your oracle"}
                </h2>
              </div>
              <button onClick={() => setShareSheet(null)} type="button">
                ×
              </button>
            </div>
            <p className="share-sheet-copy">
              {shareSheet.mode === "invite"
                ? shareSheet.subject === "decision"
                  ? "Invite sends a clean link so friends can ask their own question and toss the Wu Zhu coins."
                  : shareSheet.subject === "photo"
                    ? "Invite sends a clean link so friends can open the camera-based photo oracle."
                    : "Invite sends a clean link so friends can open REVERENT and draw their own daily oracle."
                : shareSheet.subject === "decision"
                  ? "Share posts this decision counsel to social channels or the system share sheet."
                  : shareSheet.subject === "photo"
                    ? "Share posts the photo reading entry to social channels or the system share sheet."
                    : "Share posts your drawn oracle result to social channels or the system share sheet."}
            </p>
            <div className="share-option-grid">
              <button onClick={() => shareToPlatform("facebook")} type="button">
                <span className="share-brand facebook">f</span>
                Facebook
              </button>
              <button onClick={() => shareToPlatform("x")} type="button">
                <span className="share-brand x">X</span>
                X
              </button>
              <button onClick={() => shareToPlatform("whatsapp")} type="button">
                <span className="share-brand whatsapp">W</span>
                WhatsApp
              </button>
              <button onClick={() => shareToPlatform("telegram")} type="button">
                <span className="share-brand telegram">T</span>
                Telegram
              </button>
              <button onClick={nativeShareCurrent} type="button">
                <span className="ios-share-icon" aria-hidden="true" />
                System
              </button>
              <button onClick={copyShareLink} type="button">
                <span className="share-brand copy">⧉</span>
                Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {isCameraOpen && (
        <div className="camera-sheet" role="dialog" aria-modal="true" aria-label="Live camera scanner">
          <div className="camera-phone">
            <div className="camera-header">
              <button onClick={closeCamera} type="button">
                Close
              </button>
              <strong>Live Mystic Scan</strong>
              <span>{scanState === "scanning" ? "Scanning" : "Ready"}</span>
            </div>
            <div className="live-view">
              {cameraError ? (
                <div className="camera-error">{cameraError}</div>
              ) : (
                <video muted playsInline ref={videoRef} />
              )}
              <div className="scan-frame live" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="scan-line active" aria-hidden="true" />
            </div>
            <div className="camera-controls">
              <label>
                Album
                <input accept="image/*" onChange={handleImageInput} type="file" />
              </label>
              <button className="shutter-btn" onClick={captureCameraPhoto} type="button" aria-label="Capture photo" />
              <button onClick={() => setReadingMode(readingMode === "selfie" ? "wealth" : "selfie")} type="button">
                Switch
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="hero app-hero" id="top">
        {activeTab === "daily" && (
        <section className="native-app-board" aria-label="Home — daily guidance and highlights">
          <div className="native-phone">
            <div className="native-scroll">
              <article className="dao-home-hero app-screen-card">
                <div className="dao-hero-copy">
                  <h1 className="dao-hero-title">Timeless Guidance</h1>
                  <p className="dao-hero-sub">
                    Steady breath, softer pace—everyday Dao, distilled.
                  </p>
                  <div className="dao-hero-actions">
                    <a className="dao-hero-cta" href="#home-products">
                      Discover Dao
                    </a>
                  </div>
                </div>
                <div className="dao-master-visual" aria-hidden="true">
                  <span className="incense-smoke" />
                </div>
                <div className="dao-trust-row" aria-label="Platform highlights">
                  <span>Authentic Daoist Tradition</span>
                  <span>Personalized Guidance</span>
                  <span>Global Community</span>
                </div>
              </article>

              <article className="dao-master-card app-screen-card">
                <div className="master-avatar" aria-hidden="true" />
                <div>
                  <span>Meet your founder</span>
                  <strong>Devoted to the DAO</strong>
                  <p>
                    A calm guide for daily practice, auspicious timing, and Eastern wisdom in modern routines.
                  </p>
                </div>
              </article>

              <article className="birth-chart-card app-screen-card" aria-labelledby="birth-chart-title">
                <div className="birth-chart-card__head">
                  <span className="birth-chart-card__eyebrow">{t.birthChartEyebrow}</span>
                  <strong id="birth-chart-title">{t.birthChartTitle}</strong>
                  <p>{t.birthChartHint}</p>
                </div>
                <form className="birth-chart-form" onSubmit={handleBirthChartSubmit} noValidate>
                  <label className="birth-chart-field">
                    <span>{t.birthChartDateLabel}</span>
                    <input
                      max={localDateInputMax()}
                      min="1900-01-01"
                      onChange={(event) => setBirthDate(event.target.value)}
                      required
                      type="date"
                      value={birthDate}
                    />
                  </label>
                  <label className="birth-chart-field">
                    <span>{t.birthChartTimeLabel}</span>
                    <input onChange={(event) => setBirthTime(event.target.value)} type="time" value={birthTime} />
                  </label>
                  {birthChartError ? (
                    <p className="birth-chart-error" role="alert">
                      {birthChartError}
                    </p>
                  ) : null}
                  <div className="birth-chart-actions">
                    <button className="primary-btn" type="submit">
                      {t.birthChartSubmit}
                    </button>
                    <button className="secondary-btn" onClick={resetBirthChart} type="button">
                      {t.birthChartClear}
                    </button>
                  </div>
                </form>
                {birthReport ? (
                  <div className="birth-chart-result birth-chart-result--stationery">
                    <p className="birth-chart-result__title">{t.birthChartResultTitle}</p>
                    <p className="birth-chart-result__meta">
                      {t.birthChartBornLabel}: {birthReport.summaryDate}
                    </p>
                    <p className="birth-chart-free-note">{t.birthChartFreeNote}</p>
                    <div className="birth-chart-report-body">
                      <p className="birth-chart-report-line birth-chart-report-line--free">
                        {t.birthChartLine1.replace(
                          "{stem}",
                          STEM_DISPLAY[language][birthReport.stemIndex] ?? STEM_DISPLAY.en[birthReport.stemIndex],
                        )}
                      </p>
                      <p className="birth-chart-report-line birth-chart-report-line--free">{t.birthChartLine2}</p>
                      <p className="birth-chart-report-line birth-chart-report-line--free">{t.birthChartLine3}</p>
                      <div className="birth-chart-locked">
                        <p className="birth-chart-report-line birth-chart-report-line--locked">{t.birthChartLine4}</p>
                        <p className="birth-chart-report-line birth-chart-report-line--locked">{t.birthChartLine5}</p>
                        <p className="birth-chart-report-line birth-chart-report-line--locked">{t.birthChartLine6}</p>
                        <p className="birth-chart-report-line birth-chart-report-line--locked">{t.birthChartLine7}</p>
                        <p className="birth-chart-report-line birth-chart-report-line--locked">{t.birthChartLine8}</p>
                      </div>
                    </div>
                    <button
                      className="primary-btn birth-chart-view-full-btn"
                      onClick={() => {
                        try {
                          sessionStorage.setItem(
                            "birth-report-preview",
                            JSON.stringify({
                              summaryDate: birthReport.summaryDate,
                              stemIndex: birthReport.stemIndex,
                              language,
                            }),
                          );
                        } catch {
                          /* ignore quota / private mode */
                        }
                        router.push("/birth-report");
                      }}
                      type="button"
                    >
                      {t.birthChartViewFull}
                    </button>
                  </div>
                ) : null}
              </article>

              <section
                className="dao-object-showcase app-screen-card"
                id="home-products"
                aria-label="Sacred ritual objects"
              >
                <div className="dao-object-row">
                  {shopItems.slice(0, 4).map((item) => {
                    const href = shopProductUrl(item.handle);
                    const body = (
                      <>
                        <div className="dao-object-art">
                          <img
                            alt={item.name}
                            loading="lazy"
                            src={publicAssetPath(item.image)}
                            onError={(e) => {
                              e.currentTarget.src = publicAssetPath("/daoist-master.svg");
                            }}
                          />
                        </div>
                        <strong>{item.name}</strong>
                        <small className="dao-object-price">{item.price}</small>
                        <p className="dao-object-hook">{item.hook}</p>
                      </>
                    );
                    return href ? (
                      <a
                        key={item.name}
                        className="dao-object-row-card"
                        href={href}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {body}
                      </a>
                    ) : (
                      <article key={item.name}>{body}</article>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </section>
        )}
      </header>

      {activeTab === "daily" && <section className="section tab-screen" id="daily" aria-label="Today" />}

      {activeTab === "calendar" && (
      <section className="section split tab-screen" id="calendar">
        <div>
          <p className="eyebrow">Calendar Sync</p>
          <h2>Apple, Google, Android, and Outlook daily life hooks.</h2>
          <p>
            Google Calendar covers most web and Android users. Apple Calendar and Outlook are supported through
            downloadable ICS events now, with native app integrations ready for a future mobile app.
          </p>
          <div className="calendar-actions">
            <a className="primary-btn" href={calendarLinks.google} rel="noreferrer" target="_blank">
              Google Calendar
            </a>
            <a className="secondary-btn" href={calendarLinks.outlook} rel="noreferrer" target="_blank">
              Outlook
            </a>
            <a className="secondary-btn" download="dao-daily-ritual.ics" href={icsLink || undefined}>
              Apple / Android ICS
            </a>
          </div>
        </div>
        <div className="timeline-card">
          {calendarEvents.map((event) => (
            <article key={event.title}>
              <time>{event.time}</time>
              <div>
                <span>{event.type}</span>
                <strong>{event.title}</strong>
                <p>{event.advice}</p>
              </div>
            </article>
          ))}
        </div>
        <article className="app-screen-card compact-list-card calendar-modules">
          <div className="module-title-row">
            <div>
              <span>Next Steps</span>
              <strong>Daily life modules</strong>
            </div>
          </div>
          <button onClick={() => setActiveTab("photo")} type="button">
            Scan fortune, palm, home, wealth corner
          </button>
          <button onClick={() => setActiveTab("meditation")} type="button">
            Schedule meditation and spiritual practice
          </button>
          <button onClick={() => setActiveTab("shop")} type="button">
            Unlock full report and ritual kit
          </button>
        </article>
      </section>
      )}

      {activeTab === "photo" && (
      <section className="section tab-screen" id="photo">
        <div className="section-heading">
          <p className="eyebrow">Photo Intelligence</p>
          <h2>Free readings first, paid depth after the third line.</h2>
          <p>
            This MVP simulates the product flow. In production, the same surface can connect to a vision model, user
            profile, payment provider, and saved report database.
          </p>
        </div>

        <div className="reader-layout app-reader-layout">
          <div className="upload-panel">
            <div className="panel-topline">
              <div>
                <span>01</span>
                <strong>Select scan type</strong>
              </div>
              <div>
                <span>02</span>
                <strong>Capture or upload</strong>
              </div>
              <div>
                <span>03</span>
                <strong>Unlock report</strong>
              </div>
            </div>
            <div className="mode-grid">
              {(Object.keys(readingModes) as ReadingMode[]).map((mode) => (
                <button
                  className={readingMode === mode ? "mode-card active" : "mode-card"}
                  key={mode}
                  onClick={() => {
                    setReadingMode(mode);
                    setIsUnlocked(false);
                  }}
                  type="button"
                >
                  <strong>{readingModes[mode].title}</strong>
                  <span>{readingModes[mode].detail}</span>
                </button>
              ))}
            </div>
            <div className={`scan-stage ${imagePreview ? "has-image" : ""} ${scanState === "scanning" ? "is-scanning" : ""}`}>
              {imagePreview ? (
                <img alt="Uploaded preview" src={imagePreview} />
              ) : (
                <div className="scan-placeholder">
                  <div className="scan-icon" />
                  <strong>Align face, palm, room, or wealth corner</strong>
                  <span>App-style scanner with camera and album entry points.</span>
                </div>
              )}
              <div className="scan-frame" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="scan-line" aria-hidden="true" />
              <div className="scan-status">
                {scanState === "empty" && "Ready to scan"}
                {scanState === "scanning" && t.scanning}
                {scanState === "ready" && t.scanReady}
              </div>
            </div>
            <div className="capture-actions">
              <button className="camera-btn" onClick={() => setIsCameraOpen(true)} type="button">
                {t.cameraCta}
              </button>
              <label className="album-btn">
                {t.galleryCta}
                <input accept="image/*" onChange={handleImageInput} type="file" />
              </label>
            </div>
          </div>

          <article className="report-card">
            <p className="eyebrow">{t.freePreview}</p>
            <h3>{reading.title}</h3>
            <div className={isUnlocked ? "report-lines" : "report-lines locked"}>
              {reading.lines.map((line, index) => (
                <p key={line}>{index + 1}. {line}</p>
              ))}
            </div>
            {!isUnlocked && (
              <div className="paywall">
                <strong>{t.reportTitle}</strong>
                <p>{t.paywall}</p>
                <button className="primary-btn" onClick={() => setIsUnlocked(true)} type="button">
                  {t.unlock}
                </button>
              </div>
            )}
          </article>
        </div>
      </section>
      )}

      {activeTab === "meditation" && (
      <section className="section tab-screen meditation-tab-screen" id="meditation">
        <div className="meditation-tab-stack">
          <article className="daily-score-card app-screen-card">
            <div>
              <span>Energy Score</span>
              <strong>{energyScore}</strong>
              <p>Gentle Momentum · lucky window opens at 10:30 AM</p>
            </div>
            <div
              className="ring-chart"
              style={
                {
                  "--score": `${energyScore}%`,
                  "--score-angle": `${energyScore * 3.6}deg`,
                  "--ring-color": energyRingColor,
                } as React.CSSProperties
              }
            >
              <i className="ring-ripple-layer primary" aria-hidden="true" />
              <i className="ring-ripple-layer secondary" aria-hidden="true" />
              <span>{energyScore}%</span>
            </div>
            {todayLuckyColor && (
              <div
                className="color-whisper"
                style={{ "--lucky-color": energyRingColor } as React.CSSProperties}
              >
                <span />
                <small>{todayLuckyColor}</small>
              </div>
            )}
          </article>

          <div className="meditation-practice-modules" role="list" aria-label="Guided practice modules">
            {meditations.map((item, index) => (
              <button
                key={item.title}
                type="button"
                className="meditation-practice-tile"
                onClick={() => {
                  setActiveRitualIndex(index);
                  setShowRitualSheet(true);
                }}
              >
                <span className="meditation-practice-tile__duration">{item.duration}</span>
                <strong className="meditation-practice-tile__title">{item.title}</strong>
                <small className="meditation-practice-tile__goal">{item.goal}</small>
                <span className="meditation-practice-tile__cta">Open</span>
              </button>
            ))}
          </div>

          <div className="meditation-daily-fortune app-screen-card" aria-label="Personal daily fortune">
            {!isSignedIn && (
              <div className="login-nudge" role="status">
                <button className="login-nudge-cta" onClick={() => setShowAuthSheet(true)} type="button">
                  {t.noLoginCta}
                </button>
                <span className="login-nudge-hint">{t.noLoginHint}</span>
              </div>
            )}
            <div className="card-grid four meditation-daily-signal-grid">
              {dailySignals.map((signal) => (
                <article className="glass-card glass-card--daily-signal" key={signal.label}>
                  <div className="glass-card-body">
                    <span>{signal.label}</span>
                    <strong>{signal.value}</strong>
                    <p>{signal.note}</p>
                  </div>
                  <DailySignalAccent signal={signal} />
                </article>
              ))}
            </div>
          </div>

          <section className="dao-service-showcase app-screen-card" aria-label="Spiritual consultation services">
            <span>Spiritual Consultation</span>
            <h2>Navigate Life. Find Your Path.</h2>
            <div className="dao-service-grid meditation-quick-grid">
              {quickActions.map((action) => (
                <button key={action.id} onClick={() => handleQuickAction(action.id)} type="button">
                  <i className={`dao-icon ${action.id}`} aria-hidden="true" />
                  <strong>{action.title}</strong>
                  <small>{action.hint}</small>
                </button>
              ))}
            </div>
          </section>
        </div>
      </section>
      )}

      {activeTab === "social" && (
      <section className="section split tab-screen" id="social">
        <div>
          <p className="eyebrow">Social Currency</p>
          <h2>Built to be shared, compared, and talked about.</h2>
          <p>
            Every free experience can output a beautiful card, making the product a daily conversation starter for
            friends, couples, roommates, coworkers, and pet owners.
          </p>
        </div>
      </section>
      )}

      {activeTab === "shop" && (
      <section className="section tab-screen" id="shop">
        <div className="card-grid four">
          {shopItems.map((item) => {
            const href = shopProductUrl(item.handle);
            return (
              <article className="product-card" key={item.name}>
                <div className="product-art">
                  <img
                    alt={item.name}
                    loading="lazy"
                    src={publicAssetPath(item.image)}
                    onError={(e) => {
                      e.currentTarget.src = publicAssetPath("/daoist-master.svg");
                    }}
                  />
                </div>
                <span>{item.tag}</span>
                <strong>{item.name}</strong>
                <p className="product-hook">{item.hook}</p>
                <p className="product-price">{item.price}</p>
                {href ? (
                  <a className="ghost-btn" href={href} rel="noopener noreferrer" target="_blank">
                    View on Shopify
                  </a>
                ) : (
                  <button className="ghost-btn" type="button" disabled title="Set SHOPIFY_STORE_DOMAIN in .env.local and rebuild">
                    View on Shopify
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>
      )}

      <div className="mobile-bottom-dock">
        <div className="app-utility-bar" aria-label="Language and account">
          <label className="language-switcher" aria-label={t.language}>
            <span aria-hidden="true">🌐</span>
            <select value={language} onChange={(event) => setLanguage(event.target.value as Language)}>
              <option value="en">ENGLISH</option>
              <option value="zh">CHINESE</option>
              <option value="es">ESPAÑOL</option>
            </select>
          </label>
          <button className="ghost-btn app-utility-signin" onClick={() => setShowAuthSheet(true)} type="button">
            SIGN IN
          </button>
        </div>
        <nav className="mobile-bottom-nav" aria-label="Primary mobile navigation">
          {navTabs.map((section) => (
            <button
              className={activeTab === section.id ? "active" : ""}
              key={section.id}
              onClick={() => setActiveTab(section.id)}
              type="button"
            >
              {section.label[language]}
            </button>
          ))}
        </nav>
      </div>
    </main>
  );
}

function buildCalendarLinks() {
  const start = new Date();
  start.setHours(7, 40, 0, 0);
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const title = "Dao Daily morning alignment ritual";
  const details = "Open Dao Daily, review your daily fortune, breathe for one minute, and check your lucky color.";
  const location = "Dao Daily";
  const googleDate = `${formatGoogleDate(start)}/${formatGoogleDate(end)}`;
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    title,
  )}&dates=${googleDate}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(location)}`;
  const outlook = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(
    title,
  )}&body=${encodeURIComponent(details)}&startdt=${encodeURIComponent(start.toISOString())}&enddt=${encodeURIComponent(
    end.toISOString(),
  )}&location=${encodeURIComponent(location)}`;
  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dao Daily//Mystic Ritual//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@daodaily.local`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${details}`,
    `LOCATION:${location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return {
    google,
    outlook,
    ics: `data:text/calendar;charset=utf8,${encodeURIComponent(icsContent)}`,
  };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function getOracleDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadTodayOracle() {
  if (typeof window === "undefined") return null;

  const savedDate = window.localStorage.getItem("reverent-oracle-date");
  const savedNo = Number(window.localStorage.getItem("reverent-oracle-no"));
  if (savedDate !== getOracleDateKey() || !savedNo) return null;

  return oracleLots.find((lot) => lot.no === savedNo) ?? null;
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function wrapCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;

  words.forEach((word, index) => {
    const testLine = line ? `${line} ${word}` : word;
    const metrics = context.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      context.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
      return;
    }

    line = testLine;
    if (index === words.length - 1) {
      context.fillText(line, x, cursorY);
    }
  });
}

function formatGoogleDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function formatIcsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
