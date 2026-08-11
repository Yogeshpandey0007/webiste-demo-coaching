import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Dumbbell, Flame, Sun, Snowflake, MessageCircle, X, Send, User, Phone,
  Calendar, Clock, CheckCircle2, ChevronRight, ChevronDown, Search,
  Users, TrendingUp, Sparkles, ArrowRight, Star, MapPin, Mail,
  LayoutDashboard, ListChecks, CalendarCheck, RefreshCw, PlusCircle,
  BookOpen, Bell, BarChart3, Zap, ArrowLeft, Check, Target, Activity,
  ChevronLeft, Filter, XCircle, AlertCircle, Trophy, Info
} from "lucide-react";

/* ============================================================================
   DESIGN TOKENS — "Lane System"
   Ink/steel base for the customer site (gym-at-dawn), bone/steel-blue for the
   operator dashboard (command-center precision). Ember = HOT, Amber = WARM,
   Steel-blue = COLD. Diagonal "lane" stripes (track / gym-floor tape) recur
   as dividers and as the score bar fill — the one signature motif.
============================================================================ */
const C = {
  ink: "#12100D",
  ink2: "#1B1712",
  ink3: "#242019",
  steelLine: "#332C22",
  bone: "#F5F3EE",
  bone2: "#EAE6DC",
  bone3: "#DDD8CB",
  paper: "#FFFFFF",
  ember: "#FF4419",
  emberDark: "#D22F0C",
  emberLight: "#FF7A47",
  amber: "#FFAE1F",
  amberLight: "#FFCE70",
  steelBlue: "#2F63E6",
  steelBlueLight: "#7DA1F5",
  ok: "#1FAF6A",
  okLight: "#57D496",
  textInk: "#14110D",
  textBone: "#F5F3EE",
  muted: "#8C8674",
  mutedInk: "#5B564A",
};

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');";
const F_DISPLAY = "'Oswald', sans-serif";
const F_BODY = "'Inter', sans-serif";
const F_MONO = "'JetBrains Mono', monospace";

const TIER_META = {
  hot: { label: "HOT", color: C.ember, dark: C.emberDark, light: C.emberLight, Icon: Flame, blurb: "Ready 0–7 days" },
  warm: { label: "WARM", color: C.amber, dark: "#D68C00", light: C.amberLight, Icon: Sun, blurb: "1–4 weeks out" },
  cold: { label: "COLD", color: C.steelBlue, dark: "#1E46B0", light: C.steelBlueLight, Icon: Snowflake, blurb: "Researching" },
};

const STATUS_FLOW = ["NEW", "CONTACTED", "QUALIFIED", "APPOINTMENT", "CONVERTED"];
const STATUS_META = {
  NEW: { label: "New", color: C.steelBlue },
  CONTACTED: { label: "Contacted", color: "#8C5AE8" },
  QUALIFIED: { label: "Qualified", color: C.amber },
  APPOINTMENT: { label: "Appointment", color: "#0EA5A5" },
  CONVERTED: { label: "Converted", color: C.ok },
};

const SERVICES = [
  { id: "pt", name: "Personal Training", price: 4999, period: "/mo", desc: "1-on-1 coaching with a dedicated trainer, a custom training block, and nutrition guidance.", Icon: Dumbbell, tag: "Most Popular" },
  { id: "bp", name: "Beginner Program", price: 2999, period: "/mo", desc: "Small-group sessions built for people starting from zero — form first, results follow.", Icon: Activity, tag: null },
  { id: "fc", name: "Fitness Consultation", price: 0, period: "Free", desc: "A 30-minute body assessment and goal-setting session with a PrimeFit coach.", Icon: Target, tag: "Free" },
];

const HOURS = [
  { d: "Monday – Saturday", h: "6:00 AM – 10:00 PM" },
  { d: "Sunday", h: "7:00 AM – 12:00 PM" },
];

/* ============================================================================
   MOCK SERVICE LAYER — aiService
   Deterministic, explainable scoring so the demo is reproducible.
============================================================================ */
const aiService = {
  scoreLead({ serviceId, timeline, hasPhone }) {
    let score = 0;
    const reasons = [];

    if (timeline === "immediate") { score += 50; reasons.push("wants to start within 7 days"); }
    else if (timeline === "soon") { score += 30; reasons.push("plans to start in 2–4 weeks"); }
    else { score += 12; reasons.push("is still researching options"); }

    if (serviceId === "pt") { score += 25; reasons.push("chose the premium Personal Training plan"); }
    else if (serviceId === "bp") { score += 18; reasons.push("chose the paid Beginner Program"); }
    else { score += 10; reasons.push("requested a free consultation"); }

    if (hasPhone) { score += 15; reasons.push("shared a direct phone number"); }

    score = Math.min(100, score);
    const tier = score >= 80 ? "hot" : score >= 50 ? "warm" : "cold";
    return { score, tier, reasons };
  },

  buildReason(reasons, tier) {
    const lead = tier === "hot" ? "High intent: " : tier === "warm" ? "Moderate intent: " : "Early-stage: ";
    return lead + reasons.join(", ") + ".";
  },

  buildSummary({ name, serviceName, goal, timelineLabel }) {
    const g = goal ? ` for ${goal.toLowerCase()}` : "";
    return `${name} is interested in ${serviceName}${g} and wants to start ${timelineLabel.toLowerCase()}.`;
  },

  faqAnswer(topic) {
    const map = {
      pricing: `Personal Training is ₹4,999/mo, the Beginner Program is ₹2,999/mo, and a first Fitness Consultation is free — no card needed.`,
      timings: `We're open Mon–Sat, 6 AM to 10 PM, and Sun 7 AM to 12 PM. Most people book early morning or evening slots.`,
      location: `PrimeFit Fitness Studio is on Park Road, Meerut, UP. I can share the exact pin when we book your visit.`,
      trainers: `All our coaches are certified trainers who specialise in beginner-friendly form correction and structured strength progressions.`,
    };
    return map[topic] || `Good question — a coach can cover that in detail during your free consultation.`;
  },
};

/* ============================================================================
   MOCK SERVICE LAYER — leadService / appointmentService / notificationService
============================================================================ */
const leadService = {
  nextId: 1000,
  buildLead({ name, phone, serviceId, goal, timeline, source = "AI Chat" }) {
    const service = SERVICES.find((s) => s.id === serviceId);
    const { score, tier, reasons } = aiService.scoreLead({ serviceId, timeline, hasPhone: !!phone });
    const timelineLabel = timeline === "immediate" ? "within 7 days" : timeline === "soon" ? "in 2–4 weeks" : "later, still researching";
    const id = "L" + (leadService.nextId++);
    return {
      id,
      name,
      phone,
      service: service.name,
      serviceId,
      goal: goal || "General fitness",
      timeline: timelineLabel,
      timelineKey: timeline,
      score,
      tier,
      status: "NEW",
      date: new Date().toISOString(),
      summary: aiService.buildSummary({ name, serviceName: service.name, goal, timelineLabel }),
      reason: aiService.buildReason(reasons, tier),
      source,
      conversation: [
        { sender: "ai", text: `Hi! I'm the PrimeFit AI Assistant. What are you looking for today?` },
        { sender: "user", text: service.name },
        { sender: "ai", text: `Great choice. What's your main goal?` },
        { sender: "user", text: goal || "General fitness" },
        { sender: "ai", text: `When would you like to start?` },
        { sender: "user", text: timelineLabel },
        { sender: "ai", text: `Can I get your name and phone number so a coach can reach out?` },
        { sender: "user", text: `${name}, ${phone}` },
      ],
    };
  },
};

const appointmentService = {
  nextId: 500,
  buildAppointment({ lead, date, time, status = "Pending" }) {
    return {
      id: "A" + (appointmentService.nextId++),
      leadId: lead.id,
      name: lead.name,
      phone: lead.phone,
      service: lead.service,
      date,
      time,
      status,
    };
  },
};

function createNotificationService() {
  let listeners = [];
  return {
    subscribe(fn) { listeners.push(fn); return () => { listeners = listeners.filter((l) => l !== fn); }; },
    notify(payload) { listeners.forEach((l) => l(payload)); },
  };
}
const notificationService = createNotificationService();

/* ============================================================================
   SEED / DEMO DATA
============================================================================ */
function iso(daysAgo, h = 10, m = 0) {
  const d = new Date(2026, 7, 11, h, m); // Aug 11 2026 "today"
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

const SEED_LEADS = [
  { id: "L001", name: "Rohit Sharma", phone: "+91 98765 43210", service: "Personal Training", serviceId: "pt", goal: "Muscle gain", timeline: "within 7 days", timelineKey: "immediate", score: 92, tier: "hot", status: "APPOINTMENT", date: iso(1, 9, 12), source: "AI Chat", summary: "Rohit is interested in Personal Training for muscle gain and wants to start within 7 days.", reason: "High intent: wants to start within 7 days, chose the premium Personal Training plan, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hi! I'm the PrimeFit AI Assistant. What are you looking for today?" },
    { sender: "user", text: "Personal Training" },
    { sender: "ai", text: "Great choice — ₹4,999/mo with a dedicated coach. What's your main goal?" },
    { sender: "user", text: "Muscle gain" },
    { sender: "ai", text: "When would you like to start?" },
    { sender: "user", text: "This week if possible" },
    { sender: "ai", text: "Can I get your name and phone number?" },
    { sender: "user", text: "Rohit Sharma, +91 98765 43210" },
    { sender: "ai", text: "Booked you a free consultation slot — a coach will confirm shortly ✅" },
  ] },
  { id: "L002", name: "Priya Chauhan", phone: "+91 91234 56780", service: "Beginner Program", serviceId: "bp", goal: "Weight loss", timeline: "in 2–4 weeks", timelineKey: "soon", score: 61, tier: "warm", status: "QUALIFIED", date: iso(3, 18, 40), source: "AI Chat", summary: "Priya is interested in the Beginner Program for weight loss and wants to start in 2–4 weeks.", reason: "Moderate intent: plans to start in 2–4 weeks, chose the paid Beginner Program, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hi! What brings you to PrimeFit today?" },
    { sender: "user", text: "I'm new to gyms, thinking Beginner Program" },
    { sender: "ai", text: "Perfect fit — ₹2,999/mo, small group, beginner-friendly. Main goal?" },
    { sender: "user", text: "Weight loss" },
    { sender: "ai", text: "When are you looking to start?" },
    { sender: "user", text: "In the next few weeks" },
    { sender: "ai", text: "Got it — name and phone number?" },
    { sender: "user", text: "Priya Chauhan, +91 91234 56780" },
  ] },
  { id: "L003", name: "Ankit Verma", phone: "+91 99887 66554", service: "Personal Training", serviceId: "pt", goal: "Strength & conditioning", timeline: "within 7 days", timelineKey: "immediate", score: 88, tier: "hot", status: "CONVERTED", date: iso(9, 8, 5), source: "AI Chat", summary: "Ankit is interested in Personal Training for strength & conditioning and wanted to start within 7 days.", reason: "High intent: wanted to start within 7 days, chose the premium Personal Training plan, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Welcome! Looking for something specific?" },
    { sender: "user", text: "Personal Training, want a proper coach" },
    { sender: "ai", text: "Great — what's the main goal?" },
    { sender: "user", text: "Strength & conditioning" },
    { sender: "ai", text: "Start timeline?" },
    { sender: "user", text: "ASAP" },
    { sender: "ai", text: "Name and phone please" },
    { sender: "user", text: "Ankit Verma, +91 99887 66554" },
    { sender: "ai", text: "Booked and confirmed — see you at the studio!" },
  ] },
  { id: "L004", name: "Sneha Tyagi", phone: "+91 90123 45671", service: "Fitness Consultation", serviceId: "fc", goal: "General fitness", timeline: "later, still researching", timelineKey: "later", score: 32, tier: "cold", status: "NEW", date: iso(0, 20, 15), source: "AI Chat", summary: "Sneha is interested in a Fitness Consultation and is still researching, no firm timeline yet.", reason: "Early-stage: is still researching options, requested a free consultation, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hi! What are you looking for today?" },
    { sender: "user", text: "Just checking things out, maybe a free consultation" },
    { sender: "ai", text: "No pressure — what's the general goal?" },
    { sender: "user", text: "General fitness" },
    { sender: "ai", text: "When might you start?" },
    { sender: "user", text: "Not sure yet, just researching" },
    { sender: "ai", text: "All good — can I grab your name and number for when you're ready?" },
    { sender: "user", text: "Sneha Tyagi, +91 90123 45671" },
  ] },
  { id: "L005", name: "Vikas Kumar", phone: "+91 97765 12340", service: "Beginner Program", serviceId: "bp", goal: "Weight loss", timeline: "within 7 days", timelineKey: "immediate", score: 85, tier: "hot", status: "CONTACTED", date: iso(2, 7, 30), source: "AI Chat", summary: "Vikas is interested in the Beginner Program for weight loss and wants to start within 7 days.", reason: "High intent: wants to start within 7 days, chose the paid Beginner Program, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hey! How can I help?" },
    { sender: "user", text: "Beginner Program, never worked out before" },
    { sender: "ai", text: "You're in good hands. Main goal?" },
    { sender: "user", text: "Weight loss" },
    { sender: "ai", text: "Start timeline?" },
    { sender: "user", text: "This week" },
    { sender: "ai", text: "Name and phone?" },
    { sender: "user", text: "Vikas Kumar, +91 97765 12340" },
  ] },
  { id: "L006", name: "Neha Gupta", phone: "+91 96543 21098", service: "Personal Training", serviceId: "pt", goal: "Muscle gain", timeline: "in 2–4 weeks", timelineKey: "soon", score: 70, tier: "warm", status: "APPOINTMENT", date: iso(4, 11, 0), source: "AI Chat", summary: "Neha is interested in Personal Training for muscle gain and wants to start in 2–4 weeks.", reason: "Moderate intent: plans to start in 2–4 weeks, chose the premium Personal Training plan, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hi! What can I help you find today?" },
    { sender: "user", text: "Looking at Personal Training" },
    { sender: "ai", text: "Nice — main goal?" },
    { sender: "user", text: "Muscle gain" },
    { sender: "ai", text: "Timeline to start?" },
    { sender: "user", text: "Couple weeks out" },
    { sender: "ai", text: "Name and phone number?" },
    { sender: "user", text: "Neha Gupta, +91 96543 21098" },
    { sender: "ai", text: "Booked a consultation slot for you ✅" },
  ] },
  { id: "L007", name: "Manoj Rathi", phone: "+91 93321 44556", service: "Fitness Consultation", serviceId: "fc", goal: "General fitness", timeline: "later, still researching", timelineKey: "later", score: 28, tier: "cold", status: "NEW", date: iso(0, 13, 45), source: "AI Chat", summary: "Manoj is interested in a Fitness Consultation and is still researching, no firm timeline yet.", reason: "Early-stage: is still researching options, requested a free consultation, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hi! What are you exploring today?" },
    { sender: "user", text: "Just curious about pricing" },
    { sender: "ai", text: "Sure — happy to walk you through it. Free consultation is a good first step. Goal in mind?" },
    { sender: "user", text: "General fitness" },
    { sender: "ai", text: "Timeline?" },
    { sender: "user", text: "No rush, just looking" },
    { sender: "ai", text: "Understood — name and number for later?" },
    { sender: "user", text: "Manoj Rathi, +91 93321 44556" },
  ] },
  { id: "L008", name: "Kavita Singh", phone: "+91 92210 98765", service: "Beginner Program", serviceId: "bp", goal: "Weight loss", timeline: "in 2–4 weeks", timelineKey: "soon", score: 55, tier: "warm", status: "CONTACTED", date: iso(6, 16, 20), source: "AI Chat", summary: "Kavita is interested in the Beginner Program for weight loss and wants to start in 2–4 weeks.", reason: "Moderate intent: plans to start in 2–4 weeks, chose the paid Beginner Program, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hello! What brings you here?" },
    { sender: "user", text: "Beginner Program info please" },
    { sender: "ai", text: "On it — main goal?" },
    { sender: "user", text: "Weight loss" },
    { sender: "ai", text: "When would you start?" },
    { sender: "user", text: "In a few weeks" },
    { sender: "ai", text: "Name and phone?" },
    { sender: "user", text: "Kavita Singh, +91 92210 98765" },
  ] },
  { id: "L009", name: "Suresh Yadav", phone: "+91 95432 10987", service: "Personal Training", serviceId: "pt", goal: "Strength & conditioning", timeline: "within 7 days", timelineKey: "immediate", score: 95, tier: "hot", status: "CONVERTED", date: iso(8, 6, 0), source: "AI Chat", summary: "Suresh is interested in Personal Training for strength & conditioning and wanted to start within 7 days.", reason: "High intent: wanted to start within 7 days, chose the premium Personal Training plan, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Welcome to PrimeFit! What are you after?" },
    { sender: "user", text: "Serious about Personal Training" },
    { sender: "ai", text: "Love that — goal?" },
    { sender: "user", text: "Strength & conditioning" },
    { sender: "ai", text: "Start timeline?" },
    { sender: "user", text: "Immediately" },
    { sender: "ai", text: "Name and phone?" },
    { sender: "user", text: "Suresh Yadav, +91 95432 10987" },
    { sender: "ai", text: "Confirmed and signed up — welcome aboard!" },
  ] },
  { id: "L010", name: "Ritu Malik", phone: "+91 94456 78901", service: "Beginner Program", serviceId: "bp", goal: "General fitness", timeline: "later, still researching", timelineKey: "later", score: 45, tier: "cold", status: "QUALIFIED", date: iso(5, 19, 10), source: "AI Chat", summary: "Ritu is interested in the Beginner Program and is still researching, no firm timeline yet.", reason: "Early-stage: is still researching options, chose the paid Beginner Program, shared a direct phone number.", conversation: [
    { sender: "ai", text: "Hi! What can I help with?" },
    { sender: "user", text: "Thinking about the Beginner Program" },
    { sender: "ai", text: "Good pick — goal in mind?" },
    { sender: "user", text: "General fitness" },
    { sender: "ai", text: "Timeline to start?" },
    { sender: "user", text: "Still deciding" },
    { sender: "ai", text: "No worries — name and phone for follow-up?" },
    { sender: "user", text: "Ritu Malik, +91 94456 78901" },
  ] },
];

const SEED_APPOINTMENTS = [
  { id: "A001", leadId: "L001", name: "Rohit Sharma", phone: "+91 98765 43210", service: "Personal Training", date: "2026-08-12", time: "6:00 PM", status: "Confirmed" },
  { id: "A002", leadId: "L006", name: "Neha Gupta", phone: "+91 96543 21098", service: "Personal Training", date: "2026-08-13", time: "7:00 AM", status: "Pending" },
  { id: "A003", leadId: "L003", name: "Ankit Verma", phone: "+91 99887 66554", service: "Personal Training", date: "2026-08-05", time: "6:30 PM", status: "Completed" },
  { id: "A004", leadId: "L009", name: "Suresh Yadav", phone: "+91 95432 10987", service: "Personal Training", date: "2026-08-03", time: "6:00 AM", status: "Completed" },
  { id: "A005", leadId: "L008", name: "Kavita Singh", phone: "+91 92210 98765", service: "Beginner Program", date: "2026-08-09", time: "5:30 PM", status: "Cancelled" },
];

const RANDOM_NAMES = ["Arjun Malhotra", "Divya Rana", "Karan Bhatt", "Meera Joshi", "Nikhil Chopra", "Simran Kaur"];
const RANDOM_GOALS = ["Muscle gain", "Weight loss", "General fitness", "Strength & conditioning"];

function fmtDate(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtDateTime(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

/* ============================================================================
   SHARED UI ATOMS
============================================================================ */
function LaneDivider({ height = 8, colors = [C.ember, C.emberLight], opacity = 1 }) {
  return (
    <div
      style={{
        height,
        opacity,
        backgroundImage: `repeating-linear-gradient(135deg, ${colors[0]} 0px, ${colors[0]} 10px, ${colors[1]} 10px, ${colors[1]} 20px)`,
      }}
    />
  );
}

function TierBadge({ tier, size = "sm" }) {
  const meta = TIER_META[tier];
  const Icon = meta.Icon;
  const pad = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${pad}`}
      style={{ background: `${meta.color}1A`, color: meta.dark, border: `1px solid ${meta.color}55` }}
    >
      <Icon size={size === "sm" ? 12 : 14} strokeWidth={2.5} />
      {meta.label}
    </span>
  );
}

function StatusPill({ status }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ background: `${meta.color}17`, color: meta.color, border: `1px solid ${meta.color}44` }}
    >
      {meta.label}
    </span>
  );
}

function ScoreLane({ score, tier }) {
  const meta = TIER_META[tier];
  return (
    <div className="flex items-center gap-2 w-full">
      <div className="h-2.5 rounded-full overflow-hidden flex-1" style={{ background: C.bone3 }}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${score}%`,
            backgroundImage: `repeating-linear-gradient(135deg, ${meta.color} 0px, ${meta.color} 5px, ${meta.light} 5px, ${meta.light} 10px)`,
          }}
        />
      </div>
      <span className="text-xs font-bold tabular-nums" style={{ fontFamily: F_MONO, color: meta.dark, minWidth: 28 }}>{score}</span>
    </div>
  );
}

function StatCard({ label, value, Icon, color, sub }) {
  return (
    <div className="rounded-2xl p-4 sm:p-5" style={{ background: C.paper, border: `1px solid ${C.bone3}`, boxShadow: "0 1px 2px rgba(20,17,13,0.04)" }}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: C.mutedInk }}>{label}</span>
        <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}18` }}>
          <Icon size={16} style={{ color }} />
        </span>
      </div>
      <div className="text-3xl font-bold" style={{ fontFamily: F_MONO, color: C.textInk }}>{value}</div>
      {sub && <div className="text-xs mt-1" style={{ color: C.mutedInk }}>{sub}</div>}
    </div>
  );
}

function ToastStack({ toasts }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="rounded-xl px-4 py-3 shadow-xl flex items-start gap-3 animate-[fadeIn_0.25s_ease]"
          style={{ background: C.ink, color: C.textBone, border: `1px solid ${t.color || C.ember}55` }}
        >
          <span className="mt-0.5">{t.emoji || "🔔"}</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold" style={{ fontFamily: F_DISPLAY, letterSpacing: 0.3 }}>{t.title}</div>
            {t.message && <div className="text-xs mt-0.5" style={{ color: C.muted }}>{t.message}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionEyebrow({ children, dark }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="w-6 h-[2px]" style={{ background: C.ember }} />
      <span className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: dark ? C.emberLight : C.ember, fontFamily: F_BODY }}>
        {children}
      </span>
    </div>
  );
}

/* ============================================================================
   CUSTOMER SITE — sections
============================================================================ */
function NavBar({ onOpenChat }) {
  const [open, setOpen] = useState(false);
  const links = ["Services", "Pricing", "Testimonials", "FAQ", "Contact"];
  return (
    <header className="sticky top-0 z-40" style={{ background: `${C.ink}F2`, backdropFilter: "blur(10px)", borderBottom: `1px solid ${C.steelLine}` }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: C.ember }}>
            <Dumbbell size={18} color="#fff" strokeWidth={2.5} />
          </span>
          <span className="font-bold text-lg" style={{ fontFamily: F_DISPLAY, color: C.textBone, letterSpacing: 0.5 }}>
            PRIME<span style={{ color: C.ember }}>FIT</span>
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-7">
          {links.map((l) => (
            <a key={l} href={`#${l.toLowerCase()}`} className="text-sm font-medium hover:opacity-100 transition" style={{ color: C.muted }}>
              {l}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenChat}
            className="hidden sm:inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition hover:brightness-110"
            style={{ background: C.ember, color: "#fff" }}
          >
            <Sparkles size={14} /> Talk to AI
          </button>
          <button className="md:hidden" onClick={() => setOpen((o) => !o)} style={{ color: C.textBone }}>
            {open ? <X size={22} /> : <ListChecks size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden px-5 pb-4 flex flex-col gap-3" style={{ borderTop: `1px solid ${C.steelLine}` }}>
          {links.map((l) => (
            <a key={l} href={`#${l.toLowerCase()}`} onClick={() => setOpen(false)} className="text-sm font-medium pt-3" style={{ color: C.muted }}>
              {l}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}

function Hero({ onOpenChat }) {
  return (
    <section className="relative overflow-hidden" style={{ background: `radial-gradient(ellipse 80% 60% at 50% -10%, ${C.ink3}, ${C.ink})` }}>
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ backgroundImage: `repeating-linear-gradient(135deg, ${C.textBone} 0px, ${C.textBone} 1px, transparent 1px, transparent 42px)` }} />
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28 relative">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 mb-6" style={{ background: `${C.ember}1A`, border: `1px solid ${C.ember}55` }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: C.ember }} />
            <span className="text-xs font-semibold" style={{ color: C.emberLight }}>AI-powered lead capture, live on this page</span>
          </div>
          <h1 className="font-bold uppercase leading-[0.95] text-5xl sm:text-6xl lg:text-7xl mb-6" style={{ fontFamily: F_DISPLAY, color: C.textBone, letterSpacing: -1 }}>
            Turn visitors into
            <br />
            <span style={{ color: C.ember }}>qualified leads</span>
            <br />
            automatically.
          </h1>
          <p className="text-lg mb-9 max-w-xl" style={{ color: C.muted }}>
            PrimeFit Fitness Studio, Meerut — Personal Training, Beginner Programs, and a free
            consultation, guided end-to-end by your 24/7 AI Assistant.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button onClick={onOpenChat} className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 font-semibold transition hover:brightness-110" style={{ background: C.ember, color: "#fff" }}>
              <MessageCircle size={18} /> Chat with AI Assistant
            </button>
            <a href="#pricing" className="inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 font-semibold transition" style={{ background: "transparent", color: C.textBone, border: `1px solid ${C.steelLine}` }}>
              View Pricing <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 sm:gap-8 mt-16 max-w-xl">
          {[["500+", "Members trained"], ["4.9★", "Average rating"], ["24/7", "AI response time"]].map(([v, l]) => (
            <div key={l}>
              <div className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: F_MONO, color: C.textBone }}>{v}</div>
              <div className="text-xs mt-1" style={{ color: C.muted }}>{l}</div>
            </div>
          ))}
        </div>
      </div>
      <LaneDivider height={6} colors={[C.ember, C.emberDark]} />
    </section>
  );
}

function Services({ onOpenChat }) {
  return (
    <section id="services" className="py-20 sm:py-28" style={{ background: C.bone }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <SectionEyebrow>What we offer</SectionEyebrow>
        <h2 className="font-bold uppercase text-3xl sm:text-4xl mb-12 max-w-xl" style={{ fontFamily: F_DISPLAY, color: C.textInk }}>
          Programs built around your goal
        </h2>
        <div className="grid sm:grid-cols-3 gap-6">
          {SERVICES.map((s) => (
            <div key={s.id} className="rounded-2xl p-7 flex flex-col" style={{ background: C.paper, border: `1px solid ${C.bone3}`, boxShadow: "0 1px 3px rgba(20,17,13,0.05)" }}>
              <span className="w-12 h-12 rounded-xl flex items-center justify-center mb-5" style={{ background: `${C.ember}14` }}>
                <s.Icon size={22} style={{ color: C.ember }} />
              </span>
              <h3 className="font-bold text-lg mb-2" style={{ fontFamily: F_DISPLAY, color: C.textInk, letterSpacing: 0.3 }}>{s.name.toUpperCase()}</h3>
              <p className="text-sm mb-6 flex-1" style={{ color: C.mutedInk }}>{s.desc}</p>
              <div className="flex items-center justify-between">
                <span className="font-bold" style={{ fontFamily: F_MONO, color: C.textInk }}>
                  {s.price ? `₹${s.price.toLocaleString("en-IN")}` : "Free"}
                  {s.price ? <span className="text-xs font-normal" style={{ color: C.mutedInk }}>{s.period}</span> : null}
                </span>
                <button onClick={onOpenChat} className="text-sm font-semibold flex items-center gap-1" style={{ color: C.ember }}>
                  Get started <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing({ onOpenChat }) {
  return (
    <section id="pricing" className="py-20 sm:py-28" style={{ background: C.ink }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <SectionEyebrow dark>Simple pricing</SectionEyebrow>
        <h2 className="font-bold uppercase text-3xl sm:text-4xl mb-12 max-w-xl" style={{ fontFamily: F_DISPLAY, color: C.textBone }}>
          No hidden fees, just results
        </h2>
        <div className="grid sm:grid-cols-3 gap-6">
          {SERVICES.map((s) => (
            <div key={s.id} className="rounded-2xl p-7 relative flex flex-col" style={{ background: s.tag === "Most Popular" ? C.ink3 : C.ink2, border: `1px solid ${s.tag === "Most Popular" ? C.ember : C.steelLine}` }}>
              {s.tag && (
                <span className="absolute -top-3 left-7 rounded-full px-3 py-1 text-xs font-bold" style={{ background: s.tag === "Free" ? C.ok : C.ember, color: "#fff" }}>
                  {s.tag}
                </span>
              )}
              <h3 className="font-bold text-base mb-1 mt-2" style={{ fontFamily: F_DISPLAY, color: C.textBone, letterSpacing: 0.3 }}>{s.name.toUpperCase()}</h3>
              <div className="mb-5">
                <span className="text-4xl font-bold" style={{ fontFamily: F_MONO, color: C.textBone }}>{s.price ? `₹${s.price.toLocaleString("en-IN")}` : "₹0"}</span>
                <span className="text-sm ml-1" style={{ color: C.muted }}>{s.price ? s.period : "no cost"}</span>
              </div>
              <ul className="space-y-2.5 mb-8 flex-1">
                {["Certified coach", "Progress tracking", s.id === "pt" ? "Custom nutrition plan" : s.id === "bp" ? "Small-group sessions" : "Body assessment"].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm" style={{ color: C.muted }}>
                    <CheckCircle2 size={14} style={{ color: C.ember }} /> {f}
                  </li>
                ))}
              </ul>
              <button onClick={onOpenChat} className="w-full rounded-full py-3 font-semibold text-sm transition hover:brightness-110" style={{ background: s.tag === "Most Popular" ? C.ember : "transparent", color: s.tag === "Most Popular" ? "#fff" : C.textBone, border: s.tag === "Most Popular" ? "none" : `1px solid ${C.steelLine}` }}>
                Book via AI Assistant
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const TESTIMONIALS = [
  { name: "Ayesha Khan", role: "Personal Training, 6 months", quote: "Booked my consult through the chat in under two minutes — no phone tag, no waiting.", stars: 5 },
  { name: "Deepak Nair", role: "Beginner Program, 3 months", quote: "First gym I've stuck with. The AI assistant actually understood what I needed before I walked in.", stars: 5 },
  { name: "Pooja Rawat", role: "Personal Training, 1 year", quote: "Coaches are sharp, scheduling is painless. Down 9kg and still going.", stars: 5 },
];

function Testimonials() {
  return (
    <section id="testimonials" className="py-20 sm:py-28" style={{ background: C.bone }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <SectionEyebrow>Member stories</SectionEyebrow>
        <h2 className="font-bold uppercase text-3xl sm:text-4xl mb-12 max-w-xl" style={{ fontFamily: F_DISPLAY, color: C.textInk }}>
          Real people, real progress
        </h2>
        <div className="grid sm:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="rounded-2xl p-7" style={{ background: C.paper, border: `1px solid ${C.bone3}` }}>
              <div className="flex gap-1 mb-4">
                {Array.from({ length: t.stars }).map((_, i) => <Star key={i} size={14} fill={C.amber} color={C.amber} />)}
              </div>
              <p className="text-sm mb-6" style={{ color: C.textInk }}>&ldquo;{t.quote}&rdquo;</p>
              <div className="text-sm font-semibold" style={{ color: C.textInk }}>{t.name}</div>
              <div className="text-xs" style={{ color: C.mutedInk }}>{t.role}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  { q: "How much do the programs cost?", a: "Personal Training is ₹4,999/mo, the Beginner Program is ₹2,999/mo, and your first Fitness Consultation is completely free." },
  { q: "What are your studio hours?", a: "Monday to Saturday, 6 AM – 10 PM. Sundays, 7 AM – 12 PM." },
  { q: "Do I need experience to join?", a: "No — the Beginner Program is built specifically for people starting from zero." },
  { q: "Can I book without calling?", a: "Yes. Use the PrimeFit AI Assistant in the bottom-right corner — it can answer questions and book your consultation directly." },
  { q: "Where is PrimeFit located?", a: "Park Road, Meerut, Uttar Pradesh. Exact directions are shared once your consultation is booked." },
];

function FAQ() {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <section id="faq" className="py-20 sm:py-28" style={{ background: C.paper }}>
      <div className="max-w-3xl mx-auto px-5 sm:px-8">
        <SectionEyebrow>Frequently asked</SectionEyebrow>
        <h2 className="font-bold uppercase text-3xl sm:text-4xl mb-12" style={{ fontFamily: F_DISPLAY, color: C.textInk }}>
          Questions, answered
        </h2>
        <div className="divide-y" style={{ borderColor: C.bone3 }}>
          {FAQS.map((f, i) => (
            <div key={f.q} className="py-5">
              <button className="w-full flex items-center justify-between text-left gap-4" onClick={() => setOpenIdx(openIdx === i ? -1 : i)}>
                <span className="font-semibold text-sm sm:text-base" style={{ color: C.textInk }}>{f.q}</span>
                <ChevronDown size={18} className="transition-transform flex-shrink-0" style={{ color: C.ember, transform: openIdx === i ? "rotate(180deg)" : "none" }} />
              </button>
              {openIdx === i && <p className="text-sm mt-3" style={{ color: C.mutedInk }}>{f.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="py-20 sm:py-28" style={{ background: C.bone }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid sm:grid-cols-3 gap-6">
        {[
          { Icon: MapPin, label: "Studio address", val: "316/336 Park Road, Meerut, UP 250001" },
          { Icon: Phone, label: "Call or WhatsApp", val: "+91 98765 43210" },
          { Icon: Mail, label: "Email", val: "hello@primefit.fit" },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl p-6 flex items-start gap-4" style={{ background: C.paper, border: `1px solid ${C.bone3}` }}>
            <span className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${C.ember}14` }}>
              <c.Icon size={18} style={{ color: C.ember }} />
            </span>
            <div>
              <div className="text-xs uppercase font-semibold tracking-wider mb-1" style={{ color: C.mutedInk }}>{c.label}</div>
              <div className="text-sm font-medium" style={{ color: C.textInk }}>{c.val}</div>
            </div>
          </div>
        ))}
        <div className="sm:col-span-3 rounded-2xl p-6 flex items-start gap-4" style={{ background: C.paper, border: `1px solid ${C.bone3}` }}>
          <span className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${C.ember}14` }}>
            <Clock size={18} style={{ color: C.ember }} />
          </span>
          <div className="flex-1 grid sm:grid-cols-2 gap-2">
            {HOURS.map((h) => (
              <div key={h.d} className="text-sm">
                <span className="font-medium" style={{ color: C.textInk }}>{h.d}: </span>
                <span style={{ color: C.mutedInk }}>{h.h}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CTASection({ onOpenChat }) {
  return (
    <section className="py-20 sm:py-24 relative overflow-hidden" style={{ background: C.ink }}>
      <div className="absolute inset-0 opacity-[0.08] pointer-events-none" style={{ backgroundImage: `repeating-linear-gradient(135deg, ${C.ember} 0px, ${C.ember} 1px, transparent 1px, transparent 34px)` }} />
      <div className="max-w-3xl mx-auto px-5 sm:px-8 text-center relative">
        <h2 className="font-bold uppercase text-3xl sm:text-5xl mb-5 leading-tight" style={{ fontFamily: F_DISPLAY, color: C.textBone }}>
          Ready when you are.
        </h2>
        <p className="text-base mb-8" style={{ color: C.muted }}>Your first consultation is free. The AI Assistant can book it right now.</p>
        <button onClick={onOpenChat} className="inline-flex items-center gap-2 rounded-full px-8 py-4 font-semibold transition hover:brightness-110" style={{ background: C.ember, color: "#fff" }}>
          <MessageCircle size={18} /> Start the conversation
        </button>
      </div>
    </section>
  );
}

function Footer({ onGoDashboard }) {
  return (
    <footer style={{ background: C.ink2, borderTop: `1px solid ${C.steelLine}` }}>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: C.ember }}>
            <Dumbbell size={14} color="#fff" />
          </span>
          <span className="text-sm font-semibold" style={{ fontFamily: F_DISPLAY, color: C.textBone }}>PRIMEFIT AI LEAD SYSTEM</span>
        </div>
        <p className="text-xs" style={{ color: C.muted }}>© 2026 PrimeFit Fitness Studio, Meerut. Demo product — no real bookings are made.</p>
        <button onClick={onGoDashboard} className="text-xs font-semibold flex items-center gap-1.5 rounded-full px-3 py-1.5" style={{ color: C.textBone, border: `1px solid ${C.steelLine}` }}>
          <LayoutDashboard size={13} /> Owner Dashboard
        </button>
      </div>
    </footer>
  );
}

/* ============================================================================
   AI CHAT WIDGET
============================================================================ */
function ChatWidget({ open, setOpen, onCreateLead, onBookAppointment }) {
  const [step, setStep] = useState("greet");
  const [data, setData] = useState({});
  const [messages, setMessages] = useState([
    { sender: "ai", text: "Hi! I'm the PrimeFit AI Assistant 👋 I can answer questions, recommend a program, or book you a free consultation. What are you looking for today?", quick: ["💪 Personal Training", "🏁 Beginner Program", "📋 Free Consultation", "❓ I have a question"] },
  ]);
  const [textInput, setTextInput] = useState("");
  const [createdLead, setCreatedLead] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, open]);

  function push(sender, text, quick) { setMessages((m) => [...m, { sender, text, quick }]); }

  function serviceIdFromLabel(label) {
    if (label.includes("Personal Training")) return "pt";
    if (label.includes("Beginner")) return "bp";
    return "fc";
  }

  function askGoal(serviceId) {
    const s = SERVICES.find((x) => x.id === serviceId);
    push("ai", `Got it — ${s.name} is ${s.price ? `₹${s.price.toLocaleString("en-IN")}${s.period}` : "free"}. ${s.desc} What's your main goal?`, RANDOM_GOALS);
    setStep("goal");
  }

  function askTimeline() {
    push("ai", "When would you like to start?", ["🔥 This week", "Within 2–4 weeks", "Just researching"]);
    setStep("timeline");
  }

  function askName() {
    push("ai", "Great — can I get your name?");
    setStep("name");
  }

  function askPhone(name) {
    push("ai", `Thanks, ${name}! What's the best phone number to reach you on?`);
    setStep("phone");
  }

  function finishLead(name, phone) {
    const lead = leadService.buildLead({ name, phone, serviceId: data.serviceId, goal: data.goal, timeline: data.timelineKey });
    setCreatedLead(lead);
    onCreateLead(lead);
    notificationService.notify({ title: "New Lead Received " + (lead.tier === "hot" ? "🔥" : lead.tier === "warm" ? "🟡" : "🔵"), message: `${lead.name} · ${lead.service} · score ${lead.score}`, emoji: lead.tier === "hot" ? "🔥" : lead.tier === "warm" ? "🟡" : "🔵", color: TIER_META[lead.tier].color });

    if (lead.tier !== "cold") {
      push("ai", `Perfect. Based on what you've shared, I'd recommend locking in a free consultation so a coach can meet you in person. Want me to book a slot?`, ["Yes, book me in", "Not right now"]);
      setStep("offer_consult");
    } else {
      push("ai", `Thanks, ${name}! I've saved your details — a coach will reach out with more info. Feel free to ask me anything else in the meantime.`, ["📋 Book a free consultation", "❓ Ask another question"]);
      setStep("post_cold");
    }
  }

  const SLOTS = [
    { date: "Tomorrow", time: "6:00 PM" },
    { date: "Thu", time: "7:00 AM" },
    { date: "Fri", time: "6:30 PM" },
  ];

  function bookSlot(slot) {
    if (!createdLead) return;
    const dateObj = new Date(2026, 7, 12);
    const apt = appointmentService.buildAppointment({ lead: createdLead, date: dateObj.toISOString().slice(0, 10), time: slot.time, status: "Pending" });
    onBookAppointment(apt, createdLead.id);
    push("ai", `You're booked! ✅\n\n**Confirmation**\nName: ${createdLead.name}\nService: ${createdLead.service}\nSlot: ${slot.date}, ${slot.time}\nStudio: 316/336 Park Road, Meerut\n\nA coach will call ${createdLead.phone} to confirm. See you soon at PrimeFit!`);
    setStep("done");
  }

  function handleQuick(label) {
    push("user", label);

    if (step === "greet") {
      if (label.includes("question")) {
        push("ai", "Sure — what would you like to know?", ["Pricing", "Timings", "Location", "Trainers"]);
        setStep("faq");
        return;
      }
      const sid = serviceIdFromLabel(label);
      setData((d) => ({ ...d, serviceId: sid }));
      askGoal(sid);
      return;
    }

    if (step === "faq") {
      const topic = label.toLowerCase();
      push("ai", aiService.faqAnswer(topic));
      setTimeout(() => push("ai", "Want me to help you pick a program and get you booked in?", ["💪 Personal Training", "🏁 Beginner Program", "📋 Free Consultation", "Not right now"]), 350);
      setStep("greet");
      return;
    }

    if (step === "goal") {
      setData((d) => ({ ...d, goal: label }));
      askTimeline();
      return;
    }

    if (step === "timeline") {
      const key = label.includes("This week") ? "immediate" : label.includes("2–4") ? "soon" : "later";
      setData((d) => ({ ...d, timelineKey: key }));
      askName();
      return;
    }

    if (step === "offer_consult") {
      if (label.startsWith("Yes")) {
        push("ai", "Which slot works best?", SLOTS.map((s) => `${s.date}, ${s.time}`));
        setStep("pick_slot");
      } else {
        push("ai", "No problem — your details are saved and a coach will follow up. Anything else I can help with?", ["❓ Ask another question"]);
        setStep("done");
      }
      return;
    }

    if (step === "pick_slot") {
      const slot = SLOTS.find((s) => `${s.date}, ${s.time}` === label) || SLOTS[0];
      bookSlot(slot);
      return;
    }

    if (step === "post_cold") {
      if (label.includes("Book")) {
        push("ai", "Which slot works best?", SLOTS.map((s) => `${s.date}, ${s.time}`));
        setStep("pick_slot");
      } else {
        push("ai", "Sure — what's your question?", ["Pricing", "Timings", "Location", "Trainers"]);
        setStep("faq");
      }
      return;
    }

    if (step === "done") {
      push("ai", "Sure — what would you like to know?", ["Pricing", "Timings", "Location", "Trainers"]);
      setStep("faq");
    }
  }

  function handleTextSend() {
    const val = textInput.trim();
    if (!val) return;
    setTextInput("");
    push("user", val);

    if (step === "name") {
      setData((d) => ({ ...d, name: val }));
      askPhone(val);
      return;
    }
    if (step === "phone") {
      const name = data.name || "there";
      finishLead(name, val);
      return;
    }
    // free-text fallback anywhere else
    push("ai", "Got it! You can also tap one of the quick options below, or ask about pricing, timings, location, or trainers.", ["Pricing", "Timings", "Location", "Trainers"]);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`fixed bottom-5 right-5 z-50 rounded-full shadow-2xl flex items-center gap-2 px-5 py-4 font-semibold transition hover:brightness-110 ${open ? "hidden" : "flex"}`}
        style={{ background: C.ember, color: "#fff" }}
      >
        <MessageCircle size={20} />
        <span className="hidden sm:inline">PrimeFit AI Assistant</span>
      </button>

      {open && (
        <div className="fixed bottom-0 right-0 sm:bottom-5 sm:right-5 z-50 w-full sm:w-[380px] h-[100dvh] sm:h-[600px] flex flex-col rounded-none sm:rounded-2xl overflow-hidden shadow-2xl" style={{ background: C.paper, border: `1px solid ${C.bone3}` }}>
          <div className="flex items-center justify-between px-4 py-3.5" style={{ background: C.ink }}>
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full flex items-center justify-center relative" style={{ background: C.ember }}>
                <Sparkles size={16} color="#fff" />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2" style={{ background: C.ok, borderColor: C.ink }} />
              </span>
              <div>
                <div className="text-sm font-semibold" style={{ color: C.textBone, fontFamily: F_DISPLAY, letterSpacing: 0.3 }}>PRIMEFIT AI ASSISTANT</div>
                <div className="text-[11px]" style={{ color: C.ok }}>Online now</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{ color: C.muted }}><X size={20} /></button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3" style={{ background: C.bone }}>
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}>
                <div
                  className="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap"
                  style={m.sender === "user" ? { background: C.ember, color: "#fff", borderBottomRightRadius: 4 } : { background: C.paper, color: C.textInk, border: `1px solid ${C.bone3}`, borderBottomLeftRadius: 4 }}
                >
                  {m.text}
                </div>
                {m.quick && i === messages.length - 1 && (
                  <div className="flex flex-wrap gap-2 mt-2 max-w-[95%]">
                    {m.quick.map((q) => (
                      <button key={q} onClick={() => handleQuick(q)} className="text-xs font-medium rounded-full px-3 py-1.5 transition hover:brightness-95" style={{ background: C.paper, border: `1px solid ${C.ember}66`, color: C.emberDark }}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="p-3 flex items-center gap-2" style={{ background: C.paper, borderTop: `1px solid ${C.bone3}` }}>
            <input
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleTextSend()}
              placeholder={step === "name" ? "Type your name…" : step === "phone" ? "Type your phone number…" : "Type a message…"}
              className="flex-1 rounded-full px-4 py-2.5 text-sm outline-none"
              style={{ background: C.bone, border: `1px solid ${C.bone3}`, color: C.textInk }}
            />
            <button onClick={handleTextSend} className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: C.ember }}>
              <Send size={16} color="#fff" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function CustomerSite({ chatOpen, setChatOpen, onCreateLead, onBookAppointment, onGoDashboard }) {
  return (
    <div style={{ fontFamily: F_BODY }}>
      <NavBar onOpenChat={() => setChatOpen(true)} />
      <Hero onOpenChat={() => setChatOpen(true)} />
      <Services onOpenChat={() => setChatOpen(true)} />
      <Pricing onOpenChat={() => setChatOpen(true)} />
      <Testimonials />
      <FAQ />
      <Contact />
      <CTASection onOpenChat={() => setChatOpen(true)} />
      <Footer onGoDashboard={onGoDashboard} />
      <ChatWidget open={chatOpen} setOpen={setChatOpen} onCreateLead={onCreateLead} onBookAppointment={onBookAppointment} />
    </div>
  );
}

/* ============================================================================
   DASHBOARD
============================================================================ */
function DashSidebar({ tab, setTab, onGoSite }) {
  const items = [
    { id: "overview", label: "Overview", Icon: LayoutDashboard },
    { id: "leads", label: "Leads (CRM)", Icon: Users },
    { id: "appointments", label: "Appointments", Icon: CalendarCheck },
  ];
  return (
    <aside className="hidden lg:flex flex-col w-60 flex-shrink-0 h-screen sticky top-0 px-4 py-6" style={{ background: C.ink, borderRight: `1px solid ${C.steelLine}` }}>
      <div className="flex items-center gap-2 px-2 mb-8">
        <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: C.ember }}>
          <Dumbbell size={16} color="#fff" />
        </span>
        <span className="font-bold text-sm" style={{ fontFamily: F_DISPLAY, color: C.textBone, letterSpacing: 0.3 }}>PRIMEFIT</span>
      </div>
      <nav className="flex flex-col gap-1">
        {items.map((it) => (
          <button
            key={it.id}
            onClick={() => setTab(it.id)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition"
            style={tab === it.id ? { background: `${C.ember}22`, color: C.emberLight } : { color: C.muted }}
          >
            <it.Icon size={17} /> {it.label}
          </button>
        ))}
      </nav>
      <div className="mt-auto">
        <button onClick={onGoSite} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium" style={{ color: C.muted, border: `1px solid ${C.steelLine}` }}>
          <ArrowLeft size={15} /> Customer site
        </button>
      </div>
    </aside>
  );
}

function DashTopBar({ title, sub, onLoadDemo, onReset, onSimulate, onDemoGuide }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="font-bold text-2xl sm:text-3xl" style={{ fontFamily: F_DISPLAY, color: C.textInk, letterSpacing: 0.3 }}>{title}</h1>
        {sub && <p className="text-sm mt-1" style={{ color: C.mutedInk }}>{sub}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={onDemoGuide} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold" style={{ background: C.paper, border: `1px solid ${C.bone3}`, color: C.textInk }}>
          <BookOpen size={13} /> Demo Guide
        </button>
        <button onClick={onLoadDemo} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold" style={{ background: C.paper, border: `1px solid ${C.bone3}`, color: C.textInk }}>
          <PlusCircle size={13} /> Load Demo Leads
        </button>
        <button onClick={onReset} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold" style={{ background: C.paper, border: `1px solid ${C.bone3}`, color: C.textInk }}>
          <RefreshCw size={13} /> Reset Demo Data
        </button>
        <button onClick={onSimulate} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold" style={{ background: C.ember, color: "#fff" }}>
          <Zap size={13} /> Simulate New Lead
        </button>
      </div>
    </div>
  );
}

function StatsGrid({ leads, appointments }) {
  const hot = leads.filter((l) => l.tier === "hot").length;
  const warm = leads.filter((l) => l.tier === "warm").length;
  const cold = leads.filter((l) => l.tier === "cold").length;
  const converted = leads.filter((l) => l.status === "CONVERTED").length;
  const conv = leads.length ? Math.round((converted / leads.length) * 100) : 0;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-8">
      <StatCard label="Total Leads" value={leads.length} Icon={Users} color={C.steelBlue} />
      <StatCard label="Hot" value={hot} Icon={Flame} color={C.ember} />
      <StatCard label="Warm" value={warm} Icon={Sun} color={C.amber} />
      <StatCard label="Cold" value={cold} Icon={Snowflake} color={C.steelBlue} />
      <StatCard label="Appointments" value={appointments.length} Icon={CalendarCheck} color="#0EA5A5" />
      <StatCard label="Conversion" value={`${conv}%`} Icon={TrendingUp} color={C.ok} sub={`${converted} converted`} />
    </div>
  );
}

function FunnelStrip({ leads, filterStatus, setFilterStatus }) {
  return (
    <div className="rounded-2xl p-5 mb-6" style={{ background: C.paper, border: `1px solid ${C.bone3}` }}>
      <div className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: C.mutedInk }}>Pipeline</div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setFilterStatus("ALL")} className="rounded-full px-4 py-2 text-xs font-semibold transition" style={filterStatus === "ALL" ? { background: C.ink, color: C.textBone } : { background: C.bone, color: C.mutedInk }}>
          All ({leads.length})
        </button>
        {STATUS_FLOW.map((s, i) => {
          const count = leads.filter((l) => l.status === s).length;
          return (
            <React.Fragment key={s}>
              <button onClick={() => setFilterStatus(s)} className="rounded-full px-4 py-2 text-xs font-semibold transition" style={filterStatus === s ? { background: STATUS_META[s].color, color: "#fff" } : { background: `${STATUS_META[s].color}15`, color: STATUS_META[s].color }}>
                {STATUS_META[s].label} ({count})
              </button>
              {i < STATUS_FLOW.length - 1 && <ChevronRight size={14} className="self-center flex-shrink-0" style={{ color: C.bone3 }} />}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

function LeadsTable({ leads, onSelect, onQuickStatus }) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.paper, border: `1px solid ${C.bone3}` }}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <thead>
            <tr style={{ background: C.bone, color: C.mutedInk }}>
              {["Name", "Phone", "Service", "Timeline", "Score", "Status", "Date", "Actions"].map((h) => (
                <th key={h} className="text-left font-semibold text-xs uppercase tracking-wider px-4 py-3 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id} className="cursor-pointer transition hover:brightness-[0.98]" style={{ borderTop: `1px solid ${C.bone2}` }} onClick={() => onSelect(l)}>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <TierBadge tier={l.tier} />
                    <span className="font-semibold" style={{ color: C.textInk }}>{l.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap" style={{ fontFamily: F_MONO, color: C.mutedInk }}>{l.phone}</td>
                <td className="px-4 py-3.5 whitespace-nowrap" style={{ color: C.mutedInk }}>{l.service}</td>
                <td className="px-4 py-3.5 whitespace-nowrap" style={{ color: C.mutedInk }}>{l.timeline}</td>
                <td className="px-4 py-3.5 w-32"><ScoreLane score={l.score} tier={l.tier} /></td>
                <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                  <select value={l.status} onChange={(e) => onQuickStatus(l.id, e.target.value)} className="text-xs font-semibold rounded-full px-2.5 py-1.5 outline-none" style={{ background: `${STATUS_META[l.status].color}15`, color: STATUS_META[l.status].color, border: `1px solid ${STATUS_META[l.status].color}44` }}>
                    {STATUS_FLOW.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap text-xs" style={{ color: C.mutedInk }}>{fmtDate(l.date)}</td>
                <td className="px-4 py-3.5">
                  <button onClick={(e) => { e.stopPropagation(); onSelect(l); }} className="text-xs font-semibold flex items-center gap-1" style={{ color: C.steelBlue }}>
                    View <ChevronRight size={12} />
                  </button>
                </td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-sm" style={{ color: C.mutedInk }}>No leads match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LeadDetail({ lead, onClose, onStatusChange, appointments }) {
  if (!lead) return null;
  const meta = TIER_META[lead.tier];
  const apt = appointments.find((a) => a.leadId === lead.id);
  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div className="absolute inset-0" style={{ background: "rgba(18,16,13,0.5)" }} onClick={onClose} />
      <div className="relative w-full sm:w-[440px] h-full overflow-y-auto" style={{ background: C.paper }}>
        <div className="px-6 py-5 flex items-center justify-between" style={{ background: C.ink }}>
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full flex items-center justify-center font-bold" style={{ background: `${meta.color}33`, color: meta.light }}>{lead.name.split(" ").map((n) => n[0]).join("")}</span>
            <div>
              <div className="font-semibold" style={{ color: C.textBone, fontFamily: F_DISPLAY, letterSpacing: 0.3 }}>{lead.name.toUpperCase()}</div>
              <div className="text-xs" style={{ color: C.muted }}>{lead.id} · {lead.source}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ color: C.muted }}><X size={20} /></button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex items-center gap-3">
            <TierBadge tier={lead.tier} size="lg" />
            <StatusPill status={lead.status} />
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: C.mutedInk }}>Lead score</div>
            <ScoreLane score={lead.score} tier={lead.tier} />
            <p className="text-sm mt-3 rounded-xl p-3" style={{ background: `${meta.color}0D`, color: C.textInk, border: `1px solid ${meta.color}33` }}>{lead.reason}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl p-3" style={{ background: C.bone }}>
              <div className="text-xs uppercase tracking-wider mb-1" style={{ color: C.mutedInk }}>Phone</div>
              <div className="text-sm font-medium flex items-center gap-1.5" style={{ color: C.textInk, fontFamily: F_MONO }}><Phone size={13} />{lead.phone}</div>
            </div>
            <div className="rounded-xl p-3" style={{ background: C.bone }}>
              <div className="text-xs uppercase tracking-wider mb-1" style={{ color: C.mutedInk }}>Service</div>
              <div className="text-sm font-medium" style={{ color: C.textInk }}>{lead.service}</div>
            </div>
            <div className="rounded-xl p-3" style={{ background: C.bone }}>
              <div className="text-xs uppercase tracking-wider mb-1" style={{ color: C.mutedInk }}>Goal</div>
              <div className="text-sm font-medium" style={{ color: C.textInk }}>{lead.goal}</div>
            </div>
            <div className="rounded-xl p-3" style={{ background: C.bone }}>
              <div className="text-xs uppercase tracking-wider mb-1" style={{ color: C.mutedInk }}>Timeline</div>
              <div className="text-sm font-medium" style={{ color: C.textInk }}>{lead.timeline}</div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: C.mutedInk }}>AI summary</div>
            <p className="text-sm rounded-xl p-3" style={{ background: C.bone, color: C.textInk }}>{lead.summary}</p>
          </div>

          {apt && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: C.mutedInk }}>Appointment</div>
              <div className="rounded-xl p-3 flex items-center justify-between" style={{ background: C.bone }}>
                <div className="text-sm" style={{ color: C.textInk }}>{fmtDate(apt.date)} · {apt.time}</div>
                <StatusPill status={apt.status === "Confirmed" ? "APPOINTMENT" : apt.status === "Completed" ? "CONVERTED" : "NEW"} />
              </div>
            </div>
          )}

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: C.mutedInk }}>Conversation</div>
            <div className="space-y-2 rounded-xl p-3 max-h-56 overflow-y-auto" style={{ background: C.bone }}>
              {lead.conversation.map((c, i) => (
                <div key={i} className={`flex ${c.sender === "user" ? "justify-end" : "justify-start"}`}>
                  <span className="max-w-[80%] text-xs rounded-lg px-2.5 py-1.5" style={c.sender === "user" ? { background: C.ember, color: "#fff" } : { background: C.paper, color: C.textInk, border: `1px solid ${C.bone3}` }}>{c.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: C.mutedInk }}>Move stage</div>
            <div className="flex flex-wrap gap-2">
              {STATUS_FLOW.map((s) => (
                <button key={s} onClick={() => onStatusChange(lead.id, s)} className="rounded-full px-3 py-1.5 text-xs font-semibold transition" style={lead.status === s ? { background: STATUS_META[s].color, color: "#fff" } : { background: `${STATUS_META[s].color}15`, color: STATUS_META[s].color }}>
                  {STATUS_META[s].label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppointmentsPanel({ appointments, onUpdateStatus }) {
  const todayStr = "2026-08-11";
  const sorted = [...appointments].sort((a, b) => (a.date < b.date ? 1 : -1));
  const APT_COLOR = { Confirmed: C.ok, Pending: C.amber, Completed: C.steelBlue, Cancelled: "#B4463A" };
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.paper, border: `1px solid ${C.bone3}` }}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr style={{ background: C.bone, color: C.mutedInk }}>
              {["Customer", "Service", "Date", "Time", "Status", "Actions"].map((h) => (
                <th key={h} className="text-left font-semibold text-xs uppercase tracking-wider px-4 py-3 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((a) => (
              <tr key={a.id} style={{ borderTop: `1px solid ${C.bone2}` }}>
                <td className="px-4 py-3.5">
                  <div className="font-semibold" style={{ color: C.textInk }}>{a.name}</div>
                  <div className="text-xs" style={{ color: C.mutedInk, fontFamily: F_MONO }}>{a.phone}</div>
                </td>
                <td className="px-4 py-3.5" style={{ color: C.mutedInk }}>{a.service}</td>
                <td className="px-4 py-3.5 whitespace-nowrap" style={{ color: C.textInk }}>
                  {fmtDate(a.date)} {a.date === todayStr && <span className="ml-1 text-xs font-semibold" style={{ color: C.ember }}>Today</span>}
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap" style={{ color: C.textInk, fontFamily: F_MONO }}>{a.time}</td>
                <td className="px-4 py-3.5">
                  <span className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: `${APT_COLOR[a.status]}15`, color: APT_COLOR[a.status] }}>{a.status}</span>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex gap-1.5 flex-wrap">
                    <button onClick={() => onUpdateStatus(a.id, "Confirmed")} className="text-xs font-semibold rounded-full px-2.5 py-1" style={{ background: `${C.ok}15`, color: C.ok }}>Confirm</button>
                    <button onClick={() => onUpdateStatus(a.id, "Pending")} className="text-xs font-semibold rounded-full px-2.5 py-1" style={{ background: `${C.amber}15`, color: "#B27600" }}>Reschedule</button>
                    <button onClick={() => onUpdateStatus(a.id, "Cancelled")} className="text-xs font-semibold rounded-full px-2.5 py-1" style={{ background: "#B4463A15", color: "#B4463A" }}>Cancel</button>
                  </div>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-sm" style={{ color: C.mutedInk }}>No appointments yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DemoGuideModal({ onClose }) {
  const steps = [
    { t: "1. Open the customer site", d: "Start on the PrimeFit website — this is what a real visitor sees." },
    { t: "2. Click \"Chat with AI Assistant\"", d: "The floating chat opens bottom-right. It's live on every page." },
    { t: "3. Walk through the flow", d: "Pick a service → share your goal → pick a timeline → give name & phone." },
    { t: "4. Let it book you in", d: "For warm/hot intent, the assistant offers a free consultation slot." },
    { t: "5. Jump to the Owner Dashboard", d: "Use the button in the footer, or the toggle top-right, any time." },
    { t: "6. Find your lead", d: "It appears instantly with a HOT/WARM/COLD score, an AI summary, and the reason behind the score." },
    { t: "7. Move it through the pipeline", d: "Use the status dropdown or the detail panel: New → Contacted → Qualified → Appointment → Converted." },
    { t: "8. Check Appointments", d: "Confirm, reschedule, or cancel — each action fires a demo notification." },
  ];
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0" style={{ background: "rgba(18,16,13,0.55)" }} onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl" style={{ background: C.paper }}>
        <div className="px-6 py-5 flex items-center justify-between" style={{ background: C.ink }}>
          <div className="flex items-center gap-2">
            <BookOpen size={18} style={{ color: C.emberLight }} />
            <span className="font-semibold" style={{ color: C.textBone, fontFamily: F_DISPLAY, letterSpacing: 0.3 }}>DEMO GUIDE</span>
          </div>
          <button onClick={onClose} style={{ color: C.muted }}><X size={20} /></button>
        </div>
        <div className="p-6 space-y-4">
          {steps.map((s) => (
            <div key={s.t} className="flex gap-3">
              <span className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0" style={{ background: C.ember }} />
              <div>
                <div className="text-sm font-semibold" style={{ color: C.textInk }}>{s.t}</div>
                <div className="text-xs mt-0.5" style={{ color: C.mutedInk }}>{s.d}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Dashboard({ leads, appointments, onSelectLead, selectedLead, onCloseLead, onStatusChange, onUpdateAppointment, onLoadDemo, onReset, onSimulate, onGoSite }) {
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterTier, setFilterTier] = useState("ALL");
  const [guideOpen, setGuideOpen] = useState(false);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (filterStatus !== "ALL" && l.status !== filterStatus) return false;
      if (filterTier !== "ALL" && l.tier !== filterTier) return false;
      if (search && !(`${l.name} ${l.phone}`.toLowerCase().includes(search.toLowerCase()))) return false;
      return true;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [leads, filterStatus, filterTier, search]);

  return (
    <div className="flex" style={{ fontFamily: F_BODY, background: C.bone, minHeight: "100vh" }}>
      <DashSidebar tab={tab} setTab={setTab} onGoSite={onGoSite} />
      <div className="flex-1 min-w-0 px-5 sm:px-8 py-6 sm:py-8">
        <div className="lg:hidden flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: C.ember }}><Dumbbell size={16} color="#fff" /></span>
            <span className="font-bold text-sm" style={{ fontFamily: F_DISPLAY, color: C.textInk }}>PRIMEFIT</span>
          </div>
          <button onClick={onGoSite} className="text-xs font-semibold flex items-center gap-1 rounded-full px-3 py-1.5" style={{ border: `1px solid ${C.bone3}`, color: C.textInk }}><ArrowLeft size={13} /> Site</button>
        </div>
        <div className="flex lg:hidden gap-1 mb-6 rounded-full p-1" style={{ background: C.bone2 }}>
          {[["overview", "Overview"], ["leads", "Leads"], ["appointments", "Appointments"]].map(([id, l]) => (
            <button key={id} onClick={() => setTab(id)} className="flex-1 rounded-full py-2 text-xs font-semibold transition" style={tab === id ? { background: C.paper, color: C.textInk } : { color: C.mutedInk }}>{l}</button>
          ))}
        </div>

        <DashTopBar
          title="PrimeFit Lead Command Center"
          sub="Live view of every AI-qualified lead, scored and ready to work."
          onLoadDemo={onLoadDemo}
          onReset={onReset}
          onSimulate={onSimulate}
          onDemoGuide={() => setGuideOpen(true)}
        />

        <StatsGrid leads={leads} appointments={appointments} />

        {(tab === "overview" || tab === "leads") && (
          <>
            <FunnelStrip leads={leads} filterStatus={filterStatus} setFilterStatus={setFilterStatus} />
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: C.mutedInk }} />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or phone…" className="w-full rounded-full pl-10 pr-4 py-2.5 text-sm outline-none" style={{ background: C.paper, border: `1px solid ${C.bone3}`, color: C.textInk }} />
              </div>
              <div className="flex gap-2">
                {["ALL", "hot", "warm", "cold"].map((t) => (
                  <button key={t} onClick={() => setFilterTier(t)} className="rounded-full px-3.5 py-2.5 text-xs font-semibold capitalize flex items-center gap-1.5" style={filterTier === t ? { background: C.ink, color: "#fff" } : { background: C.paper, border: `1px solid ${C.bone3}`, color: C.mutedInk }}>
                    {t !== "ALL" && React.createElement(TIER_META[t].Icon, { size: 12 })} {t === "ALL" ? "All tiers" : t}
                  </button>
                ))}
              </div>
            </div>
            <LeadsTable leads={filtered} onSelect={onSelectLead} onQuickStatus={onStatusChange} />
          </>
        )}

        {tab === "appointments" && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: C.mutedInk }}>Today & upcoming</div>
            <AppointmentsPanel appointments={appointments} onUpdateStatus={onUpdateAppointment} />
          </div>
        )}
      </div>

      {selectedLead && <LeadDetail lead={selectedLead} onClose={onCloseLead} onStatusChange={onStatusChange} appointments={appointments} />}
      {guideOpen && <DemoGuideModal onClose={() => setGuideOpen(false)} />}
    </div>
  );
}

/* ============================================================================
   APP ROOT
============================================================================ */
export default function App() {
  const [view, setView] = useState("site");
  const [leads, setLeads] = useState(SEED_LEADS);
  const [appointments, setAppointments] = useState(SEED_APPOINTMENTS);
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((payload) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, ...payload }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  useEffect(() => notificationService.subscribe(addToast), [addToast]);

  const handleCreateLead = useCallback((lead) => {
    setLeads((prev) => [lead, ...prev]);
  }, []);

  const handleBookAppointment = useCallback((apt, leadId) => {
    setAppointments((prev) => [apt, ...prev]);
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: "APPOINTMENT" } : l)));
  }, []);

  const handleStatusChange = useCallback((id, status) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    setSelectedLead((sl) => (sl && sl.id === id ? { ...sl, status } : sl));
  }, []);

  const handleUpdateAppointment = useCallback((id, status) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    const label = status === "Confirmed" ? "Appointment confirmed ✅" : status === "Cancelled" ? "Appointment cancelled" : "Reschedule requested";
    notificationService.notify({ title: label, emoji: status === "Confirmed" ? "✅" : status === "Cancelled" ? "❌" : "🔁", color: status === "Confirmed" ? C.ok : status === "Cancelled" ? "#B4463A" : C.amber });
  }, []);

  const handleLoadDemo = useCallback(() => {
    setLeads(SEED_LEADS);
    setAppointments(SEED_APPOINTMENTS);
    notificationService.notify({ title: "Demo leads loaded 📥", message: `${SEED_LEADS.length} leads ready`, color: C.steelBlue });
  }, []);

  const handleReset = useCallback(() => {
    setLeads(SEED_LEADS);
    setAppointments(SEED_APPOINTMENTS);
    setSelectedLead(null);
    notificationService.notify({ title: "Demo data reset", message: "Back to the original dataset", color: C.mutedInk });
  }, []);

  const handleSimulate = useCallback(() => {
    const name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    const goal = RANDOM_GOALS[Math.floor(Math.random() * RANDOM_GOALS.length)];
    const phone = "+91 9" + Math.floor(1000 + Math.random() * 9000) + " " + Math.floor(10000 + Math.random() * 90000);
    const lead = leadService.buildLead({ name, phone, serviceId: "pt", goal, timeline: "immediate", source: "Website (simulated)" });
    setLeads((prev) => [lead, ...prev]);
    notificationService.notify({ title: "New Lead Received 🔥", message: `${lead.name} · ${lead.service} · score ${lead.score}`, emoji: "🔥", color: C.ember });
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: view === "site" ? C.ink : C.bone }}>
      <style>{`${FONT_IMPORT}
        * { -webkit-tap-highlight-color: transparent; }
        ::selection { background: ${C.ember}55; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        table { font-family: ${F_BODY}; }
      `}</style>

      <ToastStack toasts={toasts} />

      <div className="fixed top-3 right-3 z-[70] flex rounded-full p-1 shadow-lg" style={{ background: C.ink, border: `1px solid ${C.steelLine}` }}>
        <button onClick={() => setView("site")} className="rounded-full px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition" style={view === "site" ? { background: C.ember, color: "#fff" } : { color: C.muted }}>
          <Dumbbell size={12} /> Site
        </button>
        <button onClick={() => setView("dashboard")} className="rounded-full px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition" style={view === "dashboard" ? { background: C.ember, color: "#fff" } : { color: C.muted }}>
          <LayoutDashboard size={12} /> Dashboard
        </button>
      </div>

      {view === "site" ? (
        <CustomerSite
          chatOpen={chatOpen}
          setChatOpen={setChatOpen}
          onCreateLead={handleCreateLead}
          onBookAppointment={handleBookAppointment}
          onGoDashboard={() => setView("dashboard")}
        />
      ) : (
        <Dashboard
          leads={leads}
          appointments={appointments}
          selectedLead={selectedLead}
          onSelectLead={setSelectedLead}
          onCloseLead={() => setSelectedLead(null)}
          onStatusChange={handleStatusChange}
          onUpdateAppointment={handleUpdateAppointment}
          onLoadDemo={handleLoadDemo}
          onReset={handleReset}
          onSimulate={handleSimulate}
          onGoSite={() => setView("site")}
        />
      )}
    </div>
  );
}
