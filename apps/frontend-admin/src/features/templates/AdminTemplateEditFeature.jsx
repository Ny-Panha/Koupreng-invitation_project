import { serializeTemplateConfig } from "./templatePersistence";
import useStudioPanelLayout from './useStudioPanelLayout';
import StudioPanelResize from './components/StudioPanelResize';
import StudioPreviewFrame from './components/StudioPreviewFrame';
import AdminDialog from '../../layouts/components/AdminDialog';
import './TemplateStudio.css';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { usePreviewSyncRetries } from "../../shared/hooks/usePreviewSyncRetries";
import {
  Palette,
  Sparkles,
  Smartphone,
  Tablet,
  Monitor,
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  Heart,
  Calendar,
  MapPin,
  Shirt,
  Layers,
  Crown,
  ExternalLink,
  Music,
  Image as ImageIcon,
  Sliders,
  Eye,
  Upload,
  Download,
  Play,
  Pause,
  VolumeX,
  Type,
  X,
  Check,
  Globe,
  LayoutTemplate,
} from "lucide-react";
import { Toast, DatePicker, TimePicker } from "../../shared/ui";
import { useToast } from "../../shared/hooks";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import { userTemplateUrl } from "../../shared/config/runtime";
import { buildPreviewUrl, createPreviewSession, isTrustedPreviewReply, postIframePreview } from "../../shared/preview/previewMessaging";
import {
  TemplateGallerySection,
  TemplateQrSection,
  TemplateUnifiedSectionsManager,
  buildUnifiedSections,
  parseUnifiedSections,
  validateBlocks,
  DEFAULT_SECTIONS_LIST,
  CMS_BLOCK_TYPES,
} from "./components";

// Template UI Layout Options - Only 100% Unique, Fully-functional Layouts
const TEMPLATE_LAYOUT_OPTIONS = [
  {
    code: "housewarming-golden-residence",
    name: "Golden Residence",
    labelKh: "វិមានមាសឡើងផ្ទះថ្មី 3D",
    desc: "បើកសោមាស និងទ្វារឈើពីរសងខាងបង្ហាញវិមានប្រណិត (Housewarming)",
    descEn: "3D double doors · Golden key housewarming",
    badge: "Housewarming",
    badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    icon: "🏛️",
  },
  {
    code: "khmer-celestial",
    name: "Khmer Celestial",
    labelKh: "ផ្កា & ពន្លឺមាសប្រណិត",
    desc: "រចនាបទផ្កា ស៊ុម Botanical ព័ទ្ធជុំវិញ និងពន្លឺផ្កាយមាស (Flagship)",
    descEn: "Botanical florals with radiant gold star sparkles",
    badge: "Flagship",
    badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    icon: "🌸",
  },
  {
    code: "the-digital-yes-wedding",
    name: "The Digital Yes",
    labelKh: "ស្រោមសំបុត្រ 3D & ផ្កាធ្លាក់",
    desc: "ស្រោមសំបុត្របិទត្រា Wax Seal ចុចរបើកហូតសំបុត្រ + ផ្កាធ្លាក់",
    descEn: "3D envelope · Wax Seal",
    badge: "Interactive",
    badgeColor: "bg-rose-500/20 text-rose-300 border-rose-500/30",
    icon: "💌",
  },
  {
    code: "emerald-canva-luxe-wedding",
    name: "Emerald Luxe",
    labelKh: "កាត 3D Flip & វាំងននកម្ញី",
    desc: "វាំងននកម្ញី Velvet បៃតងត្បូងមរកត + បង្វិលកាត 3D Flip",
    descEn: "Velvet · 3D Flip",
    badge: "Luxury",
    badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    icon: "🌿",
  },
  {
    code: "template-boilerplate",
    name: "Custom Boilerplate",
    labelKh: "គំរូ Starter ថ្មីសម្រាប់ Custom",
    desc: "Layout គំរូស្រាល លឿន សម្រាប់ Developer កែប្រែតាមចិត្ត",
    descEn: "Starter layout for custom templates",
    badge: "Starter",
    badgeColor: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
    icon: "🚀",
  },
];

// Preset Theme Styles
const THEME_PRESETS = [
  {
    id: "GOLDEN_RESIDENCE",
    name: "វិមានមាសឡើងផ្ទះថ្មី / Golden Residence",
    nameEn: "Golden Residence",
    primary: "#D4AF37",
    secondary: "#F7F1E3",
    bg: "#12382C",
    badge: "Golden Residence",
    amp: "✦",
    fontKhmer: "Moul",
    fontLatin: "Cormorant Garamond",
    dressColors: [
      { hex: "#12382C", name: "បៃតងមរកត" },
      { hex: "#D4AF37", name: "មាស" },
      { hex: "#F7F1E3", name: "ភ្លុក" },
      { hex: "#52331F", name: "ឈើត្នោត" },
    ],
    backgroundImage: "/templates/golden-residence/background.webp",
  },
  { id: 'KHMER_FLORAL_GOLD', name: 'សិរីមង្គលផ្កាមាស / Khmer Floral Gold', nameEn: 'Khmer Floral Gold', primary: '#876326', secondary: '#d5b77a', bg: '#fffdf8', badge: 'Khmer Floral Gold', amp: '&', fontKhmer: 'Moul', fontLatin: 'Cormorant Garamond', dressColors: [], backgroundImage: '' },
  {
    id: "SILK_HERITAGE",
    name: "សូត្រមង្គល / Silk Heritage",
    nameEn: "Silk Heritage",
    primary: "#672C39",
    secondary: "#B39460",
    bg: "#F6F0E5",
    badge: "Silk Heritage",
    amp: "&",
    fontKhmer: "Moul",
    fontLatin: "Cormorant Garamond",
    dressColors: [
      { hex: "#672C39", name: "ក្រហមទុំ" },
      { hex: "#283F39", name: "បៃតងចាស់" },
      { hex: "#F6F0E5", name: "ភ្លុក" },
    ],
    backgroundImage: "",
  },
  {
    id: "GOLD_LUXURY",
    name: "Gold Luxury (មាសប្រណិត)",
    nameEn: "Gold Luxury",
    primary: "#D4AF37",
    secondary: "#F3E5AB",
    bg: "#FFFDF7",
    badge: "Gold Luxury",
    amp: "✦",
    fontKhmer: "Moul",
    fontLatin: "Playfair Display",
    dressColors: [
      { hex: "#D4AF37", name: "មាស" },
      { hex: "#F3E5AB", name: "សាំប៉ាញ" },
      { hex: "#FFFDF7", name: "ស" },
      { hex: "#1A1A1A", name: "ខ្មៅ" },
    ],
  },
  {
    id: "EMERALD_GREEN",
    name: "Emerald Green (ត្បូងមរកត)",
    nameEn: "Emerald Green",
    primary: "#0F4C3A",
    secondary: "#2D8A6E",
    bg: "#F7FAF8",
    badge: "Emerald Luxe",
    amp: "❖",
    fontKhmer: "Moul",
    fontLatin: "Playfair Display",
    dressColors: [
      { hex: "#0F4C3A", name: "បៃតងចាស់" },
      { hex: "#2D8A6E", name: "បៃតងមរកត" },
      { hex: "#D4AF37", name: "មាស" },
      { hex: "#FFFDF7", name: "ស" },
    ],
  },
  {
    id: "RUBY_RED",
    name: "Ruby Red (ក្រហមទុំមាស)",
    nameEn: "Ruby Red",
    primary: "#8B1E2D",
    secondary: "#D4AF37",
    bg: "#FFFDF7",
    badge: "Royal Ruby",
    amp: "❖",
    fontKhmer: "Moul",
    fontLatin: "Cinzel",
    dressColors: [
      { hex: "#8B1E2D", name: "ក្រហមទុំ" },
      { hex: "#D4AF37", name: "មាស" },
      { hex: "#FFFDF7", name: "ស" },
      { hex: "#4A151C", name: "ក្រហមចាស់" },
    ],
  },
  {
    id: "CHAMPAGNE",
    name: "Champagne (សាំប៉ាញប្រណិត)",
    nameEn: "Champagne",
    primary: "#C5A880",
    secondary: "#E8D8C8",
    bg: "#FAF8F5",
    badge: "Champagne Elegance",
    amp: "❀",
    fontKhmer: "Moul",
    fontLatin: "Playfair Display",
    dressColors: [
      { hex: "#C5A880", name: "សាំប៉ាញ" },
      { hex: "#E8D8C8", name: "ភ្លុក" },
      { hex: "#D4AF37", name: "មាស" },
      { hex: "#FFFDF7", name: "ស" },
    ],
  },
  {
    id: "ROYAL_KHMER",
    name: "Royal Khmer (រាជវាំងខ្មែរ)",
    nameEn: "Royal Khmer",
    primary: "#8B1E2D",
    secondary: "#D4AF37",
    bg: "#FFFDF7",
    badge: "Royal Khmer",
    amp: "❖",
    fontKhmer: "Moul",
    fontLatin: "Cinzel",
    dressColors: [
      { hex: "#8B1E2D", name: "ក្រហមទុំ" },
      { hex: "#D4AF37", name: "មាស" },
      { hex: "#FFFDF7", name: "ស" },
      { hex: "#4A151C", name: "ក្រហមចាស់" },
    ],
  },
  {
    id: "KHMER_CELESTIAL",
    name: "Khmer Celestial (ខ្មែរចន្ទតារា)",
    nameEn: "Khmer Celestial",
    primary: "#541722",
    secondary: "#B88A3A",
    bg: "#F7F0E4",
    badge: "Khmer Celestial",
    amp: "◆",
    fontKhmer: "Moul",
    fontLatin: "Cormorant Garamond",
    dressColors: [
      { hex: "#541722", name: "ក្រហមទុំ" },
      { hex: "#B88A3A", name: "មាស" },
      { hex: "#EAD39E", name: "សាំប៉ាញ" },
      { hex: "#FFFAF2", name: "ភ្លុក" },
    ],
    backgroundImage: "/invitations/khmer-celestial/botanical-frame.jpg",
  },
  {
    id: "MODERN_MINIMAL",
    name: "Modern Minimal (សម័យសាមញ្ញ)",
    nameEn: "Modern Minimal",
    primary: "#0F172A",
    secondary: "#64748B",
    bg: "#FFFFFF",
    badge: "Modern Luxury",
    amp: "&",
    fontKhmer: "Kantumruy Pro",
    fontLatin: "Inter",
    dressColors: [
      { hex: "#0F172A", name: "ខ្មៅប្រណិត" },
      { hex: "#94A3B8", name: "ប្រផេះ" },
      { hex: "#FFFFFF", name: "ស" },
      { hex: "#F59E0B", name: "មាសខ្ចី" },
    ],
  },
];

// Curated Decorative Top Arch Frames
const DECORATIVE_FRAMES = [
  {
    id: "none",
    name: "គ្មានក្បាច់",
    nameEn: "None",
    desc: "មិនប្រើស៊ុមលើ",
    descEn: "No top arch frame",
    icon: "⭕",
    previewUrl: "",
  },
  {
    id: "lotus-gold",
    name: "ក្បាច់ផ្កាឈូកមាស",
    nameEn: "Lotus Gold Arch",
    desc: "ក្បាច់រាជឈូកខ្មែរពណ៌មាសឆ្អិនឆ្អៅ",
    descEn: "Traditional Khmer lotus arch in radiant gold",
    icon: "🪷",
    previewUrl: "/templates/cover-khmer-golden-wedding/cover-preview.svg",
  },
  {
    id: "celestial-arch",
    name: "ស៊ុមទេវតាផ្កាយមាស",
    nameEn: "Celestial Arch",
    desc: "ស៊ុមផ្កា & ពន្លឺផ្កាយមាសប្រណិត",
    descEn: "Botanical florals with radiant gold star sparkles",
    icon: "🌸",
    previewUrl: "/templates/silk-heritage/woven-ornament.svg",
  },
  {
    id: "royal-palace",
    name: "ក្បាច់ក្បាលរាជរដ្ឋ",
    nameEn: "Royal Palace Crown",
    desc: "ក្បាច់ឆ្លាក់បុរាណបែបព្រះបរមរាជវាំង",
    descEn: "Ancient palace crown arch carving",
    icon: "👑",
    previewUrl: "/templates/cover-khmer-golden-wedding/cover-bg.svg",
  },
];

// Curated Background Textures
const BACKGROUND_TEXTURES = [
  {
    id: "none",
    name: "ពណ៌ធម្មតា",
    nameEn: "Solid Color",
    desc: "ប្រើពណ៌ Background ធម្មតាគ្មាន Texture",
    descEn: "Standard background color without texture",
    icon: "⬜",
    bgPattern: "",
    bgSize: "",
  },
  {
    id: "ivory-paper",
    name: "ក្រដាសភ្លុកបុរាណ",
    nameEn: "Ivory Paper",
    desc: "អារម្មណ៍ក្រដាសសំបុត្រអញ្ជើញបុរាណបែបធម្មជាតិ",
    descEn: "Natural vintage invitation paper texture",
    icon: "📜",
    bgPattern: "radial-gradient(#d4af37 0.75px, transparent 0.75px)",
    bgSize: "16px 16px",
  },
  {
    id: "silk-texture",
    name: "សូត្រមង្គលភ្លុក",
    nameEn: "Silk Heritage",
    desc: "ក្បាច់ត្បាញសរសៃសូត្រខ្មែរប្រណិត",
    descEn: "Exquisite woven Khmer silk pattern",
    icon: "🧵",
    bgPattern: "linear-gradient(45deg, rgba(212,175,55,0.06) 25%, transparent 25%), linear-gradient(-45deg, rgba(212,175,55,0.06) 25%, transparent 25%)",
    bgSize: "20px 20px",
  },
  {
    id: "gold-foil-dust",
    name: "ធូលីមាសចាំង",
    nameEn: "Gold Dust Sparkle",
    desc: "ពន្លឺធូលីមាសរាយប៉ាយលើផ្ទៃខាងក្រោយ",
    descEn: "Subtle gold foil dust dispersed across background",
    icon: "✨",
    bgPattern: "radial-gradient(circle at 50% 50%, rgba(212,175,55,0.12) 0%, transparent 60%)",
    bgSize: "100% 100%",
  },
  {
    id: "velvet-royal",
    name: "កម្ញីក្រហមរាជវាំង",
    nameEn: "Royal Velvet",
    desc: "ផ្ទៃស្រាលបែបក្រណាត់កម្ញីទន់រលោង",
    descEn: "Rich royal velvet fabric texture",
    icon: "🍷",
    bgPattern: "radial-gradient(ellipse at top, rgba(139,30,45,0.18), transparent 70%)",
    bgSize: "100% 100%",
  },
];

const DEFAULT_SCHEDULE = [
  { id: "1", time: "07:00 ព្រឹក", title: "ពិធីសូត្រមន្តចម្រើនព្រះបរិត្ត", desc: "នៅគេហដ្ឋានខាងស្រី" },
  { id: "2", time: "08:30 ព្រឹក", title: "ពិធីហែកំណត់ និងកាត់សក់បង្កក់សិរី", desc: "ជួបជុំញាតិមិត្តទាំងសងខាង" },
  { id: "3", time: "10:00 ព្រឹក", title: "ពិធីសំពះផ្ទឹម និងចងដៃសិរីសួស្តី", desc: "ជូនពរជ័យដល់គូស្វាមីភរិយាថ្មី" },
  { id: "4", time: "05:00 ល្ងាច", title: "ពិធីពិសាភោជនាហារ និងរាំកម្សាន្ត", desc: "សូមអញ្ជើញចូលរួមពិធីលៀងសាយភោជនាហារ" },
];

const ensureGoogleFontLoaded = (fontFamily) => {
  if (!fontFamily || typeof document === "undefined") return;
  const cleanName = fontFamily.trim().replace(/^['"]|['"]$/g, "");
  const fontId = `gfont-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
  if (document.getElementById(fontId)) return;
  const link = document.createElement("link");
  link.id = fontId;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(cleanName)}&display=swap`;
  document.head.appendChild(link);
};

const ensureCustomFontFace = (fontFamily, fontUrl) => {
  if (!fontFamily || !fontUrl || typeof document === "undefined" || typeof FontFace === "undefined") return;
  const cleanName = fontFamily.trim().replace(/^['"]|['"]$/g, "");
  try {
    const font = new FontFace(cleanName, `url("${fontUrl}")`);
    font.load().then((loaded) => {
      document.fonts.add(loaded);
    }).catch(() => {
      // Font loading is best-effort; the browser falls back to the configured stack.
    });
  } catch {
    // Invalid or unsupported font sources fall back to the configured stack.
  }
};

const KHMER_FONTS = [
  // 👑 Royal & Traditional Khmer Wedding Fonts
  { value: "Moul", label: "Moul (អក្សរមូលឆ្លាក់បុរាណ)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Bayon", label: "Bayon (អក្សរបាយ័ន បុរាណរាជវាំង)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Koulen", label: "Koulen (អក្សរគូលែន ដិតស្រួចអំណាច)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Preahvihear", label: "Preahvihear (អក្សរព្រះវិហារ ថ្លៃថ្នូរ)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Angkor", label: "Angkor (អក្សរអង្គរ បុរាណវិចិត្រ)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Dangrek", label: "Dangrek (អក្សរដងរែក សង្ហាស្វាហាប់)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Bokor", label: "Bokor (អក្សរបូកគោ បែបសិល្បៈឆ្លាក់)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Chenla", label: "Chenla (អក្សរចេនឡា កេរដំណែលបុរាណ)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Taprom", label: "Taprom (អក្សរតាព្រហ្ម បែបសក្ការៈ)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },
  { value: "Suwannaphum", label: "Suwannaphum (អក្សរសុវណ្ណភូមិ)", group: "👑 ម៉ូតបុរាណ & រាជវាំង" },

  // ✨ Modern & Soft Khmer Fonts
  { value: "Kantumruy Pro", label: "Kantumruy Pro (សម័យទំនើបស្អាត)", group: "✨ ម៉ូតសម័យទំនើប & ស្រទន់" },
  { value: "Battambang", label: "Battambang (ស្រទន់រៀបរយ)", group: "✨ ម៉ូតសម័យទំនើប & ស្រទន់" },
  { value: "Siemreap", label: "Siemreap (រៀបរយទន់ភ្លន់)", group: "✨ ម៉ូតសម័យទំនើប & ស្រទន់" },
  { value: "Fasthand", label: "Fasthand (អក្សរសរសេរដៃរហ័ស)", group: "✨ ម៉ូតសម័យទំនើប & ស្រទន់" },
  { value: "Nokora", label: "Nokora (អក្សរនគរាជ សង្ហារៀបរយ)", group: "✨ ម៉ូតសម័យទំនើប & ស្រទន់" },
];

const POPULAR_GOOGLE_FONTS_SUGGESTIONS = [
  { name: "Odor Mean Chey", category: "khmer" },
  { name: "Koh Santepheap", category: "khmer" },
  { name: "Kdam Thmor Pro", category: "khmer" },
  { name: "MonteCarlo", category: "latin" },
  { name: "Italianno", category: "latin" },
  { name: "Parisienne", category: "latin" },
  { name: "Marck Script", category: "latin" },
  { name: "Satisfy", category: "latin" },
];

const TYPOGRAPHY_ELEMENTS = [
  { id: "couple", label: "1. 💑 ឈ្មោះគូដណ្ដឹង", sub: "Couple Names", previewText: "នី បញ្ញា & កត់ ស្រីផ្កាយ" },
  { id: "date", label: "2. 📅 កាលបរិច្ឆេទ", sub: "Date Text", previewText: "ថ្ងៃពុធ ២៨ មករា ២០២៦" },
  { id: "time", label: "3. ⏰ ពេលវេលា", sub: "Time Text", previewText: "១៧:០០" },
  { id: "subtitle", label: "4. 💌 ពាក្យអញ្ជើញ", sub: "Subtitle", previewText: "យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ" },
  { id: "guestLabel", label: "5. 🏷️ ពាក្យស្វាគមន៍", sub: "Guest Label", previewText: "ជូនចំពោះ:" },
  { id: "guestName", label: "6. 👤 ឈ្មោះភ្ញៀវ", sub: "Guest Name", previewText: "លោកអ្នក និងក្រុមគ្រួសារ" },
];

const DEFAULT_STUDIO_STATE = {
  // Metadata
  name: "Royal Khmer Wedding Studio 2026",
  category: "TRADITIONAL",
  status: "ACTIVE",
  premium: true,
  price: "0.00",
  thumbnailUrl: "/facebook/all/03-card/cover-card.jpg",
  previewUrl: "",

  // Theme & Appearance
  presetId: "ROYAL_KHMER",
  primaryColor: "#8B1E2D",
  secondaryColor: "#D4AF37",
  backgroundColor: "#FFFDF7",
  badgeText: "Royal Khmer",
  ampSymbol: "❖",
  fontKhmer: "Moul",
  fontLatin: "Playfair Display",
  elementFonts: {
    couple: "",
    date: "",
    time: "",
    subtitle: "",
    guestLabel: "",
    guestName: "",
  },
  customFonts: [],
  mood: "light",

  // Hero & Envelope & Motion (Media Cover Styles)
  gateStyle: "celestial-cover",
  openingStyle: "celestial-cover",
  cardMotion: "3D_FLIP",
  cardLayout: "3D_FLIP",
  bgMusicUrl: "/music/wedding.mp3",
  videoUrl: "",
  openingVideoUrl: "",
  showCoverVideo: false,
  enableFloatingBar: true,
  showBrandMark: true,
  brandMark: "/invitations/khmer-celestial/koupreng-gold-mark.webp",
  showOpenButton: true,
  openButtonImage: "/invitations/khmer-celestial/butto_invitation.webp",
  showGuestBanner: true,
  guestNameBanner: "/invitations/khmer-celestial/guest-name-banner1.webp",
  invitationTitle: "សិរីសួស្តី អាពាហ៍ពិពាហ៍",
  invitationSubtitle: "យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ",
  guestLabel: "ជូនចំពោះ:",
  guestName: "លោកអ្នក និងក្រុមគ្រួសារ",
  coverImage: "/facebook/all/03-card/cover-card.jpg",
  backgroundImage: "/invitations/khmer-celestial/botanical-frame.jpg",
  weddingDate: "ថ្ងៃពុធ ២៨ មករា ២០២៦",
  weddingTime: "17:00",
  blessingMessage: "ដោយសេចក្តីសោមនស្សរីករាយក្រៃលែង យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ ឯកឧត្តម លោកជំទាវ លោក លោកស្រី អ្នកនាងកញ្ញា អញ្ជើញចូលរួមជាអធិបតី និងជាភ្ញៀវកិត្តិយស ដើម្បីប្រសិទ្ធពរជ័យសិរីមង្គល ក្នុងពិធីអាពាហ៍ពិពាហ៍ របស់យើងខ្ញុំទាំងពីរ។",

  // Couple & Parents
  groomName: "",
  groomNameEn: "",
  groomFather: "",
  groomMother: "",
  brideName: "",
  brideNameEn: "",
  brideFather: "",
  brideMother: "",

  // Schedule
  schedule: DEFAULT_SCHEDULE,

  // Venue & Location
  venueName: "",
  venueHall: "",
  venueAddress: "",
  googleMapUrl: "https://maps.google.com",

  // Dress code & Gift QR
  dressColors: [
    { hex: "#8B1E2D", name: "ក្រហមទុំ" },
    { hex: "#D4AF37", name: "មាស" },
    { hex: "#FFFDF7", name: "ស" },
    { hex: "#4A151C", name: "ក្រហមចាស់" },
  ],
  qrGiftUrl: "",
  bankName: "",
  bankAccountNumber: "",
  bankAccountName: "",

  // Story & Photo Gallery
  storyText: "ពីការជួបគ្នាដំបូង រហូតដល់ថ្ងៃសន្យារួមដំណើរជីវិត យើងបានរៀនថាសេចក្តីស្រឡាញ់ពិតប្រាកដ គឺកើតពីការគោរព ការយកចិត្តទុកដាក់ និងស្នាមញញឹមរៀងរាល់ថ្ងៃ។",
  galleryImages: [
    "/facebook/all/03-card/03-01.jpg",
    "/facebook/all/03-card/03-02.jpg",
    "/facebook/all/03-card/03-03.jpg",
    "/facebook/all/03-card/03-04.jpg",
  ],
  scheduleLayout: "horizontal", // 'horizontal' (scroll right) | 'vertical' (scroll down)

  // Full Template Section Visibility Controls
  enabledSections: {
    countdown: true,
    schedule: true,
    story: true,
    party: true,
    gallery: true,
    gift: true,
    map: true,
    dressCode: false,
    faq: false,
    rsvp: true,
  },
  sectionOrder: DEFAULT_SECTIONS_LIST.map((s) => s.key),
};

function VisualKhmerFontPicker({
  value,
  onChange,
  inheritFont = "",
  customFonts = [],
  sampleText = "សិរីសួស្តី អាពាហ៍ពិពាហ៍",
}) {
  const [filterCategory, setFilterCategory] = useState("all");
  const [search, setSearch] = useState("");

  const filteredFonts = useMemo(() => {
    let list;
    if (filterCategory === "royal") {
      list = KHMER_FONTS.filter((f) => f.group.includes("បុរាណ"));
    } else if (filterCategory === "modern") {
      list = KHMER_FONTS.filter((f) => f.group.includes("សម័យ"));
    } else if (filterCategory === "custom") {
      list = customFonts.map((cf) => ({
        value: cf.value,
        label: cf.label,
        sub: "Custom Font",
        isCustom: true,
      }));
    } else {
      const customList = customFonts.map((cf) => ({
        value: cf.value,
        label: cf.label,
        sub: "Custom Font",
        isCustom: true,
      }));
      list = [...customList, ...KHMER_FONTS];
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(
        (f) =>
          f.value.toLowerCase().includes(q) ||
          f.label.toLowerCase().includes(q)
      );
    }
    return list;
  }, [filterCategory, search, customFonts]);

  return (
    <div className="space-y-2">
      {/* Category Filter Pills & Search */}
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setFilterCategory("all")}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
              filterCategory === "all"
                ? "bg-amber-500 text-black font-bold shadow-sm"
                : "text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800"
            }`}
          >
            ទាំងអស់ ({KHMER_FONTS.length + customFonts.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterCategory("royal")}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
              filterCategory === "royal"
                ? "bg-amber-500 text-black font-bold shadow-sm"
                : "text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800"
            }`}
          >
            👑 បុរាណ
          </button>
          <button
            type="button"
            onClick={() => setFilterCategory("modern")}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
              filterCategory === "modern"
                ? "bg-amber-500 text-black font-bold shadow-sm"
                : "text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800"
            }`}
          >
            ✨ សម័យ
          </button>
          {customFonts.length > 0 && (
            <button
              type="button"
              onClick={() => setFilterCategory("custom")}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filterCategory === "custom"
                  ? "bg-amber-500 text-black font-bold shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800"
              }`}
            >
              ⭐ Custom ({customFonts.length})
            </button>
          )}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 ស្វែងរក..."
          className="h-6 w-24 sm:w-28 rounded-md border border-zinc-800 bg-zinc-950 px-2 text-[10px] text-zinc-200 placeholder-zinc-500 outline-none focus:border-amber-500/80"
        />
      </div>

      {/* Visual Font Cards Grid */}
      <div className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1 no-scrollbar select-none">
        {filteredFonts.map((f) => {
          const isSelected = value === f.value || (!value && f.value === (inheritFont || "Moul"));
          const cleanDesc = f.label.replace(f.value, "").replace(/[()]/g, "").trim();

          return (
            <button
              key={f.value}
              type="button"
              onClick={() => onChange(f.value)}
              className={`p-2 rounded-xl border text-left transition-all relative flex flex-col justify-between group cursor-pointer ${
                isSelected
                  ? "bg-gradient-to-b from-amber-500/20 to-amber-500/5 border-amber-400 ring-1 ring-amber-400/50 shadow-md shadow-amber-500/10"
                  : "bg-zinc-950/80 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/70"
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full mb-0.5">
                <span className={`text-[11px] font-bold truncate ${isSelected ? "text-amber-300" : "text-zinc-300 group-hover:text-white"}`}>
                  {f.value}
                </span>
                {isSelected ? (
                  <span className="flex items-center justify-center w-3.5 h-3.5 rounded-full bg-amber-500 text-black text-[9px] font-black shrink-0 shadow-sm">
                    ✓
                  </span>
                ) : (
                  <span className="text-[9px] text-zinc-500 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                    រើស
                  </span>
                )}
              </div>

              {/* Sample Text Rendered in this EXACT Font */}
              <div
                className={`text-sm leading-normal py-0.5 truncate transition-colors ${
                  isSelected ? "text-amber-200 font-medium" : "text-zinc-200 group-hover:text-zinc-100"
                }`}
                style={{ fontFamily: `"${f.value}", "Moul", serif` }}
              >
                {sampleText}
              </div>

              <div className="mt-0.5 text-[9px] text-zinc-500 truncate">
                {cleanDesc || f.sub || "Khmer Font"}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminTemplateEditPage() {
  const { lang, t } = useAdminLanguage();
  const isEn = lang === "en";
  const { templateId } = useParams();
  const isNew = !templateId || templateId === "new" || templateId === "undefined";
  const navigate = useNavigate();
  const { toast, show, clear } = useToast();

  const [activeTab, setActiveTab] = useState("theme"); // 'theme' | 'couple' | 'events' | 'venue' | 'settings'
  const [themeSubTab, setThemeSubTab] = useState("layouts"); // 'layouts' | 'presets' | 'cover'
  const [coverSubTab, setCoverSubTab] = useState("media"); // 'media' | 'ornaments' | 'text' | 'music'
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const audioPlayerRef = useRef(null);
  const musicFileInputRef = useRef(null);
  const videoFileInputRef = useRef(null);
  const [eventsSubTab, setEventsSubTab] = useState("schedule"); // 'schedule' | 'gallery'
  const [venueSubTab, setVenueSubTab] = useState("map"); // 'map' | 'dress'
  const [settingsSubTab, setSettingsSubTab] = useState("sections"); // 'sections' | 'catalog'
  const [deviceView, setDeviceView] = useState("mobile"); // 'mobile' | 'tablet' | 'desktop'
  const [mobilePanel, setMobilePanel] = useState('edit');
  const [previewGateOpen, setPreviewGateOpen] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [baseline, setBaseline] = useState(null);
  const [loadedCode, setLoadedCode] = useState("");
  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [form, setForm] = useState(DEFAULT_STUDIO_STATE);
  const [unifiedSections, setUnifiedSections] = useState(() =>
    buildUnifiedSections({
      sectionOrder: DEFAULT_STUDIO_STATE.sectionOrder,
      enabledSections: DEFAULT_STUDIO_STATE.enabledSections,
      customBlocks: [],
    })
  );
  const iframeRef = useRef(null);
  const [previewSession] = useState(createPreviewSession);
  const sendPreview = useCallback((message) => postIframePreview(iframeRef.current, previewSession, message), [previewSession]);
  const bgFileInputRef = useRef(null);
  const brandMarkFileInputRef = useRef(null);
  const openButtonFileInputRef = useRef(null);
  const guestBannerFileInputRef = useRef(null);

  // Custom Fonts State
  const [customFonts, setCustomFonts] = useState(() => {
    try {
      const saved = localStorage.getItem("koupreng_custom_fonts");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedFontElement, setSelectedFontElement] = useState("couple");
  const [showFontModal, setShowFontModal] = useState(false);
  const fontDialogTriggerRef = useRef(null);
  const [fontModalTab, setFontModalTab] = useState("google"); // 'google' | 'file'
  const [newFontName, setNewFontName] = useState("");
  const [newFontCategory, setNewFontCategory] = useState("khmer");
  const fontFileInputRef = useRef(null);
  const exportFileInputRef = useRef(null);

  // One-Click Template Export JSON
  const handleExportJson = () => {
    try {
      const templateSnapshot = {
        kouprengVersion: "1.0",
        exportedAt: new Date().toISOString(),
        form,
        unifiedSections,
      };
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(templateSnapshot, null, 2)
      )}`;
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", jsonString);
      const safeName = (form.name || form.code || "koupreng-template")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-");
      downloadAnchor.setAttribute("download", `${safeName}-preset.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      show("បានទាញយក Template Preset JSON ដោយជោគជ័យ!", "success");
    } catch (err) {
      show("មិនអាច Export JSON បានទេ: " + err.message, "error");
    }
  };

  // One-Click Template Import JSON
  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (!parsed || typeof parsed !== "object") {
          throw new Error("ទម្រង់ File JSON មិនត្រឹមត្រូវ");
        }

        if (parsed.form && typeof parsed.form === "object") {
          setForm((prev) => ({
            ...prev,
            ...parsed.form,
          }));
        }

        if (Array.isArray(parsed.unifiedSections)) {
          setUnifiedSections(parsed.unifiedSections);
        }

        show("បានបញ្ចូល Template Configuration ដោយជោគជ័យ!", "success");
      } catch (err) {
        show("បរាជ័យក្នុងការ Import: " + (err.message || "File JSON ខូច"), "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const editSnapshot = useMemo(() => JSON.stringify({ form, unifiedSections, customFonts }), [form, unifiedSections, customFonts]);
  const dirty = baseline !== null && baseline !== editSnapshot;
  useEffect(() => {
    if (!loading && !loadError && baseline === null) setBaseline(editSnapshot);
  }, [loading, loadError, baseline, editSnapshot]);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Dynamic Font Loading in Admin Studio
  useEffect(() => {
    if (form.fontKhmer) ensureGoogleFontLoaded(form.fontKhmer);
    if (form.fontLatin) ensureGoogleFontLoaded(form.fontLatin);
    if (form.elementFonts) {
      Object.values(form.elementFonts).forEach((f) => {
        if (f) ensureGoogleFontLoaded(f);
      });
    }
    if (Array.isArray(customFonts)) {
      customFonts.forEach((cf) => {
        if (cf.source === "google") {
          ensureGoogleFontLoaded(cf.value);
        } else if (cf.source === "file" && cf.dataUrl) {
          ensureCustomFontFace(cf.value, cf.dataUrl);
        }
      });
    }
  }, [form.fontKhmer, form.fontLatin, form.elementFonts, customFonts]);

  const customKhmerFonts = customFonts.filter((f) => f.category === "khmer");
  const handleAddGoogleFont = (fontNameInput, categoryInput) => {
    const clean = (fontNameInput || newFontName).trim();
    if (!clean) {
      show("សូមបញ្ចូលឈ្មោះ Google Font", "error");
      return;
    }
    const cat = categoryInput || newFontCategory;
    const exists = customFonts.some((f) => f.value.toLowerCase() === clean.toLowerCase());
    if (exists) {
      show(`ពុម្ពអក្សរ "${clean}" មានរួចហើយ`, "error");
      return;
    }

    ensureGoogleFontLoaded(clean);
    const newEntry = {
      id: `custom-gfont-${Date.now()}`,
      value: clean,
      label: `${clean} (Custom Google Font)`,
      category: cat,
      source: "google",
    };

    const updated = [...customFonts, newEntry];
    setCustomFonts(updated);
    try {
      localStorage.setItem("koupreng_custom_fonts", JSON.stringify(updated));
    } catch {
      // localStorage can be unavailable in hardened browser contexts.
    }

    if (cat === "khmer") {
      setField("fontKhmer", clean);
    } else {
      setField("fontLatin", clean);
    }

    setNewFontName("");
    setShowFontModal(false);
    show(`បានបន្ថែមពុម្ពអក្សរ "${clean}" ជោគជ័យ ✓`);
  };

  const handleUploadFontFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const baseName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
    const fontName = newFontName.trim() || baseName;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      if (!dataUrl) return;

      ensureCustomFontFace(fontName, dataUrl);
      const newEntry = {
        id: `custom-file-${Date.now()}`,
        value: fontName,
        label: `${fontName} (Uploaded File)`,
        category: newFontCategory,
        source: "file",
        dataUrl,
      };

      const updated = [...customFonts, newEntry];
      setCustomFonts(updated);
      try {
        localStorage.setItem("koupreng_custom_fonts", JSON.stringify(updated));
      } catch {
        // localStorage can be unavailable in hardened browser contexts.
      }

      if (newFontCategory === "khmer") {
        setField("fontKhmer", fontName);
      } else {
        setField("fontLatin", fontName);
      }

      setNewFontName("");
      setShowFontModal(false);
      show(`បាន Upload និងប្រើប្រាស់ពុម្ពអក្សរ "${fontName}" ជោគជ័យ ✓`);
    };

    reader.readAsDataURL(file);
  };

  const handleDeleteCustomFont = (fontId, fontVal, cat) => {
    const updated = customFonts.filter((f) => f.id !== fontId);
    setCustomFonts(updated);
    try {
      localStorage.setItem("koupreng_custom_fonts", JSON.stringify(updated));
    } catch {
      // localStorage can be unavailable in hardened browser contexts.
    }

    if (cat === "khmer" && form.fontKhmer === fontVal) {
      setField("fontKhmer", "Moul");
    } else if (cat === "latin" && form.fontLatin === fontVal) {
      setField("fontLatin", "Playfair Display");
    }
    show("បានលុបពុម្ពអក្សរផ្ទាល់ខ្លួនចេញ ✓");
  };

  const { workspaceRef, value: leftWidthPercent, setValue: setLeftWidthPercent, min: minPanelPercent, max: maxPanelPercent } = useStudioPanelLayout(!loading && !loadError);
  const [isDraggingDivider, setIsDraggingDivider] = useState(false);

  // Sync form inputs to iframe live engine in real-time
  const broadcastSync = useCallback(() => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      const { sectionOrder: derivedSectionOrder, enabledSections: derivedEnabledSections } =
        parseUnifiedSections(unifiedSections, form.sectionOrder, form.enabledSections);

      sendPreview(
        {
          type: "LIVE_PREVIEW_SYNC",
          data: {
            ...form,
            customFonts,
            selectedFontElement,
            sectionOrder: derivedSectionOrder,
            enabledSections: derivedEnabledSections,
            sections: unifiedSections,
          },
        }
      );
    } catch {
      // ignore
    }
  }, [form, customFonts, selectedFontElement, unifiedSections, sendPreview]);
  const synchronizeLoadedPreview = usePreviewSyncRetries(broadcastSync);

  useEffect(() => {
    broadcastSync();
  }, [broadcastSync, selectedFontElement]);

  useEffect(() => {
    const handlePreviewHandshake = (event) => {
      if (!isTrustedPreviewReply(event, iframeRef.current, previewSession)) return;
      if (
        event.data?.type === "PREVIEW_READY" ||
        event.data?.type === "REQUEST_PREVIEW_SYNC"
      ) {
        broadcastSync();
        if (previewGateOpen && iframeRef.current?.contentWindow) {
          try {
            sendPreview(
              {
                type: "TOGGLE_GATE",
                open: true,
                isOpen: true,
              }
            );
          } catch {
            // The preview can navigate away while the synchronization event is sent.
          }
        }
      }

      if (event.data?.type === "SELECT_TARGET_ELEMENT" && event.data.elementId) {
        setSelectedFontElement(event.data.elementId);
        setActiveTab("theme");
        setThemeSubTab("presets");
        setTimeout(() => {
          const targetCard = document.getElementById("typography-element-settings");
          if (targetCard) {
            targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
            targetCard.classList.add("ring-2", "ring-amber-400");
            setTimeout(() => targetCard.classList.remove("ring-2", "ring-amber-400"), 1200);
          }
        }, 50);
      }
    };
    window.addEventListener("message", handlePreviewHandshake);
    return () => window.removeEventListener("message", handlePreviewHandshake);
  }, [broadcastSync, previewGateOpen, previewSession, sendPreview]);

  const handleSetGate = useCallback((shouldOpen) => {
    setPreviewGateOpen(shouldOpen);
    if (iframeRef.current?.contentWindow) {
      try {
        sendPreview(
          {
            type: "TOGGLE_GATE",
            open: shouldOpen,
            isOpen: shouldOpen,
          }
        );
      } catch {
        // ignore
      }
    }
  }, [sendPreview]);

  const [selectedSectionId, setSelectedSectionId] = useState(null);

  const handleSelectSection = useCallback(
    (item) => {
      if (!item) return;
      setSelectedSectionId(item.id);

      if (!previewGateOpen) {
        handleSetGate(true);
      }

      const isLegacy =
        item.type === "LEGACY_SECTION" ||
        (typeof CMS_BLOCK_TYPES !== "undefined" && item.type === CMS_BLOCK_TYPES?.LEGACY_SECTION);
      const sectionKey = isLegacy ? item.data?.sectionKey : item.type;
      const blockId = item.id;

      if (iframeRef.current?.contentWindow) {
        try {
          sendPreview({
            type: "SCROLL_TO_SECTION",
            sectionKey,
            blockId,
          });
        } catch {
          // ignore
        }
      }
    },
    [previewGateOpen, sendPreview, handleSetGate]
  );

  // Load existing template data if editing
  useEffect(() => {
    if (isNew || !templateId || templateId === "undefined") return;
    let active = true;
    setLoading(true);
    setLoadError("");
    setBaseline(null);
    adminManagementService
      .template(templateId)
      .then((t) => {
        if (!active) return;
        setLoadedCode(t.code || "");
        let parsedConfig = {};
        try {
          if (t.description && t.description.startsWith("{")) {
            parsedConfig = JSON.parse(t.description);
          }
        } catch {
          throw new Error("Template design data could not be read. Restore a valid configuration before editing.");
        }

        const parsedUnified = parseUnifiedSections(
          parsedConfig.sections,
          parsedConfig.sectionOrder || DEFAULT_STUDIO_STATE.sectionOrder,
          parsedConfig.enabledSections || DEFAULT_STUDIO_STATE.enabledSections
        );
        setUnifiedSections(parsedUnified.unifiedSections);

        if (Array.isArray(parsedConfig.customFonts) && parsedConfig.customFonts.length > 0) {
          setCustomFonts((prev) => {
            const map = new Map();
            [...prev, ...parsedConfig.customFonts].forEach((item) => {
              if (item?.value) map.set(item.value.toLowerCase(), item);
            });
            const merged = Array.from(map.values());
            try {
              localStorage.setItem("koupreng_custom_fonts", JSON.stringify(merged));
            } catch {
              // localStorage can be unavailable in hardened browser contexts.
            }
            return merged;
          });
        }

        setForm((prev) => ({
          ...prev,
          ...parsedConfig,
          name: t.name || prev.name,
          category: t.category || prev.category,
          thumbnailUrl: t.thumbnailUrl || prev.thumbnailUrl,
          previewUrl: t.previewUrl || prev.previewUrl,
          premium: Boolean(t.premium),
          status: t.status || "ACTIVE",
          price: t.price != null ? String(t.price) : prev.price,
          code: t.code || prev.code,
          sectionOrder: parsedUnified.sectionOrder,
          enabledSections: parsedUnified.enabledSections,
          primaryColor: t.primaryColor || parsedConfig.primaryColor || prev.primaryColor,
          secondaryColor: t.secondaryColor || parsedConfig.secondaryColor || prev.secondaryColor,
          backgroundColor: t.backgroundColor || parsedConfig.backgroundColor || prev.backgroundColor,
        }));
      })
      .catch((err) => {
        if (active) { setLoadError(err?.message || "Template loading failed"); show(err?.message || "មិនអាចទាញយកទិន្នន័យគំរូបានទេ", "error"); }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isNew, templateId, show, loadAttempt]);

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  // Apply Theme Preset
  const handleApplyPreset = (preset) => {
    const presetMap = {
      KHMER_CELESTIAL: "khmer-celestial",
      GOLD_LUXURY: "the-digital-yes-wedding",
      EMERALD_GREEN: "emerald-canva-luxe-wedding",
      RUBY_RED: "khmer-celestial",
      CHAMPAGNE: "cover-khmer-golden-wedding",
      ROYAL_KHMER: "khmer-celestial",
      KHMER_GOLDEN: "cover-khmer-golden-wedding",
      SILK_HERITAGE: "silk-heritage",
      KHMER_FLORAL_GOLD: 'khmer-floral-gold',
      GOLDEN_RESIDENCE: "housewarming-golden-residence",
      MODERN_MINIMAL: "the-digital-yes-wedding",
    };
    setForm((prev) => ({
      ...prev,
      code: isNew ? (presetMap[preset.id] || prev.code) : prev.code,
      presetId: preset.id,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
      backgroundColor: preset.bg,
      badgeText: preset.badge,
      ampSymbol: preset.amp,
      fontKhmer: preset.fontKhmer,
      fontLatin: preset.fontLatin,
      dressColors: preset.dressColors,
      backgroundImage: preset.backgroundImage !== undefined ? preset.backgroundImage : prev.backgroundImage,
    }));
    show(isEn ? `Theme selected: ${preset.nameEn}` : `បានកំណត់ Theme "${preset.name}" ✓`);
  };

  // Schedule management
  const handleAddScheduleItem = () => {
    const newItem = {
      id: String(Date.now()),
      time: "12:00 ថ្ងៃត្រង់",
      title: "កម្មវិធីថ្មី",
      desc: "ពិពណ៌នាកម្មវិធី",
    };
    setForm((prev) => ({ ...prev, schedule: [...prev.schedule, newItem] }));
  };

  const handleUpdateScheduleItem = (id, field, val) => {
    setForm((prev) => ({
      ...prev,
      schedule: prev.schedule.map((item) => (item.id === id ? { ...item, [field]: val } : item)),
    }));
  };

  const handleDeleteScheduleItem = (id) => {
    setForm((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((item) => item.id !== id),
    }));
  };

  const handleAddGalleryImage = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) {
      show(lang === "en" ? "Please enter an image URL" : "សូមបញ្ចូល URL រូបភាពជាមុនសិន", "error");
      return;
    }
    const newImages = [...(form.galleryImages || []), trimmed];
    setField("galleryImages", newImages);
    setNewGalleryUrl("");
    show(lang === "en" ? "Image added to gallery ✓" : "បានបន្ថែមរូបភាពទៅវិចិត្រសាល ✓");
  };

  const handleQrFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") || file.type.includes("svg") || file.name.toLowerCase().endsWith(".svg")) {
      show(lang === "en" ? "Please select an image file (PNG, JPG, WEBP)" : "សូមជ្រើសរើសប្រភេទ File រូបភាព (PNG, JPG, WEBP)", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      show(lang === "en" ? "Image size exceeds 5MB (Max: 5MB)" : "ទំហំរូបភាពធំជាង 5MB សូមបន្ថយទំហំរូបភាព (អតិបរមា 5MB)", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === "string") {
        setField("qrGiftUrl", result);
        show(lang === "en" ? "QR code image uploaded ✓" : "បានជ្រើសរើសរូបភាព QR ជោគជ័យ ✓");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBackgroundFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") || file.type.includes("svg") || file.name.toLowerCase().endsWith(".svg")) {
      show(lang === "en" ? "Please select an image file (PNG, JPG, WEBP)" : "សូមជ្រើសរើសប្រភេទ File រូបភាព (PNG, JPG, WEBP)", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      show(lang === "en" ? "Image size exceeds 5MB (Max: 5MB)" : "ទំហំរូបភាពធំជាង 5MB សូមបន្ថយទំហំរូបភាព (អតិបរមា 5MB)", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === "string") {
        setField("backgroundImage", result);
        show(lang === "en" ? "Background frame image uploaded ✓" : "បានជ្រើសរើសរូបភាពផ្ទៃខាងក្រោយ/ស៊ុមផ្កា ជោគជ័យ ✓");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenericImageUpload = (e, fieldName, successMessage) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      show(lang === "en" ? "Please select an image file (PNG, JPG, WEBP, SVG)" : "សូមជ្រើសរើសប្រភេទ File រូបភាព (PNG, JPG, WEBP, SVG)", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      show(lang === "en" ? "Image size exceeds 5MB (Max: 5MB)" : "ទំហំរូបភាពធំជាង 5MB សូមបន្ថយទំហំរូបភាព (អតិបរមា 5MB)", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === "string") {
        setField(fieldName, result);
        show(successMessage || (lang === "en" ? "Image uploaded ✓" : "បានបញ្ចូលរូបភាពជោគជ័យ ✓"));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleVideoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/") && !file.name.match(/\.(mp4|webm|mov|mkv)$/i)) {
      show(lang === "en" ? "Please select a video file (MP4, WebM)" : "សូមជ្រើសរើសប្រភេទ File វីដេអូ (MP4, WebM)", "error");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      show(lang === "en" ? "Video file exceeds 50MB" : "ទំហំវីដេអូធំជាង 50MB សូមជ្រើសរើសវីដេអូតូចជាង 50MB", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === "string") {
        setField("videoUrl", result);
        setField("openingVideoUrl", result);
        show(lang === "en" ? "Video uploaded successfully ✓" : "បានបញ្ចូលវីដេអូជោគជ័យ ✓");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const MUSIC_PRESETS = [
    {
      id: "waiting-day",
      title: "ថ្ងៃដែលរង់ចាំ (Official Song)",
      artist: "ចម្រៀងមង្គលការខ្មែរ",
      url: "/music/wedding-waiting-day.mp3",
      tag: "Vocal",
    },
    {
      id: "instrumental",
      title: "Instrumental Wedding Music",
      artist: "VioSounds Classical Violin Cover",
      url: "/music/instrumental-wedding.m4a",
      tag: "Violin",
    },
    {
      id: "default",
      title: "បទភ្លេងលំនាំដើម (Default)",
      artist: "Traditional Suite",
      url: "/music/wedding.mp3",
      tag: "Default",
    },
  ];

  const handleSelectMusic = (url) => {
    setField("bgMusicUrl", url);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setIsPlayingMusic(false);
      audioPlayerRef.current.src = url;
    }
  };

  const toggleMusicPreview = () => {
    if (!audioPlayerRef.current) return;
    if (isPlayingMusic) {
      audioPlayerRef.current.pause();
      setIsPlayingMusic(false);
    } else {
      audioPlayerRef.current
        .play()
        .then(() => setIsPlayingMusic(true))
        .catch(() => setIsPlayingMusic(false));
    }
  };

  const handleMusicFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("audio/") && !file.name.match(/\.(mp3|m4a|wav|ogg)$/i)) {
      show(lang === "en" ? "Please select an audio file (MP3, M4A, WAV)" : "សូមជ្រើសរើសប្រភេទ File សំឡេង (MP3, M4A, WAV)", "error");
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      show(lang === "en" ? "Audio file exceeds 15MB" : "ទំហំសំឡេងធំជាង 15MB សូមជ្រើសរើស File តូចជាងនេះ", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === "string") {
        setField("bgMusicUrl", result);
        if (audioPlayerRef.current) {
          audioPlayerRef.current.src = result;
          audioPlayerRef.current.play().then(() => setIsPlayingMusic(true)).catch(() => {});
        }
        show(lang === "en" ? "Wedding music uploaded ✓" : "បានបញ្ចូលបទភ្លេងមង្គលការជោគជ័យ ✓");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGalleryFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((f) => f.type.startsWith("image/") && !f.type.includes("svg") && !f.name.toLowerCase().endsWith(".svg"));
    if (validFiles.length === 0) {
      show(lang === "en" ? "Please select valid image files (PNG, JPG, WEBP)" : "សូមជ្រើសរើសប្រភេទ File រូបភាព (PNG, JPG, WEBP)", "error");
      return;
    }

    const oversized = validFiles.some((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      show(lang === "en" ? "Some images exceed 5MB. Max size is 5MB per photo." : "រូបភាពមួយចំនួនធំជាង 5MB។ អតិបរមា 5MB ក្នុងមួយសន្លឹក។", "error");
      return;
    }

    let loaded = 0;
    const newResults = [];
    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result;
        if (typeof result === "string") {
          newResults.push(result);
        }
        loaded += 1;
        if (loaded === validFiles.length) {
          setField("galleryImages", [...(form.galleryImages || []), ...newResults]);
          show(lang === "en" ? `Added ${newResults.length} photo(s) ✓` : `បានបន្ថែមរូបថត ${newResults.length} សន្លឹកជោគជ័យ ✓`);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Save Template
  const handleSave = async () => {
    if (loading || loadError || saving) return;
    if (!form.name.trim()) {
      show(lang === "en" ? "Enter a template name in Catalog settings." : "សូមបញ្ចូលឈ្មោះគំរូសំបុត្រអញ្ជើញ", "error");
      return;
    }

    const blockErrors = validateBlocks(unifiedSections);
    if (blockErrors.length > 0) {
      show(blockErrors[0], "error");
      return;
    }

    setSaving(true);
    try {
      const { sectionOrder: derivedSectionOrder, enabledSections: derivedEnabledSections } =
        parseUnifiedSections(unifiedSections, form.sectionOrder, form.enabledSections);

      // Serialize full studio config into description JSON
      const fullConfigJson = serializeTemplateConfig(form, {
        code: isNew ? form.code : loadedCode,
        presetId: form.presetId,
        theme: form.presetId,
        gateStyle: form.gateStyle || "celestial-cover",
        openingStyle: form.gateStyle || "celestial-cover",
        cardMotion: form.cardMotion || "3D_FLIP",
        cardLayout: form.cardMotion || "3D_FLIP",
        bgMusicUrl: form.bgMusicUrl,
        videoUrl: form.videoUrl || form.openingVideoUrl || "",
        openingVideoUrl: form.openingVideoUrl || form.videoUrl || "",
        showButterflies: form.showButterflies !== false,
        showBrandMark: form.showBrandMark !== false && Boolean(form.brandMark),
        brandMark: form.showBrandMark === false ? "" : (form.brandMark || ""),
        showGuestBanner: form.showGuestBanner !== false && Boolean(form.guestNameBanner),
        guestNameBanner: form.showGuestBanner === false ? "" : (form.guestNameBanner || ""),
        showOpenButton: form.showOpenButton !== false && Boolean(form.openButtonImage),
        openButtonImage: form.showOpenButton === false ? "" : (form.openButtonImage || ""),
        enableFloatingBar: form.enableFloatingBar !== false,
        primaryColor: form.primaryColor,
        secondaryColor: form.secondaryColor,
        backgroundColor: form.backgroundColor,
        badgeText: form.badgeText,
        ampSymbol: form.ampSymbol,
        fontKhmer: form.fontKhmer,
        fontLatin: form.fontLatin,
        customFonts: customFonts,
        mood: form.mood,
        invitationTitle: form.invitationTitle,
        invitationSubtitle: form.invitationSubtitle,
        coverImage: form.coverImage,
        weddingDate: form.weddingDate,
        weddingTime: form.weddingTime,
        blessingMessage: form.blessingMessage,
        groomName: form.groomName,
        groomNameEn: form.groomNameEn,
        groomFather: form.groomFather,
        groomMother: form.groomMother,
        brideName: form.brideName,
        brideNameEn: form.brideNameEn,
        brideFather: form.brideFather,
        brideMother: form.brideMother,
        schedule: form.schedule,
        venueName: form.venueName,
        venueHall: form.venueHall,
        venueAddress: form.venueAddress,
        googleMapUrl: form.googleMapUrl,
        dressColors: form.dressColors,
        qrGiftUrl: form.qrGiftUrl,
        bankName: form.bankName || "ABA Bank",
        bankAccountNumber: form.bankAccountNumber || "",
        bankAccountName: form.bankAccountName || "",
        enabledSections: derivedEnabledSections,
        sectionOrder: derivedSectionOrder,
        sections: unifiedSections,
        ...(form.houseImage ? { houseImage: form.houseImage } : {}),
        ...(form.backgroundAsset ? { backgroundAsset: form.backgroundAsset } : {}),
        ...(form.doorFrameImage ? { doorFrameImage: form.doorFrameImage } : {}),
        ...(form.doorLeftImage ? { doorLeftImage: form.doorLeftImage } : {}),
        ...(form.doorRightImage ? { doorRightImage: form.doorRightImage } : {}),
        ...(form.keyImage ? { keyImage: form.keyImage } : {}),
        ...(form.flowersImage ? { flowersImage: form.flowersImage } : {}),
        ...(form.lanternImage ? { lanternImage: form.lanternImage } : {}),
        ...(form.nightHouseImage ? { nightHouseImage: form.nightHouseImage } : {}),
        ...(form.unlockSoundUrl ? { unlockSoundUrl: form.unlockSoundUrl } : {}),
        ...(form.doorOpenSoundUrl ? { doorOpenSoundUrl: form.doorOpenSoundUrl } : {}),
        ...(form.animationDurationMs ? { animationDurationMs: Number(form.animationDurationMs) } : {}),
        ...(form.animationEasing ? { animationEasing: form.animationEasing } : {}),
        ...(form.hostPhoto ? { hostPhoto: form.hostPhoto } : {}),
        ...(form.hostWelcome ? { hostWelcome: form.hostWelcome } : {}),
      });

      const payload = {
        name: form.name.trim(),
        code: isNew ? form.code : loadedCode,
        category: form.category,
        thumbnailUrl: form.thumbnailUrl || form.coverImage,
        previewUrl: form.previewUrl || `/templates/${form.code || form.presetId?.toLowerCase() || "custom"}`,
        supportedEventTypes: Array.isArray(form.supportedEventTypes) && form.supportedEventTypes.length
          ? form.supportedEventTypes
          : ((form.code === "housewarming-golden-residence" || form.presetId === "GOLDEN_RESIDENCE") ? ["HOUSEWARMING"] : ["WEDDING"]),
        premium: form.premium,
        status: form.status,
        price: parseFloat(form.price) || 0,
        description: fullConfigJson,
      };

      const res = isNew
        ? await adminManagementService.createTemplate(payload)
        : await adminManagementService.updateTemplate(templateId, payload);

      show(lang === "en" ? "Template saved." : "បានរក្សាទុកគំរូសំបុត្រអញ្ជើញ។");
      setBaseline(editSnapshot);
      navigate(`/templates/${res.id || templateId}`, { replace: true });
    } catch (err) {
      show(err?.message || (lang === "en" ? "Could not save the template." : "បរាជ័យក្នុងការរក្សាទុកគំរូ"), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <main className="p-8" role="alert"><h1>{lang === "en" ? "Template could not be loaded" : "មិនអាចទាញយកគំរូបានទេ"}</h1><p>{loadError}</p><button type="button" className="btn btn-primary" onClick={() => setLoadAttempt(value => value + 1)}>{lang === "en" ? "Try again" : "ព្យាយាមម្តងទៀត"}</button><Link to="/templates">{lang === "en" ? "Back to templates" : "ត្រឡប់ទៅបញ្ជីគំរូ"}</Link></main>;

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-950 text-amber-500">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
          <span className="text-sm font-semibold">កំពុងដំណើរការទាញយក Studio...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="template-studio font-sans" data-panel={mobilePanel} onFocusCapture={event => {
      if (event.target.closest('#template-studio-controls')) setMobilePanel('edit');
      else if (event.target.closest('#template-studio-preview')) setMobilePanel('preview');
    }}>
      {/* 1. TOP STUDIO TOOLBAR */}
      <header className="template-studio-toolbar">
        <div className="studio-toolbar-heading">
          <Link
            to="/templates"
            onClick={event => { if (dirty && !window.confirm(lang === "en" ? "Discard unsaved template changes?" : "បោះបង់ការកែប្រែគំរូដែលមិនទាន់រក្សាទុក?")) event.preventDefault(); }}
            aria-label={lang === "en" ? "Back to templates" : "ត្រឡប់ទៅបញ្ជីគំរូ"}
            className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-800/50 px-3.5 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t("templateEditor.back", "ត្រឡប់ទៅបញ្ជីគំរូ")}</span>
          </Link>
          <div className="studio-toolbar-title">
            <h1>{isNew ? (lang === "en" ? "New template" : "គំរូថ្មី") : form.name}</h1>
            <p role="status">{dirty
              ? (lang === "en" ? "Unsaved changes" : "ការកែប្រែមិនទាន់រក្សាទុក")
              : (lang === "en" ? "Template Studio" : "ផ្ទាំងកែសម្រួលគំរូ")}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="studio-toolbar-actions flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            aria-label={lang === 'en' ? 'Export template JSON' : 'ទាញយកគំរូជា JSON'}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-3 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 hover:text-amber-300 cursor-pointer"
            title="ទាញយក Template ទុកជា File JSON (Export)"
          >
            <Download className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => exportFileInputRef.current?.click()}
            aria-label={lang === 'en' ? 'Import template JSON' : 'បញ្ចូលគំរូពី JSON'}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-3 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 hover:text-amber-300 cursor-pointer"
            title="បញ្ចូល Template ពី File JSON (Import)"
          >
            <Upload className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Import JSON</span>
          </button>
          <input
            type="file"
            ref={exportFileInputRef}
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportJson}
          />

          <a
            href={userTemplateUrl(form.code || form.slug || form.presetId?.toLowerCase() || "the-digital-yes-wedding")}
            target="_blank"
            rel="noreferrer"
            aria-label={lang === 'en' ? 'Open template preview in a new tab' : 'បើកគំរូសំបុត្រអញ្ជើញក្នុងផ្ទាំងថ្មី'}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-3.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700"
          >
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden md:inline">{t("templateEditor.userTab", "មើល User Tab")}</span>
          </a>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex h-9 items-center gap-2 rounded-xl px-5 text-xs font-bold transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving
              ? t("templateEditor.saving", "កំពុងរក្សាទុក...")
              : form.status === "ACTIVE"
                ? (lang === "en" ? "Save & publish" : "រក្សាទុក និងផ្សព្វផ្សាយ")
                : (lang === "en" ? "Save as inactive" : "រក្សាទុកដោយមិនផ្សព្វផ្សាយ")}</span>
          </button>
        </div>
      </header>

      <div className="studio-panel-switch" role="group" aria-label={lang === 'en' ? 'Editor workspace' : 'ផ្ទាំងកែសម្រួល'}>
        <button type="button" aria-pressed={mobilePanel === 'edit'} aria-controls="template-studio-controls" onClick={() => setMobilePanel('edit')}>{lang === 'en' ? 'Edit' : 'កែសម្រួល'}</button>
        <button type="button" aria-pressed={mobilePanel === 'preview'} aria-controls="template-studio-preview" onClick={() => setMobilePanel('preview')}>{lang === 'en' ? 'Preview' : 'មើលជាមុន'}</button>
      </div>

      {/* 2. MAIN SPLIT STUDIO WORKSPACE */}
      <div
        ref={workspaceRef}
        style={{ '--studio-controls-width': `${leftWidthPercent}%` }}
        className={`template-studio-workspace ${
          isDraggingDivider ? "select-none cursor-col-resize" : ""
        }`}
      >
        {/* ================= LEFT CONTROLS PANEL ================= */}
        <aside
          id="template-studio-controls"
          className="template-studio-controls"
        >
          {/* Studio Navigation Tabs - Clean 5 Symmetrical Tabs on 1 Single Row */}
          <div className="studio-section-bar">
            <div className="studio-section-tabs" role="group" aria-label={lang === 'en' ? 'Authoring sections' : 'ផ្នែកកែសម្រួល'}>
              {[
                { id: "theme", label: lang === "en" ? "Theme & Styles" : "រចនាបថ", icon: Palette },
                { id: "couple", label: lang === "en" ? "Couple Info" : "សាមីខ្លួន", icon: Heart },
                { id: "events", label: lang === "en" ? "Schedule & Media" : "កម្មវិធី & រូប", icon: Calendar },
                { id: "venue", label: lang === "en" ? "Venue & QR" : "ទីតាំង & QR", icon: MapPin },
                { id: "settings", label: lang === "en" ? "Settings" : "ការកំណត់", icon: Sliders },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setActiveTab(tab.id);
                      if (tab.id === "theme" && themeSubTab === "cover") {
                        handleSetGate(false);
                      } else {
                        handleSetGate(true);
                      }
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content Panels (Scrollable) */}
          <div className="studio-controls-scroll space-y-6">
            <h2 className="sr-only">{lang === 'en' ? 'Invitation editor' : 'កែសម្រួលសំបុត្រអញ្ជើញ'}</h2>
            {/* TAB 1: THEME & APPEARANCE (Styles + Cover) */}
            {activeTab === "theme" && (
              <div className="space-y-6 animate-in fade-in">
                {/* Sub-tab Pill Switcher */}
                <div className="studio-theme-tabs rounded-xl border border-zinc-800 bg-zinc-950/80 p-1" role="group" aria-label={t('templateEditor.themeTab', 'Theme & Styles')}>
                  <button
                    type="button"
                    aria-pressed={themeSubTab === 'layouts'}
                    onClick={() => {
                      setThemeSubTab("layouts");
                      handleSetGate(true);
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      themeSubTab === "layouts"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <LayoutTemplate className="h-3.5 w-3.5" />
                    <span>{lang === "en" ? "Layout Style" : "ម៉ូដទំព័រ (Layouts)"}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={themeSubTab === 'presets'}
                    onClick={() => {
                      setThemeSubTab("presets");
                      handleSetGate(true);
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      themeSubTab === "presets"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>{isEn ? t('templateEditor.colorsFonts', 'Colors & Fonts') : 'ពណ៌ & ពុម្ពអក្សរ (Colors & Fonts)'}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={themeSubTab === 'frames'}
                    onClick={() => {
                      setThemeSubTab("frames");
                      handleSetGate(true);
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      themeSubTab === "frames"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Frames & Textures' : 'ក្បាច់ & ក្រដាស (Frames & Textures)'}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={themeSubTab === 'cover'}
                    onClick={() => {
                      setThemeSubTab("cover");
                      handleSetGate(false);
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      themeSubTab === "cover"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Cover & Hero' : 'ស្រោម & ពាក្យជូនពរ (Cover & Hero)'}</span>
                  </button>
                </div>

                {themeSubTab === "layouts" && (
                  <div className="space-y-4 animate-in fade-in">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <LayoutTemplate className="h-4 w-4 text-amber-500" />
                          <span>{lang === "en" ? "Template Layout Style" : "រចនាបថម៉ូដទំព័រ (Layout Style)"}</span>
                        </h3>
                        <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                          {form.code || "khmer-celestial"}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">
                        {lang === "en"
                          ? "Select the layout style for the invitation page. Click a layout to preview it immediately on the right."
                          : "ជ្រើសរើសរចនាបថម៉ូដទំព័រសំបុត្រអញ្ជើញ។ ចុចជ្រើសរើសម៉ូដដើម្បីមើលផ្ទាំងគំរូខាងស្តាំភ្លាមៗ។"}
                      </p>
                      {!isNew && <p className="text-xs text-amber-300">{lang === "en" ? "The layout identity is fixed for existing templates. Create a new template to choose another layout." : "គំរូដែលមានស្រាប់មានម៉ូដថេរ។ សូមបង្កើតគំរូថ្មីដើម្បីជ្រើសរើសម៉ូដផ្សេង។"}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {TEMPLATE_LAYOUT_OPTIONS.map((layout) => {
                        const isSelected = (form.code || "khmer-celestial") === layout.code;
                        return (
                          <button
                            key={layout.code}
                            type="button"
                            disabled={!isNew}
                            onClick={() => {
                              setField("code", layout.code);
                              show(isEn ? `Selected layout: ${layout.name}` : `បានប្តូរទៅកាន់ម៉ូដ: ${layout.name}`, "success");
                            }}
                            className={`group relative text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-amber-500/10 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40"
                                : "bg-zinc-900/70 border-zinc-800/80 hover:bg-zinc-850 hover:border-zinc-700"
                            }`}
                          >
                            <div className="studio-layout-header">
                              <div className="studio-layout-identity">
                                <div
                                  className={`shrink-0 text-2xl p-2.5 rounded-xl border ${
                                    isSelected
                                      ? "bg-amber-500/20 border-amber-500/40"
                                      : "bg-zinc-800 border-zinc-700/60 group-hover:border-zinc-600"
                                  }`}
                                >
                                  {layout.icon}
                                </div>
                                <div className="min-w-0">
                                  <div className="studio-layout-meta">
                                    <h4
                                      className={`text-sm font-bold ${
                                        isSelected ? "text-amber-300" : "text-zinc-100 group-hover:text-white"
                                      }`}
                                    >
                                      {layout.name}
                                    </h4>
                                    <span
                                      className={`studio-layout-badge text-[10px] font-medium px-2 py-0.5 rounded-full border ${layout.badgeColor}`}
                                    >
                                      {layout.badge}
                                    </span>
                                  </div>
                                  {!isEn && <div className="text-xs text-amber-400/90 font-medium mt-0.5">{layout.labelKh}</div>}
                                </div>
                              </div>

                              <div className="flex items-center shrink-0">
                                {isSelected ? (
                                  <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                                    <Check className="h-3 w-3" />
                                    <span>{isEn ? 'Applied' : 'កំពុងប្រើ'}</span>
                                  </span>
                                ) : (
                                  <span className="text-xs font-medium text-zinc-300 group-hover:text-amber-400 px-2.5 py-1 rounded-lg border border-transparent group-hover:border-zinc-700 group-hover:bg-zinc-800/60 transition">
                                    {isEn ? 'Select' : 'ជ្រើសរើស'}
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                              {isEn ? layout.descEn : layout.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {themeSubTab === "presets" && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-amber-500" />
                        <span>{isEn ? 'Preset Styles' : 'រចនាបថគំរូ Preset Styles'}</span>
                      </h3>
                      <p className="text-xs text-zinc-400 mb-4">
                        {isEn ? 'Choose a preset to apply its colors and fonts.' : 'ជ្រើសរើស Style មេមួយ ដើម្បីកំណត់ Theme Color និង Font ដោយស្វ័យប្រវត្តិ'}
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        {THEME_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleApplyPreset(preset)}
                            className={`flex flex-col text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              form.presetId === preset.id
                                ? "border-amber-500 bg-amber-500/10 shadow-lg shadow-amber-500/10"
                                : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-800/40"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-zinc-100">{isEn ? preset.nameEn : preset.name}</span>
                              <span className="text-xs">{preset.amp}</span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-auto">
                              {preset.dressColors.map((c, i) => (
                                <span
                                  key={`preset-${preset.id}-color-${i}`}
                                  className="h-4 w-4 rounded-full border border-black/30 shadow-sm"
                                  style={{ backgroundColor: c.hex }}
                                />
                              ))}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <hr className="border-zinc-800/80" />

                    {/* Custom Color Overrides */}
                    <div>
                      <h3 className="text-sm font-bold text-white mb-3">{isEn ? 'Custom Colors' : 'ពណ៌ចម្បង (Custom Colors)'}</h3>
                      <div className="studio-color-fields grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                            {isEn ? 'Primary' : 'ពណ៌គោល (Primary)'}
                          </label>
                          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 p-2">
                            <input
                              type="color"
                              aria-label={isEn ? 'Primary' : 'ពណ៌គោល (Primary)'}
                              value={form.primaryColor}
                              onChange={(e) => setField("primaryColor", e.target.value)}
                              className="h-7 w-7 rounded-lg border-0 bg-transparent cursor-pointer"
                            />
                            <input
                              type="text"
                              aria-label={isEn ? 'Primary HEX' : 'ពណ៌គោល (Primary HEX)'}
                              value={form.primaryColor}
                              onChange={(e) => setField("primaryColor", e.target.value)}
                              className="w-full bg-transparent text-xs text-zinc-200 outline-none uppercase font-mono"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                            {isEn ? 'Secondary' : 'ពណ៌បន្ទាប់បន្សំ (Secondary)'}
                          </label>
                          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 p-2">
                            <input
                              type="color"
                              aria-label={isEn ? 'Secondary' : 'ពណ៌បន្ទាប់បន្សំ (Secondary)'}
                              value={form.secondaryColor}
                              onChange={(e) => setField("secondaryColor", e.target.value)}
                              className="h-7 w-7 rounded-lg border-0 bg-transparent cursor-pointer"
                            />
                            <input
                              type="text"
                              aria-label={isEn ? 'Secondary HEX' : 'ពណ៌បន្ទាប់បន្សំ (Secondary HEX)'}
                              value={form.secondaryColor}
                              onChange={(e) => setField("secondaryColor", e.target.value)}
                              className="w-full bg-transparent text-xs text-zinc-200 outline-none uppercase font-mono"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                            {isEn ? 'Background' : 'ផ្ទៃខាងក្រោយ (Background)'}
                          </label>
                          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 p-2">
                            <input
                              type="color"
                              aria-label={isEn ? 'Background' : 'ផ្ទៃខាងក្រោយ (Background)'}
                              value={form.backgroundColor}
                              onChange={(e) => setField("backgroundColor", e.target.value)}
                              className="h-7 w-7 rounded-lg border-0 bg-transparent cursor-pointer"
                            />
                            <input
                              type="text"
                              aria-label={isEn ? 'Background HEX' : 'ផ្ទៃខាងក្រោយ (Background HEX)'}
                              value={form.backgroundColor}
                              onChange={(e) => setField("backgroundColor", e.target.value)}
                              className="w-full bg-transparent text-xs text-zinc-200 outline-none uppercase font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <hr className="border-zinc-800/80" />

                    {/* Typography & Fonts */}
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Type className="h-4 w-4 text-amber-500" />
                            <span>{isEn ? 'Typography & Fonts' : 'ពុម្ពអក្សរសំបុត្រអញ្ជើញ (Typography & Fonts)'}</span>
                          </h3>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            {isEn ? 'Choose a font for the cover or an individual element.' : 'កំណត់ Font រួម ឬបំបែកកំណត់តាម Element ទាំង ៦ លើក្របសំបុត្រ'}
                          </p>
                        </div>
                        <button
                          type="button"
                          ref={fontDialogTriggerRef}
                          onClick={() => setShowFontModal(true)}
                          className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-400 hover:bg-amber-500/20 hover:text-amber-300 transition cursor-pointer shadow-sm shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>+ Add Custom Font</span>
                        </button>
                      </div>

                      {/* Selected Element Font Settings Card */}
                      {(() => {
                        const currentElementFont = form.elementFonts?.[selectedFontElement] || "";
                        const effectiveFont = currentElementFont || form.fontKhmer;
                        const elementSampleText = (() => {
                          if (selectedFontElement === "couple") return `${form.groomName || ""} ${form.groomName && form.brideName ? "&" : ""} ${form.brideName || ""}`.trim() || "គូស្វាមីភរិយា";
                          if (selectedFontElement === "date") return form.weddingDate || "ថ្ងៃពុធ ២៨ មករា ២០២៦";
                          if (selectedFontElement === "time") return form.weddingTime || "១៧:០០";
                          if (selectedFontElement === "subtitle") return form.invitationSubtitle || "យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ";
                          if (selectedFontElement === "guestLabel") return form.guestLabel || "ជូនចំពោះ:";
                          if (selectedFontElement === "guestName") return form.guestName || "លោកអ្នក និងក្រុមគ្រួសារ";
                          return form.invitationTitle || "សិរីសួស្តី អាពាហ៍ពិពាហ៍";
                        })();

                        return (
                          <div id="typography-element-settings" className="space-y-3 p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 transition-all duration-300">
                            <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-zinc-800/80">
                              <div className="flex items-center gap-2 flex-wrap">
                                <label htmlFor="studio-font-element" className="text-xs font-semibold text-zinc-400">
                                  Element:
                                </label>
                                <select
                                  id="studio-font-element"
                                  value={selectedFontElement}
                                  onChange={(e) => setSelectedFontElement(e.target.value)}
                                  className="text-xs font-bold bg-zinc-900 border border-amber-500/40 rounded-lg px-2.5 py-1 text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                                >
                                  {TYPOGRAPHY_ELEMENTS.map((elem) => (
                                    <option key={elem.id} value={elem.id}>
                                      {isEn ? elem.sub : elem.label}
                                    </option>
                                  ))}
                                </select>
                                <span className="text-[11px] font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-md">
                                  Font: {effectiveFont}
                                </span>
                              </div>
                              <span className="text-[10px] text-zinc-400 hidden sm:inline-flex items-center gap-1 font-medium">
                                {isEn ? 'Select text in the Live Simulator to edit it.' : '⚡ ចុចលើអក្សរក្នុង Live Simulator ដើម្បីរើស'}
                              </span>
                            </div>

                            {/* Visual Font Selector */}
                            <VisualKhmerFontPicker
                              value={currentElementFont}
                                onChange={(val) => {
                                  const nextElementFonts = {
                                    ...(form.elementFonts || {}),
                                    [selectedFontElement]: val,
                                  };
                                  setForm((prev) => ({
                                    ...prev,
                                    elementFonts: nextElementFonts,
                                  }));
                                  if (val) ensureGoogleFontLoaded(val);
                                  if (iframeRef.current?.contentWindow) {
                                    try {
                                      sendPreview(
                                        {
                                          type: "LIVE_PREVIEW_SYNC",
                                          data: {
                                            ...form,
                                            elementFonts: nextElementFonts,
                                            customFonts,
                                          },
                                        }
                                      );
                                    } catch {
                                      // The preview can navigate away while the synchronization event is sent.
                                    }
                                  }
                                }}
                                inheritFont={form.fontKhmer}
                                customFonts={customKhmerFonts}
                                sampleText={elementSampleText}
                              />

                            {/* Quick Text Editor for Selected Element */}
                            {selectedFontElement === "couple" && (
                              <div className="space-y-2 p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800">
                                <label className="text-[11px] font-medium text-amber-300 flex items-center justify-between">
                                  <span>{isEn ? 'Couple Names:' : '💑 កែប្រែឈ្មោះកូនកំលោះ & កូនក្រមុំ (Couple Names):'}</span>
                                  <span className="text-[10px] text-zinc-400 font-mono">Live Edit</span>
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={form.groomName || ""}
                                    onChange={(e) => setField("groomName", e.target.value)}
                                    placeholder={isEn ? "e.g. Vireak (Groom)" : "ឧ. លោក វីរៈ (Groom)"}
                                    className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                                  />
                                  <input
                                    type="text"
                                    value={form.brideName || ""}
                                    onChange={(e) => setField("brideName", e.target.value)}
                                    placeholder={isEn ? "e.g. Somaly (Bride)" : "ឧ. កញ្ញា សុម៉ាលី (Bride)"}
                                    className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                                  />
                                </div>
                              </div>
                            )}

                            {selectedFontElement === "date" && (
                              <div className="space-y-1.5 p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800">
                                <label className="text-[11px] font-medium text-amber-300 flex items-center justify-between">
                                  <span>{isEn ? 'Wedding Date:' : '📅 កែប្រែកាលបរិច្ឆេទ (Wedding Date):'}</span>
                                  <span className="text-[10px] text-zinc-400 font-mono">DatePicker</span>
                                </label>
                                <DatePicker
                                  value={form.weddingDate}
                                  onChange={(dateVal, isoVal) => {
                                    setField("weddingDate", dateVal);
                                    if (isoVal) setField("targetDate", isoVal);
                                  }}
                                  placeholder={isEn ? "Choose wedding date" : "ជ្រើសរើសថ្ងៃមង្គលការ"}
                                />
                              </div>
                            )}

                            {selectedFontElement === "time" && (
                              <div className="space-y-1.5 p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800">
                                <label className="text-[11px] font-medium text-amber-300 flex items-center justify-between">
                                  <span>{isEn ? 'Wedding Time:' : '⏰ កែប្រែពេលវេលា (Wedding Time):'}</span>
                                  <span className="text-[10px] text-zinc-400 font-mono">TimePicker</span>
                                </label>
                                <TimePicker
                                  value={form.weddingTime}
                                  onChange={(timeVal) => setField("weddingTime", timeVal)}
                                  placeholder={isEn ? "Choose time" : "ជ្រើសរើសម៉ោង"}
                                />
                              </div>
                            )}

                            {selectedFontElement === "subtitle" && (
                              <div className="space-y-1 p-2 rounded-xl bg-zinc-900/60 border border-zinc-800">
                                <label className="text-[11px] font-medium text-amber-300 flex items-center justify-between">
                                  <span>{isEn ? 'Subtitle Text:' : '💌 កែប្រែខ្លឹមសារពាក្យអញ្ជើញ (Subtitle Text):'}</span>
                                  <span className="text-[10px] text-zinc-400 font-mono">Live Edit</span>
                                </label>
                                <input
                                  type="text"
                                  value={form.invitationSubtitle || ""}
                                  onChange={(e) => setField("invitationSubtitle", e.target.value)}
                                  placeholder={isEn ? "e.g. We warmly invite you..." : "ឧ. យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ..."}
                                  className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                                />
                              </div>
                            )}

                            {selectedFontElement === "guestLabel" && (
                              <div className="space-y-1 p-2 rounded-xl bg-zinc-900/60 border border-zinc-800">
                                <label className="text-[11px] font-medium text-amber-300 flex items-center justify-between">
                                  <span>{isEn ? 'Guest Label:' : '🏷️ កែប្រែពាក្យស្វាគមន៍ / ហៅភ្ញៀវ (Guest Label):'}</span>
                                  <span className="text-[10px] text-zinc-400 font-mono">Live Edit</span>
                                </label>
                                <input
                                  type="text"
                                  value={form.guestLabel || ""}
                                  onChange={(e) => setField("guestLabel", e.target.value)}
                                  placeholder={isEn ? "To:" : "ជូនចំពោះ:"}
                                  className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                                />
                              </div>
                            )}

                            {selectedFontElement === "guestName" && (
                              <div className="space-y-1 p-2 rounded-xl bg-zinc-900/60 border border-zinc-800">
                                <label className="text-[11px] font-medium text-amber-300 flex items-center justify-between">
                                  <span>{isEn ? 'Preview Guest Name:' : '👤 កែប្រែឈ្មោះភ្ញៀវតេស្ត (Preview Guest Name):'}</span>
                                  <span className="text-[10px] text-zinc-400 font-mono">Live Edit</span>
                                </label>
                                <input
                                  type="text"
                                  value={form.guestName || ""}
                                  onChange={(e) => setField("guestName", e.target.value)}
                                  placeholder={isEn ? "You and your family" : "លោកអ្នក និងក្រុមគ្រួសារ"}
                                  className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Active Custom Fonts Manager List */}
                      {customFonts.length > 0 && (
                        <div className="pt-2 border-t border-zinc-800/60">
                          <span className="block text-[11px] font-bold text-zinc-400 mb-2">
                            {isEn ? 'Custom Fonts' : '⭐ Custom Fonts ដែលបានបន្ថែម'} ({customFonts.length})
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {customFonts.map((cf, idx) => (
                              <div
                                key={`cf-pill-${cf.id || cf.value}-${idx}`}
                                className="flex items-center gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/5 px-2.5 py-1 text-xs text-zinc-200 shadow-sm"
                              >
                                <span className="font-semibold text-amber-300">{cf.value}</span>
                                <span className="text-[10px] text-zinc-400 uppercase">({cf.category})</span>
                                <button
                                  type="button"
                                  title={isEn ? 'Delete font' : 'លុប Font នេះ'}
                                  aria-label={isEn ? `Delete font ${cf.value}` : `លុប Font នេះ ${cf.value}`}
                                  onClick={() => handleDeleteCustomFont(cf.id, cf.value, cf.category)}
                                  className="text-zinc-400 hover:text-rose-400 transition ml-1 cursor-pointer p-0.5"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {themeSubTab === "frames" && (
                  <div className="space-y-6 animate-in fade-in">
                    {/* 1. Decorative Top Arch Frames */}
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-amber-500" />
                            <span>{isEn ? 'Top Arch Frames' : 'ក្បាច់ក្បាលលើ (Top Arch Frames)'}</span>
                          </h3>
                          <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                            {form.decorativeFrame || "none"}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">
                          {isEn ? 'Choose a Khmer arch or floral frame for the top of the page.' : 'ជ្រើសរើសក្បាច់ខ្មែរ ឬស៊ុមផ្កាសម្រាប់តុបតែងក្បាលទំព័រខាងលើ។'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {DECORATIVE_FRAMES.map((frame) => {
                          const isSelected = (form.decorativeFrame || "none") === frame.id;
                          const displayName = isEn ? (frame.nameEn || frame.name) : frame.name;
                          const displayDesc = isEn ? (frame.descEn || frame.desc) : frame.desc;
                          return (
                            <button
                              key={frame.id}
                              type="button"
                              onClick={() => {
                                setField("decorativeFrame", frame.id);
                                show(isEn ? `Selected arch: ${displayName}` : `បានជ្រើសរើសក្បាច់: ${displayName}`, "success");
                              }}
                              className={`group relative text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                isSelected
                                  ? "bg-amber-500/10 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40"
                                  : "bg-zinc-900/70 border-zinc-800/80 hover:bg-zinc-850 hover:border-zinc-700"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-3">
                                  <div className="text-2xl p-2 rounded-xl bg-zinc-800 border border-zinc-700/60">
                                    {frame.icon}
                                  </div>
                                  <div>
                                    <h4 className={`text-xs font-bold ${isSelected ? "text-amber-300" : "text-zinc-100"}`}>
                                      {displayName}
                                    </h4>
                                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                                      {displayDesc}
                                    </p>
                                  </div>
                                </div>
                                {isSelected ? (
                                  <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-lg shrink-0">
                                    <Check className="h-3 w-3" />
                                    <span>{isEn ? "Applied" : "ប្រើ"}</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-zinc-500 group-hover:text-amber-400 px-2 py-0.5 rounded-lg border border-transparent shrink-0">
                                    {isEn ? "Select" : "ជ្រើស"}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Background Textures Library */}
                    <div className="space-y-3 pt-3 border-t border-zinc-800/80">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Layers className="h-4 w-4 text-amber-500" />
                            <span>{isEn ? "Paper & Background Textures" : "ក្រដាស និង Texture ផ្ទៃខាងក្រោយ"}</span>
                          </h3>
                          <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                            {form.backgroundTexture || "none"}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">
                          {isEn ? "Change background texture for authentic wedding stationery paper feel." : "ប្តូរ Texture ផ្ទៃខាងក្រោយដើម្បីបង្កើនភាពប្រណិតដូចសំបុត្រអញ្ជើញបោះពុម្ពពិតៗ។"}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {BACKGROUND_TEXTURES.map((tex) => {
                          const isSelected = (form.backgroundTexture || "none") === tex.id;
                          const displayName = isEn ? (tex.nameEn || tex.name) : tex.name;
                          const displayDesc = isEn ? (tex.descEn || tex.desc) : tex.desc;
                          return (
                            <button
                              key={tex.id}
                              type="button"
                              onClick={() => {
                                setField("backgroundTexture", tex.id);
                                if (tex.bgPattern) {
                                  setField("bgPattern", tex.bgPattern);
                                }
                                show(isEn ? `Selected texture: ${displayName}` : `បានជ្រើសរើស Texture: ${displayName}`, "success");
                              }}
                              className={`group relative text-left p-3.5 rounded-2xl border transition-all cursor-pointer overflow-hidden ${
                                isSelected
                                  ? "bg-amber-500/10 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40"
                                  : "bg-zinc-900/70 border-zinc-800/80 hover:bg-zinc-850 hover:border-zinc-700"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2 relative z-10">
                                <div className="flex items-center gap-3">
                                  <div
                                    className="h-10 w-10 rounded-xl border border-zinc-700/80 shrink-0 flex items-center justify-center text-lg shadow-inner bg-zinc-950"
                                    style={{
                                      backgroundImage: tex.bgPattern || undefined,
                                      backgroundSize: tex.bgSize || undefined,
                                    }}
                                  >
                                    {tex.icon}
                                  </div>
                                  <div>
                                    <h4 className={`text-xs font-bold ${isSelected ? "text-amber-300" : "text-zinc-100"}`}>
                                      {displayName}
                                    </h4>
                                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                                      {displayDesc}
                                    </p>
                                  </div>
                                </div>
                                {isSelected ? (
                                  <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-lg shrink-0">
                                    <Check className="h-3 w-3" />
                                    <span>{isEn ? "Applied" : "ប្រើ"}</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-zinc-500 group-hover:text-amber-400 px-2 py-0.5 rounded-lg border border-transparent shrink-0">
                                    {isEn ? "Select" : "ជ្រើស"}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {themeSubTab === "cover" && (
                  <div className="space-y-6">
                    {/* Hidden Background File Input */}
                    <input
                      type="file"
                      ref={bgFileInputRef}
                      accept="image/png, image/jpeg, image/webp"
                      className="hidden"
                      onChange={handleBackgroundFileUpload}
                    />

                    {/* 1. Cover Style Selector (Pure Video & Image Driven) */}
                    <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-amber-500" />
                          <span>{isEn ? "Cover Styles" : "ម៉ូដក្រប Cover បើកសំបុត្រ (Cover Styles)"}</span>
                        </label>
                        <span className="text-[10px] font-bold text-amber-400/90 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                          {(form.gateStyle === "cinematic-video")
                            ? "Full Video Mode"
                            : (form.videoUrl || form.openingVideoUrl)
                            ? "Video & Image Mode"
                            : (isEn ? "Image Mode" : "Image Mode (រូបភាពសុទ្ធ)")}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          {
                            id: "celestial-cover",
                            name: isEn ? "Khmer Celestial" : "ខ្មែរចន្ទតារា",
                            sub: "Khmer Celestial",
                            icon: "✨",
                            tag: (form.videoUrl || form.openingVideoUrl) ? "Video & Image" : (isEn ? "Image" : "រូបភាព (Image)"),
                          },
                          {
                            id: "cinematic-video",
                            name: isEn ? "Opening Video" : "វីដេអូបើកឆាក",
                            sub: "Cinematic Pre-wedding",
                            icon: "🎬",
                            tag: "Full Video",
                          },
                          {
                            id: "golden-residence-door",
                            name: isEn ? "Golden Door 3D" : "ទ្វារឈើ & សោមាស 3D",
                            sub: "Golden Residence",
                            icon: "🏛️",
                            tag: "Housewarming 3D",
                          },
                        ].map((item) => {
                          const isSelected = (form.gateStyle || "celestial-cover") === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setField("gateStyle", item.id);
                                setField("openingStyle", item.id);
                                if (item.id === "celestial-cover") {
                                  if (!form.backgroundImage) setField("backgroundImage", "/invitations/khmer-celestial/botanical-frame.jpg");
                                } else if (item.id === "cinematic-video") {
                                  if (!form.videoUrl) setField("videoUrl", "/invitations/khmer-celestial/burgundy-bokeh.mp4");
                                } else if (item.id === "golden-residence-door") {
                                  setField("presetId", "GOLDEN_RESIDENCE");
                                  if (!form.backgroundImage) setField("backgroundImage", "/templates/golden-residence/background.webp");
                                  if (!form.houseImage) setField("houseImage", "/templates/golden-residence/house.png");
                                }
                                handleSetGate(false);
                              }}
                              className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                                isSelected
                                  ? "border-amber-500 bg-amber-500/15 shadow-md shadow-amber-500/10 ring-1 ring-amber-500/30"
                                  : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-2xl">{item.icon}</span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                    isSelected
                                      ? "bg-amber-500 text-black font-bold"
                                      : "bg-zinc-800 text-zinc-400"
                                  }`}
                                >
                                  {item.tag}
                                </span>
                              </div>
                              <span className="text-xs font-bold text-zinc-100">{item.name}</span>
                              <span className="text-[10px] text-zinc-400">{item.sub}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ============================================================== */}
                    {/* SUB-TABS NAVIGATION (កាត់បន្ថយ Scrollbar និងធ្វើឱ្យ Clean) */}
                    {/* ============================================================== */}
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setCoverSubTab("media")}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer truncate ${
                          coverSubTab === "media"
                            ? "bg-amber-500 text-black shadow-sm font-bold"
                            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                        }`}
                      >
                        <span>{isEn ? "Media" : "🎨 ផ្ទៃ & វីដេអូ"}</span>
                      </button>
                      {(form.gateStyle || "celestial-cover") !== "cinematic-video" && (
                        <button
                          type="button"
                          onClick={() => setCoverSubTab("ornaments")}
                          className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer truncate ${
                            coverSubTab === "ornaments"
                              ? "bg-amber-500 text-black shadow-sm font-bold"
                              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                          }`}
                        >
                          <span>{isEn ? "Ornaments" : "👑 គ្រឿងលម្អ"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCoverSubTab("text")}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer truncate ${
                          coverSubTab === "text"
                            ? "bg-amber-500 text-black shadow-sm font-bold"
                            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                        }`}
                      >
                        <span>{isEn ? "Cover Text" : "✍️ អត្ថបទ Cover"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoverSubTab("music")}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer truncate ${
                          coverSubTab === "music"
                            ? "bg-amber-500 text-black shadow-sm font-bold"
                            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                        }`}
                      >
                        <span>{isEn ? "Music" : "🎵 ភ្លេងកំដរ"}</span>
                      </button>
                    </div>

                    {/* ============================================================== */}
                    {/* TAB 1: 🎨 ផ្ទៃខាងក្រោយ & វីដេអូ (BACKGROUND & MEDIA) */}
                    {/* ============================================================== */}
                    {coverSubTab === "media" && (
                      <div className="space-y-3">
                        {/* Hidden Video File Input */}
                        <input
                          type="file"
                          ref={videoFileInputRef}
                          accept="video/mp4, video/webm, video/*"
                          className="hidden"
                          onChange={handleVideoFileUpload}
                        />

                        {/* 1.1 FULL VIDEO MODE */}
                        {(form.gateStyle || "celestial-cover") === "cinematic-video" && (
                          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                                <span>{isEn ? "Fullscreen Wedding Video" : "🎬 វីដេអូបើកឆាកអាពាហ៍ពិពាហ៍ (Fullscreen Video)"}</span>
                              </label>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setField("videoUrl", "/invitations/khmer-celestial/burgundy-bokeh.mp4");
                                    setField("openingVideoUrl", "/invitations/khmer-celestial/burgundy-bokeh.mp4");
                                  }}
                                  className="text-[11px] font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-500/20 transition cursor-pointer"
                                >
                                  + Bokeh Burgundy
                                </button>
                                <button
                                  type="button"
                                  onClick={() => videoFileInputRef.current?.click()}
                                  className="text-[11px] font-medium text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-800 px-2.5 py-1 rounded-lg border border-zinc-700/80 transition flex items-center gap-1 cursor-pointer"
                                >
                                  <Upload className="h-3 w-3" />
                                  <span>Upload</span>
                                </button>
                              </div>
                            </div>

                            <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[11px] text-zinc-400 leading-relaxed">
                              {isEn ? "Full Video shows the wedding film full screen, with sound and skip controls before the invitation." : "✨ ម៉ូដ Full Video នឹងចាក់វីដេអូអាពាហ៍ពិពាហ៍ពេញអេក្រង់ទូរស័ព្ទ អមដោយប៊ូតុងសំឡេង និងប៊ូតុងរំលង (Skip) ចូលមើលសំបុត្រដោយស្វ័យប្រវត្តិ។"}
                            </div>
                          </div>
                        )}

                        {/* 1.2 BOKEH VIDEO (FOR HYBRID CELESTIAL COVER) */}
                        {(form.gateStyle || "celestial-cover") === "celestial-cover" && (
                          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <span className="text-xs font-bold text-zinc-200 flex flex-wrap items-center gap-1.5 min-w-0">
                                <span>{isEn ? "Bokeh Background Video" : "🎬 វីដេអូ Bokeh ផ្ទៃខាងក្រោយ"}</span>
                                {(form.videoUrl || form.openingVideoUrl) ? (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                                    {isEn ? "Active" : "កំពុងប្រើ"}
                                  </span>
                                ) : (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700 font-medium">
                                    {isEn ? "Image only" : "គ្មានវីដេអូ (រូបភាពសុទ្ធ)"}
                                  </span>
                                )}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {(form.videoUrl || form.openingVideoUrl) ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setField("videoUrl", "");
                                      setField("openingVideoUrl", "");
                                      setField("showCoverVideo", false);
                                      show(isEn ? "Video removed. The cover now uses an image." : "បានដកចេញវីដេអូ (ប្តូរទៅជារូបភាពសុទ្ធ)");
                                    }}
                                    className="shrink-0 whitespace-nowrap text-[11px] font-bold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-2 py-0.5 rounded-lg border border-red-500/20 transition cursor-pointer"
                                  >
                                    {isEn ? "Remove video" : "🗑️ ដកវីដេអូចេញ"}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setField("videoUrl", "/invitations/khmer-celestial/burgundy-bokeh.mp4");
                                      setField("openingVideoUrl", "/invitations/khmer-celestial/burgundy-bokeh.mp4");
                                      setField("showCoverVideo", true);
                                      show(isEn ? "Burgundy Bokeh video added." : "បានបន្ថែម Burgundy Bokeh Video ✓");
                                    }}
                                    className="shrink-0 whitespace-nowrap text-[11px] font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded-lg border border-amber-500/20 transition cursor-pointer"
                                  >
                                    + Burgundy Bokeh
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => videoFileInputRef.current?.click()}
                                  className="shrink-0 whitespace-nowrap text-[11px] font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-2.5 py-0.5 rounded-lg border border-zinc-700 transition flex items-center gap-1 cursor-pointer"
                                >
                                  <Upload className="h-3 w-3" />
                                  <span>Upload</span>
                                </button>
                              </div>
                            </div>
                            <label className="flex items-center gap-2 cursor-pointer select-none pt-0.5">
                              <input
                                type="checkbox"
                                checked={form.showButterflies !== false}
                                onChange={(e) => setField("showButterflies", e.target.checked)}
                                className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500"
                              />
                              <span className="text-xs font-medium text-zinc-300">
                                {isEn ? "Show floating butterflies" : "🦋 បង្ហាញមេអំបៅហោះ (Floating Butterflies)"}
                              </span>
                            </label>
                          </div>
                        )}

                    {/* 1.2B GOLDEN RESIDENCE ARCHITECTURAL LAYERS & ANIMATION */}
                    {(form.code === "housewarming-golden-residence" || form.presetId === "GOLDEN_RESIDENCE" || form.gateStyle === "golden-residence-door") && (
                      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-3.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-300">
                            {isEn ? "Golden Residence 3D Layer Assets & Timing" : "🏛️ រូបភាពស្រទាប់ 3D និងល្បឿន Animation (Golden Residence)"}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {[
                            ["houseImage", isEn ? "House Photo URL" : "រូបភាពផ្ទះថ្មី", "/templates/golden-residence/house.png"],
                            ["doorLeftImage", isEn ? "Left Door PNG" : "ទ្វារខាងឆ្វេង", "/templates/golden-residence/door-left.png"],
                            ["doorRightImage", isEn ? "Right Door PNG" : "ទ្វារខាងស្តាំ", "/templates/golden-residence/door-right.png"],
                            ["keyImage", isEn ? "Golden Key PNG" : "សោមាស", "/templates/golden-residence/golden-key.png"],
                            ["flowersImage", isEn ? "Flowers Layer PNG" : "ផ្កាចំប៉ី & ស្លឹក", "/templates/golden-residence/flowers.png"],
                            ["lanternImage", isEn ? "Lantern PNG" : "ចង្កៀងមាស", "/templates/golden-residence/lantern.png"],
                            ["unlockSoundUrl", isEn ? "Unlock SFX URL" : "សំឡេងបើកសោ", "/templates/golden-residence/unlock.mp3"],
                            ["doorOpenSoundUrl", isEn ? "Door Open SFX URL" : "សំឡេងបើកទ្វារ", "/templates/golden-residence/door-open.mp3"],
                          ].map(([fieldKey, fieldLabel, placeholder]) => (
                            <label key={fieldKey} className="block space-y-1">
                              <span className="text-[11px] font-medium text-zinc-300">{fieldLabel}</span>
                              <input
                                type="text"
                                value={form[fieldKey] || ""}
                                onChange={(e) => setField(fieldKey, e.target.value)}
                                placeholder={placeholder}
                                className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500"
                              />
                            </label>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-zinc-300">{isEn ? "Opening Duration (ms)" : "រយៈពេលបើកទ្វារ (ms)"}</span>
                            <input
                              type="number"
                              min="1800"
                              max="8000"
                              step="100"
                              value={form.animationDurationMs || 4500}
                              onChange={(e) => setField("animationDurationMs", Number(e.target.value) || 4500)}
                              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500 font-mono"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[11px] font-medium text-zinc-300">{isEn ? "Animation Easing" : "ប្រភេទ Easing"}</span>
                            <input
                              type="text"
                              value={form.animationEasing || "cubic-bezier(0.22, 1, 0.36, 1)"}
                              onChange={(e) => setField("animationEasing", e.target.value)}
                              className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500 font-mono"
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {/* 1.3 VISUAL IMAGE FRAME CARDS (FOR ALL NON-VIDEO MODES) */}
                        {(form.gateStyle || "celestial-cover") !== "cinematic-video" && (
                          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-zinc-200">
                                {isEn ? "Floral Frame & Background" : "🌿 រូបភាពស៊ុមផ្កា & ផ្ទៃខាងក្រោយ (Frame Styles)"}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => bgFileInputRef.current?.click()}
                                  className="flex items-center gap-1 text-[11px] font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded-lg border border-zinc-700 transition cursor-pointer"
                                >
                                  <Upload className="h-3 w-3" />
                                  <span>Upload</span>
                                </button>
                              </div>
                            </div>

                            {/* VISUAL CARDS GRID */}
                            <div className="grid grid-cols-3 gap-2">
                              {[
                                {
                                  id: "botanical",
                                  title: "Botanical",
                                  src: "/invitations/khmer-celestial/botanical-frame.jpg",
                                },
                                {
                                  id: "corners",
                                  title: "Corners",
                                  src: "/invitations/khmer-celestial/ceremonial-corners.webp",
                                },
                                {
                                  id: "folio",
                                  title: "Royal Folio",
                                  src: "/invitations/khmer-celestial/ceremonial-folio.webp",
                                },
                              ].map((item) => {
                                const isSelected = form.backgroundImage === item.src;
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setField("backgroundImage", item.src)}
                                    className={`relative p-1.5 rounded-xl border flex flex-col items-center gap-1.5 transition cursor-pointer group ${
                                      isSelected
                                        ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40"
                                        : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                                    }`}
                                  >
                                    <div className="w-full h-16 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800/80">
                                      <img
                                        src={item.src}
                                        alt={item.title}
                                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                        onError={(e) => {
                                          e.target.style.display = "none";
                                        }}
                                      />
                                    </div>
                                    <span
                                      className={`text-[10px] font-bold ${
                                        isSelected ? "text-amber-400" : "text-zinc-400"
                                      }`}
                                    >
                                      {item.title}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* ============================================================== */}
                    {/* TAB 2: 👑 គ្រឿងលម្អលើ COVER (LOGO, BUTTON, BANNER) */}
                    {/* ============================================================== */}
                    {coverSubTab === "ornaments" && (form.gateStyle || "celestial-cover") !== "cinematic-video" && (
                      <div className="space-y-3">
                        {/* Hidden File Inputs for Ornaments Upload */}
                        <input
                          type="file"
                          ref={brandMarkFileInputRef}
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleGenericImageUpload(e, "brandMark", "បានបញ្ចូល Logo មាសជោគជ័យ ✓")}
                        />
                        <input
                          type="file"
                          ref={openButtonFileInputRef}
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleGenericImageUpload(e, "openButtonImage", "បានបញ្ចូលរូបប៊ូតុងបើកសំបុត្រជោគជ័យ ✓")}
                        />
                        <input
                          type="file"
                          ref={guestBannerFileInputRef}
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleGenericImageUpload(e, "guestNameBanner", "បានបញ្ចូលរូបបូទ្រឈ្មោះភ្ញៀវជោគជ័យ ✓")}
                        />

                        {/* 2.1 LOGO MONOGRAM */}
                        {(() => {
                          const isBrandMarkActive = form.showBrandMark !== false && form.brandMark !== "" && form.brandMark !== "none";
                          return (
                            <div className={`rounded-2xl border transition-all p-3.5 space-y-2 ${
                              isBrandMarkActive ? "border-zinc-800 bg-zinc-900/60" : "border-zinc-800/50 bg-zinc-950/40 opacity-80"
                            }`}>
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="h-10 w-12 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center p-1 shrink-0 overflow-hidden relative">
                                    {isBrandMarkActive ? (
                                      <img
                                        src={form.brandMark || "/invitations/khmer-celestial/koupreng-gold-mark.webp"}
                                        alt="Logo"
                                        className="h-full w-full object-contain"
                                        onError={(e) => {
                                          e.target.style.display = "none";
                                        }}
                                      />
                                    ) : (
                                      <div className="flex flex-col items-center justify-center text-[9px] font-bold text-zinc-500">
                                        <span>{lang === "en" ? "Off" : "បិទ"}</span>
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="block text-xs font-bold text-zinc-100 whitespace-nowrap">
                                        {lang === "en" ? "Gold Brand Mark (Monogram)" : "ស្លាកសញ្ញាមាស (Brand Mark Monogram)"}
                                      </span>
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${
                                        isBrandMarkActive
                                          ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                                          : "text-zinc-500 border-zinc-800 bg-zinc-900"
                                      }`}>
                                        {isBrandMarkActive ? (lang === "en" ? "Active" : "កំពុងបើក") : (lang === "en" ? "Disabled" : "បានបិទ")}
                                      </span>
                                    </div>
                                    <span className="block text-[10px] text-zinc-400">
                                      {lang === "en" ? "Displayed at the top of the cover" : "បង្ហាញនៅផ្នែកខាងលើនៃ Cover"}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                  {isBrandMarkActive ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setForm((prev) => ({ ...prev, showBrandMark: true, brandMark: "/invitations/khmer-celestial/koupreng-gold-mark.webp" }))}
                                        className="text-[11px] font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-1 rounded-lg border border-amber-500/20 transition cursor-pointer"
                                      >
                                        + Koupreng Mark
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => brandMarkFileInputRef.current?.click()}
                                        className="flex items-center gap-1 text-[11px] font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded-lg border border-zinc-700 transition cursor-pointer"
                                      >
                                        <Upload className="h-3 w-3" />
                                        <span>Upload</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setForm((prev) => ({ ...prev, showBrandMark: false, brandMark: "" }))}
                                        className="flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-300 px-2 py-1 rounded-lg border border-rose-500/20 transition cursor-pointer"
                                        title={lang === "en" ? "Disable this mark" : "បិទមិនប្រើស្លាកសញ្ញានេះ"}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        <span>{lang === "en" ? "Disable" : "បិទ"}</span>
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setForm((prev) => ({
                                        ...prev,
                                        showBrandMark: true,
                                        brandMark: "/invitations/khmer-celestial/koupreng-gold-mark.webp",
                                      }))}
                                      className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 rounded-lg border border-amber-500/30 transition cursor-pointer"
                                    >
                                      <Plus className="h-3 w-3" />
                                      <span>{lang === "en" ? "Enable Logo" : "បើកប្រើ Logo"}</span>
                                    </button>
                                  )}

                                  {/* Toggle Switch */}
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isBrandMarkActive}
                                    onClick={() => {
                                      if (isBrandMarkActive) {
                                        setForm((prev) => ({ ...prev, showBrandMark: false, brandMark: "" }));
                                      } else {
                                        setForm((prev) => ({
                                          ...prev,
                                          showBrandMark: true,
                                          brandMark: prev.brandMark || "/invitations/khmer-celestial/koupreng-gold-mark.webp",
                                        }));
                                      }
                                    }}
                                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                      isBrandMarkActive ? "bg-amber-500" : "bg-zinc-700"
                                    }`}
                                    title={isBrandMarkActive ? (lang === "en" ? "Click to disable" : "ចុចដើម្បីបិទ") : (lang === "en" ? "Click to enable" : "ចុចដើម្បីបើក")}
                                  >
                                    <span
                                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                        isBrandMarkActive ? "translate-x-4" : "translate-x-0"
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* 2.2 GUEST NAME BANNER RIBBON (ផ្ទៃខាងក្រោយឈ្មោះភ្ញៀវ) */}
                        {(() => {
                          const isGuestBannerActive = form.showGuestBanner !== false && form.guestNameBanner !== "" && form.guestNameBanner !== "none";
                          return (
                            <div className={`rounded-2xl border transition-all p-3.5 space-y-2 ${
                              isGuestBannerActive ? "border-zinc-800 bg-zinc-900/60" : "border-zinc-800/50 bg-zinc-950/40 opacity-80"
                            }`}>
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="h-10 w-12 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center p-1 shrink-0 overflow-hidden relative">
                                    {isGuestBannerActive ? (
                                      <img
                                        src={form.guestNameBanner || "/invitations/khmer-celestial/guest-name-banner1.webp"}
                                        alt="Banner"
                                        className="h-full w-full object-contain"
                                        onError={(e) => {
                                          e.target.style.display = "none";
                                        }}
                                      />
                                    ) : (
                                      <div className="flex flex-col items-center justify-center text-[9px] font-bold text-zinc-500">
                                      <span>{isEn ? "Off" : "បិទ"}</span>
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="block text-xs font-bold text-zinc-100 whitespace-nowrap">
                                        {isEn ? "Guest Ribbon Banner" : "បូទ្រឈ្មោះភ្ញៀវ (Guest Ribbon Banner)"}
                                      </span>
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${
                                        isGuestBannerActive
                                          ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                                          : "text-zinc-500 border-zinc-800 bg-zinc-900"
                                      }`}>
                                        {isGuestBannerActive ? (isEn ? "Enabled" : "កំពុងបើក") : (isEn ? "Disabled" : "បានបិទ")}
                                      </span>
                                    </div>
                                    <span className="block text-[10px] text-zinc-400">
                                      {isEn ? "Background for the guest name" : "ផ្ទៃខាងក្រោយសម្រាប់ឈ្មោះភ្ញៀវ"}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                  {isGuestBannerActive ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setForm((prev) => ({ ...prev, showGuestBanner: true, guestNameBanner: "/invitations/khmer-celestial/guest-name-banner1.webp" }))}
                                        className="text-[11px] font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-1 rounded-lg border border-amber-500/20 transition cursor-pointer"
                                      >
                                        + Ribbon Banner
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => guestBannerFileInputRef.current?.click()}
                                        className="flex items-center gap-1 text-[11px] font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded-lg border border-zinc-700 transition cursor-pointer"
                                      >
                                        <Upload className="h-3 w-3" />
                                        <span>Upload</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setForm((prev) => ({ ...prev, showGuestBanner: false, guestNameBanner: "" }))}
                                        className="flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-300 px-2 py-1 rounded-lg border border-rose-500/20 transition cursor-pointer"
                                        title={isEn ? "Disable guest ribbon" : "បិទមិនប្រើបូទ្រឈ្មោះ"}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        <span>{isEn ? "Off" : "បិទ"}</span>
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setForm((prev) => ({
                                        ...prev,
                                        showGuestBanner: true,
                                        guestNameBanner: "/invitations/khmer-celestial/guest-name-banner1.webp",
                                      }))}
                                      className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 rounded-lg border border-amber-500/30 transition cursor-pointer"
                                    >
                                      <Plus className="h-3 w-3" />
                                      <span>{isEn ? "Enable Banner" : "បើកប្រើ Banner"}</span>
                                    </button>
                                  )}

                                  {/* Toggle Switch */}
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isGuestBannerActive}
                                    onClick={() => {
                                      if (isGuestBannerActive) {
                                        setForm((prev) => ({ ...prev, showGuestBanner: false, guestNameBanner: "" }));
                                      } else {
                                        setForm((prev) => ({
                                          ...prev,
                                          showGuestBanner: true,
                                          guestNameBanner: prev.guestNameBanner || "/invitations/khmer-celestial/guest-name-banner1.webp",
                                        }));
                                      }
                                    }}
                                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                      isGuestBannerActive ? "bg-amber-500" : "bg-zinc-700"
                                    }`}
                                    title={isGuestBannerActive ? (isEn ? "Click to disable" : "ចុចដើម្បីបិទ") : (isEn ? "Click to enable" : "ចុចដើម្បីបើក")}
                                  >
                                    <span
                                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                        isGuestBannerActive ? "translate-x-4" : "translate-x-0"
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* 2.3 OPEN BUTTON GRAPHIC (ប៊ូតុងបើកសំបុត្រ) */}
                        {(() => {
                          const isOpenButtonActive = form.showOpenButton !== false && form.openButtonImage !== "" && form.openButtonImage !== "none";
                          return (
                            <div className={`rounded-2xl border transition-all p-3.5 space-y-2 ${
                              isOpenButtonActive ? "border-zinc-800 bg-zinc-900/60" : "border-zinc-800/50 bg-zinc-950/40 opacity-80"
                            }`}>
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="h-10 w-12 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center p-1 shrink-0 overflow-hidden relative">
                                    {isOpenButtonActive ? (
                                      <img
                                        src={form.openButtonImage || "/invitations/khmer-celestial/butto_invitation.webp"}
                                        alt="Button"
                                        className="h-full w-full object-contain"
                                        onError={(e) => {
                                          e.target.style.display = "none";
                                        }}
                                      />
                                    ) : (
                                      <div className="flex flex-col items-center justify-center text-[9px] font-bold text-zinc-500">
                                      <span>{isEn ? "Off" : "បិទ"}</span>
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="block text-xs font-bold text-zinc-100 whitespace-nowrap">
                                        {isEn ? "Open Button Graphic" : "ប៊ូតុងបើកមាស (Open Button Graphic)"}
                                      </span>
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${
                                        isOpenButtonActive
                                          ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                                          : "text-zinc-500 border-zinc-800 bg-zinc-900"
                                      }`}>
                                        {isOpenButtonActive ? (isEn ? "Enabled" : "កំពុងបើក") : (isEn ? "Disabled" : "បានបិទ")}
                                      </span>
                                    </div>
                                    <span className="block text-[10px] text-zinc-400">
                                      {isEn ? "Button to open the invitation" : "ប៊ូតុងចុចដើម្បីបើកសំបុត្រអញ្ជើញ"}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                  {isOpenButtonActive ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setForm((prev) => ({ ...prev, showOpenButton: true, openButtonImage: "/invitations/khmer-celestial/butto_invitation.webp" }))}
                                        className="text-[11px] font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-1 rounded-lg border border-amber-500/20 transition cursor-pointer"
                                      >
                                        + Gold Button
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openButtonFileInputRef.current?.click()}
                                        className="flex items-center gap-1 text-[11px] font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded-lg border border-zinc-700 transition cursor-pointer"
                                      >
                                        <Upload className="h-3 w-3" />
                                        <span>Upload</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setForm((prev) => ({ ...prev, showOpenButton: false, openButtonImage: "" }))}
                                        className="flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 hover:text-rose-300 px-2 py-1 rounded-lg border border-rose-500/20 transition cursor-pointer"
                                        title={isEn ? "Disable button graphic" : "បិទមិនប្រើប៊ូតុងក្រាហ្វិក"}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        <span>{isEn ? "Off" : "បិទ"}</span>
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setForm((prev) => ({
                                        ...prev,
                                        showOpenButton: true,
                                        openButtonImage: "/invitations/khmer-celestial/butto_invitation.webp",
                                      }))}
                                      className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 rounded-lg border border-amber-500/30 transition cursor-pointer"
                                    >
                                      <Plus className="h-3 w-3" />
                                      <span>{isEn ? "Enable Button" : "បើកប្រើ Button"}</span>
                                    </button>
                                  )}

                                  {/* Toggle Switch */}
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isOpenButtonActive}
                                    onClick={() => {
                                      if (isOpenButtonActive) {
                                        setForm((prev) => ({ ...prev, showOpenButton: false, openButtonImage: "" }));
                                      } else {
                                        setForm((prev) => ({
                                          ...prev,
                                          showOpenButton: true,
                                          openButtonImage: prev.openButtonImage || "/invitations/khmer-celestial/butto_invitation.webp",
                                        }));
                                      }
                                    }}
                                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                      isOpenButtonActive ? "bg-amber-500" : "bg-zinc-700"
                                    }`}
                                    title={isOpenButtonActive ? (isEn ? "Click to disable" : "ចុចដើម្បីបិទ") : (isEn ? "Click to enable" : "ចុចដើម្បីបើក")}
                                  >
                                    <span
                                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                        isOpenButtonActive ? "translate-x-4" : "translate-x-0"
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                      </div>
                    )}

                    {/* ============================================================== */}
                    {/* ============================================================== */}
                    {/* TAB 3: ✍️ អត្ថបទលើ COVER (COVER TEXTS) */}
                    {/* ============================================================== */}
                    {coverSubTab === "text" && (
                      <div className="space-y-3">
                        {/* 3.1 ឈ្មោះគូស្នេហ៍លើ COVER */}
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
                          <span className="block text-xs font-bold text-amber-400">
                              {isEn ? "Couple Names on Cover" : "💑 ឈ្មោះគូស្នេហ៍លើ Cover (Couple Names)"}
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">{isEn ? "Groom Name" : "ឈ្មោះកូនកំលោះ (Groom)"}</label>
                              <input
                                type="text"
                                value={form.groomName || ""}
                                onChange={(e) => setField("groomName", e.target.value)}
                                placeholder={isEn ? "e.g. Vireak" : "ឧ. លោក វីរៈ"}
                                className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500 font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">{isEn ? "Bride Name" : "ឈ្មោះកូនក្រមុំ (Bride)"}</label>
                              <input
                                type="text"
                                value={form.brideName || ""}
                                onChange={(e) => setField("brideName", e.target.value)}
                                placeholder={isEn ? "e.g. Somaly" : "ឧ. កញ្ញា សុម៉ាលី"}
                                className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500 font-bold"
                              />
                            </div>
                          </div>
                        </div>

                        {/* 3.2 កាលបរិច្ឆេទ & ម៉ោងលើ COVER */}
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
                          <span className="block text-xs font-bold text-amber-400">
                              {isEn ? "Date & Time" : "📅 កាលបរិច្ឆេទ & ម៉ោង (Date & Time)"}
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">{isEn ? "Wedding Date" : "ថ្ងៃមង្គលការ (Date)"}</label>
                              <DatePicker
                                value={form.weddingDate}
                                onChange={(dateVal, isoVal) => {
                                  setField("weddingDate", dateVal);
                                  if (isoVal) setField("targetDate", isoVal);
                                }}
                                placeholder={isEn ? "Choose wedding date" : "ជ្រើសរើសថ្ងៃមង្គលការ"}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">{isEn ? "Event Time" : "ម៉ោងកម្មវិធី (Time)"}</label>
                              <TimePicker
                                value={form.weddingTime}
                                onChange={(timeVal) => setField("weddingTime", timeVal)}
                                placeholder={isEn ? "Choose time" : "ជ្រើសរើសម៉ោង"}
                              />
                            </div>
                          </div>
                        </div>

                        {/* 3.3 ស្លាកភ្ញៀវ & ឈ្មោះសាកល្បង */}
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
                          <span className="block text-xs font-bold text-amber-400">
                              {isEn ? "Guest Card Info" : "✉️ ស្លាកអញ្ជើញភ្ញៀវ (Guest Card Info)"}
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">{isEn ? "Guest Label" : "ពាក្យហៅភ្ញៀវ (Guest Label)"}</label>
                              <input
                                type="text"
                                value={form.guestLabel || ""}
                                onChange={(e) => setField("guestLabel", e.target.value)}
                                placeholder={isEn ? "To:" : "ជូនចំពោះ:"}
                                className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">{isEn ? "Preview Guest Name" : "ឈ្មោះភ្ញៀវតេស្ត (Preview Name)"}</label>
                              <input
                                type="text"
                                value={form.guestName || ""}
                                onChange={(e) => setField("guestName", e.target.value)}
                                placeholder={isEn ? "You and your family" : "លោកអ្នក និងក្រុមគ្រួសារ"}
                                className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500"
                              />
                            </div>
                          </div>
                        </div>

                        {/* 3.4 ពាក្យស្វាគមន៍ & ជូនពរ */}
                        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
                          <span className="block text-xs font-bold text-zinc-300">
                              {isEn ? "Greeting & Blessing" : "📝 ពាក្យស្វាគមន៍ & ជូនពរ"}
                          </span>
                          <div>
                            <label className="block text-[10px] text-zinc-400 mb-1">
                                {isEn ? "Subtitle / Greeting" : "ពាក្យស្វាគមន៍ (Subtitle / Greeting)"}
                            </label>
                            <input
                              type="text"
                              value={form.invitationSubtitle || ""}
                              onChange={(e) => setField("invitationSubtitle", e.target.value)}
                              placeholder={isEn ? "e.g. We warmly invite you..." : "ឧ. យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ..."}
                              className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-100 outline-none focus:border-amber-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-zinc-400 mb-1">
                                {isEn ? "Formal Blessing Message" : "ពាក្យជូនពរផ្លូវការ (Formal Blessing Message)"}
                            </label>
                            <textarea
                              rows={2}
                              value={form.blessingMessage || ""}
                              onChange={(e) => setField("blessingMessage", e.target.value)}
                              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-xs text-zinc-100 outline-none focus:border-amber-500 leading-relaxed"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ============================================================== */}
                    {/* TAB 4: 🎵 ភ្លេងមង្គលការ (BACKGROUND WEDDING MUSIC) */}
                    {/* ============================================================== */}
                    {coverSubTab === "music" && (
                      <div className="space-y-4 animate-in fade-in">
                        {/* Hidden Audio File Input */}
                        <input
                          type="file"
                          ref={musicFileInputRef}
                          accept="audio/mp3, audio/mpeg, audio/m4a, audio/wav, audio/ogg"
                          className="hidden"
                          onChange={handleMusicFileUpload}
                        />

                        {/* Audio HTML element for admin preview */}
                        <audio
                          ref={audioPlayerRef}
                          src={form.bgMusicUrl || "/music/wedding-waiting-day.mp3"}
                          onEnded={() => setIsPlayingMusic(false)}
                          onError={() => setIsPlayingMusic(false)}
                        />

                        {/* Active Music Player Header Card */}
                        <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-zinc-900/80 to-zinc-950 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={toggleMusicPreview}
                                disabled={!form.bgMusicUrl}
                                className={`h-11 w-11 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-lg shrink-0 ${
                                  !form.bgMusicUrl
                                    ? "bg-zinc-800 text-zinc-600 cursor-not-allowed"
                                    : isPlayingMusic
                                    ? "bg-amber-500 text-black shadow-amber-500/30 ring-2 ring-amber-400"
                                    : "bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-black border border-amber-500/40"
                                }`}
                              title={isPlayingMusic ? (isEn ? "Pause" : "ផ្អាក (Pause)") : (isEn ? "Play" : "ចាក់ស្តាប់ (Play)")}
                              >
                                {isPlayingMusic ? (
                                  <Pause className="h-5 w-5 fill-current" />
                                ) : (
                                  <Play className="h-5 w-5 fill-current ml-0.5" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-zinc-100 flex items-center gap-2">
                              <span>{isPlayingMusic ? (isEn ? "Playing..." : "កំពុងចាក់ស្តាប់...") : (isEn ? "Current wedding music" : "បទភ្លេងមង្គលការបច្ចុប្បន្ន")}</span>
                                  {isPlayingMusic && (
                                    <span className="flex items-center gap-0.5 text-amber-400">
                                      <span className="w-1 h-3 bg-amber-400 rounded-full animate-pulse" />
                                      <span className="w-1 h-4 bg-amber-400 rounded-full animate-pulse delay-75" />
                                      <span className="w-1 h-2 bg-amber-400 rounded-full animate-pulse delay-150" />
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-zinc-400 truncate">
                                  {form.bgMusicUrl ? (
                                    MUSIC_PRESETS.find((p) => p.url === form.bgMusicUrl)?.title || form.bgMusicUrl
                                  ) : (
                          <span className="text-zinc-500 italic">{isEn ? "Music off (silent)" : "🔇 បានបិទភ្លេង (គ្មានសំឡេង)"}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => musicFileInputRef.current?.click()}
                                className="text-[11px] font-medium text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-800 px-3 py-1.5 rounded-lg border border-zinc-700/80 transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                              >
                                <Upload className="h-3.5 w-3.5 text-amber-400" />
                                <span>Upload</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Presets List */}
                        <div className="space-y-2">
                          <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                          {isEn ? "Wedding Music Presets" : "ជ្រើសរើសបទភ្លេងគំរូ (Wedding Music Presets)"}
                          </label>
                          <div className="space-y-1.5">
                            {MUSIC_PRESETS.map((track) => {
                              const isSelected = form.bgMusicUrl === track.url;
                              return (
                                <button
                                  key={track.id}
                                  type="button"
                                  onClick={() => handleSelectMusic(track.url)}
                                  className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                                    isSelected
                                      ? "border-amber-500/80 bg-amber-500/10 text-white ring-1 ring-amber-500/30"
                                      : "border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800/60 text-zinc-300"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div
                                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                                        isSelected ? "bg-amber-500 text-black font-bold" : "bg-zinc-800 text-zinc-400"
                                      }`}
                                    >
                                      <Music className="h-4 w-4" />
                                    </div>
                                    <div>
                                      <div className="text-xs font-bold leading-tight">{track.title}</div>
                                      <div className="text-[10px] text-zinc-400">{track.artist}</div>
                                    </div>
                                  </div>
                                  <span
                                    className={`text-[10px] px-2 py-0.5 rounded-md font-semibold shrink-0 ${
                                      isSelected ? "bg-amber-500 text-black font-bold" : "bg-zinc-800 text-zinc-400"
                                    }`}
                                  >
                                {isSelected ? (isEn ? "Selected" : "✓ ជ្រើសរើស") : track.tag}
                                  </span>
                                </button>
                              );
                            })}

                            {/* Mute / Silent Option */}
                            <button
                              type="button"
                              onClick={() => handleSelectMusic("")}
                              className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                                !form.bgMusicUrl
                                  ? "border-amber-500/80 bg-amber-500/10 text-white ring-1 ring-amber-500/30"
                                  : "border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800/60 text-zinc-400"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-lg bg-zinc-800 text-zinc-400 flex items-center justify-center shrink-0">
                                  <VolumeX className="h-4 w-4" />
                                </div>
                                <div>
                              <div className="text-xs font-bold leading-tight">{isEn ? "No background music" : "បិទសំឡេង (គ្មានភ្លេងកំដរ)"}</div>
                              <div className="text-[10px] text-zinc-500">{isEn ? "Open the invitation silently" : "បើកសំបុត្រដោយស្ងាត់ (Silent Mode)"}</div>
                                </div>
                              </div>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-md font-semibold shrink-0 ${
                                  !form.bgMusicUrl ? "bg-amber-500 text-black font-bold" : "bg-zinc-800 text-zinc-400"
                                }`}
                              >
                            {!form.bgMusicUrl ? (isEn ? "Muted" : "✓ បានបិទ") : "Mute"}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: COUPLE & PARENTS */}
            {activeTab === "couple" && (
              <div className="space-y-6 animate-in fade-in">
                {/* Groom Info */}
                <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 space-y-3">
                  <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                      <span>{isEn ? "Groom Details" : "🤵 ព័ត៌មានខាងកូនកំលោះ (Groom)"}</span>
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Khmer Name" : "ឈ្មោះខ្មែរ"}</label>
                      <input
                        type="text"
                        value={form.groomName}
                        onChange={(e) => setField("groomName", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Latin Name" : "ឈ្មោះឡាតាំង"}</label>
                      <input
                        type="text"
                        value={form.groomNameEn}
                        onChange={(e) => setField("groomNameEn", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Father Name" : "ឈ្មោះឪពុក"}</label>
                      <input
                        type="text"
                        value={form.groomFather}
                        onChange={(e) => setField("groomFather", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Mother Name" : "ឈ្មោះម្តាយ"}</label>
                      <input
                        type="text"
                        value={form.groomMother}
                        onChange={(e) => setField("groomMother", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Bride Info */}
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 space-y-3">
                  <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                      <span>{isEn ? "Bride Details" : "👰 ព័ត៌មានខាងកូនក្រមុំ (Bride)"}</span>
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Khmer Name" : "ឈ្មោះខ្មែរ"}</label>
                      <input
                        type="text"
                        value={form.brideName}
                        onChange={(e) => setField("brideName", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Latin Name" : "ឈ្មោះឡាតាំង"}</label>
                      <input
                        type="text"
                        value={form.brideNameEn}
                        onChange={(e) => setField("brideNameEn", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Father Name" : "ឈ្មោះឪពុក"}</label>
                      <input
                        type="text"
                        value={form.brideFather}
                        onChange={(e) => setField("brideFather", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">{isEn ? "Mother Name" : "ឈ្មោះម្តាយ"}</label>
                      <input
                        type="text"
                        value={form.brideMother}
                        onChange={(e) => setField("brideMother", e.target.value)}
                        className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: EVENTS & GALLERY (Schedule + Photos + Story) */}
            {activeTab === "events" && (
              <div className="space-y-6 animate-in fade-in">
                {/* Sub-tab Pill Switcher */}
                <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-1">
                  <button
                    type="button"
                    onClick={() => setEventsSubTab("schedule")}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      eventsSubTab === "schedule"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{isEn ? "Schedule" : "កាលវិភាគកម្មវិធី (Schedule)"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventsSubTab("gallery")}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      eventsSubTab === "gallery"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{isEn ? "Gallery & Story" : "វិចិត្រសាល & Story (Gallery)"}</span>
                  </button>
                </div>

                {eventsSubTab === "schedule" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white">
                        {lang === "en" ? "Ceremony Agenda" : "កាលវិភាគកម្មវិធី (Ceremony Agenda)"}
                      </h3>
                      <button
                        type="button"
                        onClick={handleAddScheduleItem}
                        className="flex items-center gap-1.5 rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{lang === "en" ? "Add Schedule Item" : "បន្ថែមកម្មវិធី"}</span>
                      </button>
                    </div>

                    {/* Display Format Switcher: Scroll Right (Horizontal) vs Scroll Down (Vertical) */}
                    <div className="flex items-center justify-between p-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 shadow-sm">
                      <div>
                        <span className="block text-xs font-bold text-zinc-200">
                          {lang === "en" ? "Schedule Display Style" : "ទម្រង់រត់កាលវិភាគ (Display Style)"}
                        </span>
                        <span className="block text-[11px] text-zinc-400 mt-0.5">
                          {form.scheduleLayout === "vertical"
                            ? (lang === "en" ? "Scroll Down (Vertical List)" : "រត់បញ្ឈរ (Scroll Down)")
                            : (lang === "en" ? "Scroll Right (Horizontal Carousel Cards)" : "រត់ផ្ដេក (Scroll Right / Swipe ទៅស្តាំ)")}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 shrink-0">
                        <button
                          type="button"
                          onClick={() => setField("scheduleLayout", "horizontal")}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                            form.scheduleLayout !== "vertical"
                              ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          <span>📱 {lang === "en" ? "Scroll Right" : "រត់ផ្ដេក (ស្តាំ)"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setField("scheduleLayout", "vertical")}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                            form.scheduleLayout === "vertical"
                              ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          <span>📜 {lang === "en" ? "Scroll Down" : "រត់បញ្ឈរ"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {form.schedule.map((item, index) => (
                        <div
                          key={`sched-${item.id || index}-${index}`}
                          className="flex items-start gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 transition hover:border-zinc-700"
                        >
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-xs font-bold text-amber-400">
                            {index + 1}
                          </div>
                          <div className="flex-1 grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">
                                {lang === "en" ? "Time" : "ម៉ោង (Time)"}
                              </label>
                              <TimePicker
                                value={item.time}
                                onChange={(timeVal) => handleUpdateScheduleItem(item.id, "time", timeVal)}
                                placeholder={isEn ? "Choose time" : "ជ្រើសរើសម៉ោង"}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-zinc-400 mb-1">
                                {lang === "en" ? "Title" : "ឈ្មោះកម្មវិធី (Title)"}
                              </label>
                              <input
                                type="text"
                                value={item.title}
                                onChange={(e) => handleUpdateScheduleItem(item.id, "title", e.target.value)}
                                className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200 outline-none focus:border-amber-500"
                              />
                            </div>
                            <div className="col-span-2">
                              <label className="block text-[10px] text-zinc-400 mb-1">
                                {lang === "en" ? "Description" : "ពិពណ៌នាសង្ខេប (Description)"}
                              </label>
                              <input
                                type="text"
                                value={item.desc}
                                onChange={(e) => handleUpdateScheduleItem(item.id, "desc", e.target.value)}
                                className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 text-xs text-zinc-200 outline-none focus:border-amber-500"
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteScheduleItem(item.id)}
                            className="p-1.5 text-zinc-500 hover:text-red-400 transition cursor-pointer"
                            title={lang === "en" ? "Delete" : "លុប"}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {eventsSubTab === "gallery" && (
                  <div className="space-y-6">
                    <TemplateGallerySection
                      galleryImages={form.galleryImages || []}
                      newGalleryUrl={newGalleryUrl}
                      onNewGalleryUrlChange={setNewGalleryUrl}
                      onAddGalleryImage={handleAddGalleryImage}
                      onUploadGalleryFiles={(files) => handleGalleryFileUpload({ target: { files } })}
                      onUpdateImage={(idx, val) => {
                        const newImages = [...form.galleryImages];
                        newImages[idx] = val;
                        setField("galleryImages", newImages);
                      }}
                      onRemoveImage={(idx) => {
                        const newImages = form.galleryImages.filter((_, i) => i !== idx);
                        setField("galleryImages", newImages);
                      }}
                      onMoveImage={(fromIdx, toIdx) => {
                        if (toIdx < 0 || toIdx >= form.galleryImages.length) return;
                        const newImages = [...form.galleryImages];
                        const [moved] = newImages.splice(fromIdx, 1);
                        newImages.splice(toIdx, 0, moved);
                        setField("galleryImages", newImages);
                      }}
                      lang={lang}
                    />

                    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Heart className="h-4 w-4 text-amber-500 fill-amber-500/20" />
                          <h3 className="text-sm font-bold text-white">
                            {lang === "en" ? "Love Story Timeline Intro" : "សាច់រឿងស្នេហា (Love Story Timeline Intro)"}
                          </h3>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {(form.storyText || "").length} {lang === "en" ? "chars" : "តួអក្សរ"}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">
                        {lang === "en"
                          ? "Share the heartfelt journey and romantic memories of bride & groom"
                          : "រៀបរាប់ដំណើរដើមទងនៃក្ដីស្រឡាញ់ និងការចងចាំដ៏មានន័យរបស់គូស្វាមីភរិយា"}
                      </p>
                      <textarea
                        rows={3}
                        value={form.storyText || ""}
                        onChange={(e) => setField("storyText", e.target.value)}
                        placeholder={isEn ? "From the first meeting to a lifetime together..." : "ពីការជួបគ្នាដំបូង រហូតដល់ថ្ងៃសន្យារួមដំណើរជីវិត..."}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 text-xs text-zinc-100 outline-none focus:border-amber-500 leading-relaxed shadow-inner transition-colors"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: VENUE & DRESS CODE (Location + Dress + Gift QR) */}
            {activeTab === "venue" && (
              <div className="space-y-6 animate-in fade-in">
                {/* Sub-tab Pill Switcher */}
                <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-1">
                  <button
                    type="button"
                    onClick={() => setVenueSubTab("map")}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      venueSubTab === "map"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{isEn ? "Venue & Map" : "ទីតាំងសាល & Google Map"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVenueSubTab("dress")}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      venueSubTab === "dress"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Shirt className="h-3.5 w-3.5" />
                    <span>{isEn ? "Dress & Gift QR" : "សម្លៀកបំពាក់ & QR ចងដៃ"}</span>
                  </button>
                </div>

                {venueSubTab === "map" && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        {isEn ? "Venue / Hall Name" : "ឈ្មោះសាលមង្គលការ (Venue / Hall Name)"}
                      </label>
                      <input
                        type="text"
                        value={form.venueName}
                        onChange={(e) => setField("venueName", e.target.value)}
                        placeholder={isEn ? "e.g. Sokha Hotel, Phnom Penh" : "ឧ. សណ្ឋាគារ សុខា ភ្នំពេញ"}
                        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        {isEn ? "Building / Room" : "អគារ / បន្ទប់ (Building / Room)"}
                      </label>
                      <input
                        type="text"
                        value={form.venueHall}
                        onChange={(e) => setField("venueHall", e.target.value)}
                        placeholder={isEn ? "Building A" : "អគារ A (Building A)"}
                        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        {isEn ? "Address" : "អាសយដ្ឋានលម្អិត (Address)"}
                      </label>
                      <input
                        type="text"
                        value={form.venueAddress}
                        onChange={(e) => setField("venueAddress", e.target.value)}
                        placeholder={isEn ? "e.g. Sothearos Boulevard, Tonle Bassac, Phnom Penh" : "ឧ. ផ្លូវសុធារស សង្កាត់ទន្លេបាសាក់ រាជធានីភ្នំពេញ"}
                        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        Link Google Maps URL
                      </label>
                      <input
                        type="text"
                        value={form.googleMapUrl}
                        onChange={(e) => setField("googleMapUrl", e.target.value)}
                        placeholder="https://maps.google.com/..."
                        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>
                )}

                {venueSubTab === "dress" && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-white mb-1">{isEn ? "Guest Dress Code" : "ពណ៌សម្លៀកបំពាក់ភ្ញៀវ (Dress Code)"}</h3>
                      <p className="text-xs text-zinc-400 mb-4">
                        {isEn ? "Set the colors and color names guests should wear." : "កំណត់ពណ៌ និងឈ្មោះពណ៌ដែលភ្ញៀវត្រូវស្លៀកពាក់ចូលរួម"}
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        {form.dressColors.map((color, idx) => (
                          <div
                            key={`dress-color-${color.hex || idx}-${idx}`}
                            className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-2"
                          >
                            <input
                              type="color"
                              value={color.hex}
                              onChange={(e) => {
                                const newColors = [...form.dressColors];
                                newColors[idx] = { ...newColors[idx], hex: e.target.value };
                                setField("dressColors", newColors);
                              }}
                              className="h-7 w-7 rounded-lg border-0 bg-transparent cursor-pointer"
                            />
                            <input
                              type="text"
                              value={color.name}
                              onChange={(e) => {
                                const newColors = [...form.dressColors];
                                newColors[idx] = { ...newColors[idx], name: e.target.value };
                                setField("dressColors", newColors);
                              }}
                              placeholder={isEn ? "Color name (e.g. Gold)" : "ឈ្មោះពណ៌ (ឧ. មាស)"}
                              className="w-full bg-transparent text-xs text-zinc-100 outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <hr className="border-zinc-800/80" />

                    <TemplateQrSection
                      qrGiftUrl={form.qrGiftUrl}
                      onQrChange={(val) => setField("qrGiftUrl", val)}
                      onUploadQr={(file) => handleQrFileUpload({ target: { files: [file] } })}
                      lang={lang}
                    />

                            <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                          {isEn ? "Bank Name" : "ឈ្មោះធនាគារ (Bank Name)"}
                        </label>
                        <input
                          type="text"
                          value={form.bankName || ""}
                          onChange={(e) => setField("bankName", e.target.value)}
                          placeholder="ABA Bank"
                          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                          {isEn ? "Account Number" : "លេខគណនី (Account Number)"}
                        </label>
                        <input
                          type="text"
                          value={form.bankAccountNumber || ""}
                          onChange={(e) => setField("bankAccountNumber", e.target.value)}
                          placeholder="000 123 456"
                          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        {isEn ? "Account Name" : "ឈ្មោះគណនីធនាគារ (Account Name)"}
                      </label>
                      <input
                        type="text"
                        value={form.bankAccountName}
                        onChange={(e) => setField("bankAccountName", e.target.value)}
                        placeholder="VANDA & SREYPICHOfficial"
                        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 uppercase"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: SETTINGS & CATALOG (Sections + Catalog) */}
            {activeTab === "settings" && (
              <div className="space-y-6 animate-in fade-in">
                {/* Sub-tab Pill Switcher */}
                <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsSubTab("sections");
                      handleSetGate(true);
                    }}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      settingsSubTab === "sections"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>{lang === "en" ? "Sections & Blocks" : "គ្រប់គ្រង Sections & Blocks"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsSubTab("catalog")}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      settingsSubTab === "catalog"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>{isEn ? "Catalog & Pricing" : "កំណត់ Catalog & តម្លៃ"}</span>
                  </button>
                </div>

                {settingsSubTab === "sections" && (
                  <div className="space-y-4">
                    <TemplateUnifiedSectionsManager
                      sections={unifiedSections}
                      onChange={setUnifiedSections}
                      selectedId={selectedSectionId}
                      onSelectSection={handleSelectSection}
                      onJumpToTab={(tabId, subTabId) => {
                        setActiveTab(tabId);
                        if (tabId === "events" && subTabId) setEventsSubTab(subTabId);
                        if (tabId === "venue" && subTabId) setVenueSubTab(subTabId);
                      }}
                      onResetDefault={() => {
                        const defaultUnified = buildUnifiedSections({
                          sectionOrder: DEFAULT_SECTIONS_LIST.map((s) => s.key),
                          enabledSections: DEFAULT_STUDIO_STATE.enabledSections,
                        });
                        setUnifiedSections(defaultUnified);
                        handleSetGate(true);
                        show(lang === "en" ? "Reset to default order ✓" : "បានកំណត់ទៅលំដាប់ដើមវិញ ✓");
                      }}
                      lang={lang}
                    />
                  </div>
                )}

                {settingsSubTab === "catalog" && (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="template-catalog-name" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        {lang === "en" ? "Template name" : "ឈ្មោះគំរូសំបុត្រអញ្ជើញ"} *
                      </label>
                      <input
                        id="template-catalog-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => setField("name", e.target.value)}
                        placeholder="Royal Khmer Wedding Studio 2026"
                        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="template-catalog-category" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                          {lang === "en" ? "Category" : "ប្រភេទ"}
                        </label>
                        <select
                          id="template-catalog-category"
                          value={form.category}
                          onChange={(e) => setField("category", e.target.value)}
                          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 cursor-pointer"
                        >
                          <option value="TRADITIONAL">{lang === "en" ? "Traditional" : "ប្រពៃណីខ្មែរ"}</option>
                          <option value="LUXURY">{lang === "en" ? "Luxury" : "ប្រណិតរាជវាំង"}</option>
                          <option value="MODERN">{lang === "en" ? "Modern" : "សម័យទំនើប"}</option>
                          <option value="FLORAL">{lang === "en" ? "Floral" : "ផ្កាស្រស់"}</option>
                          <option value="MINIMALIST">{lang === "en" ? "Minimalist" : "សាមញ្ញ"}</option>
                          <option value="OTHER">{lang === "en" ? "Other" : "ផ្សេងៗ"}</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="template-catalog-status" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                          {lang === "en" ? "Status" : "ស្ថានភាព"}
                        </label>
                        <select
                          id="template-catalog-status"
                          value={form.status}
                          onChange={(e) => setField("status", e.target.value)}
                          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 cursor-pointer"
                        >
                          <option value="ACTIVE">{lang === "en" ? "Active" : "ផ្សព្វផ្សាយ"}</option>
                          <option value="INACTIVE">{lang === "en" ? "Inactive" : "ព្រាងទុក"}</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="template-catalog-tier" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                          {lang === "en" ? "Pricing tier" : "កម្រិតសេវាកម្ម"}
                        </label>
                        <select
                          id="template-catalog-tier"
                          value={form.premium ? "true" : "false"}
                          onChange={(e) => setField("premium", e.target.value === "true")}
                          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 cursor-pointer"
                        >
                          <option value="false">{lang === "en" ? "Free" : "ឥតគិតថ្លៃ"}</option>
                          <option value="true">{lang === "en" ? "Premium" : "បង់ប្រាក់"}</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="template-catalog-price" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                          {lang === "en" ? "Price (USD)" : "តម្លៃ (USD)"}
                        </label>
                        <input
                          id="template-catalog-price"
                          type="number"
                          step="0.01"
                          value={form.price}
                          onChange={(e) => setField("price", e.target.value)}
                          placeholder="0.00"
                          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="template-catalog-thumbnail" className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        {lang === "en" ? "Thumbnail URL" : "តំណរូបភាពគំរូ"}
                      </label>
                      <input
                        id="template-catalog-thumbnail"
                        type="text"
                        value={form.thumbnailUrl}
                        onChange={(e) => setField("thumbnailUrl", e.target.value)}
                        placeholder="https://..."
                        className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        <StudioPanelResize value={leftWidthPercent} min={minPanelPercent} max={maxPanelPercent}
          onChange={setLeftWidthPercent} workspaceRef={workspaceRef} onDraggingChange={setIsDraggingDivider} english={lang === 'en'} />

        <main id="template-studio-preview" className="studio-preview-panel">
          <div className="studio-preview-toolbar">
            <div className="studio-device-switch" role="group" aria-label={lang === "en" ? "Preview device" : "ឧបករណ៍មើលជាមុន"}>
              {[
                { id: "mobile", icon: Smartphone, label: lang === "en" ? "Phone" : "ទូរស័ព្ទ" },
                { id: "tablet", icon: Tablet, label: lang === "en" ? "Tablet" : "ថេប្លេត" },
                { id: "desktop", icon: Monitor, label: lang === "en" ? "Desktop" : "កុំព្យូទ័រ" },
              ].map(({ id, icon: Icon, label }) => (
                <button key={id} type="button" aria-pressed={deviceView === id} onClick={() => setDeviceView(id)}>
                  <Icon size={15} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <div className="studio-gate-switch" role="group" aria-label={lang === "en" ? "Invitation preview state" : "ស្ថានភាពមើលសំបុត្រជាមុន"}>
              <button type="button" aria-pressed={!previewGateOpen} onClick={() => handleSetGate(false)}>
                <Layers size={15} aria-hidden="true" />
                <span>{lang === "en" ? "Cover" : "ស្រោមសំបុត្រ"}</span>
              </button>
              <button type="button" aria-pressed={previewGateOpen} onClick={() => handleSetGate(true)}>
                <Eye size={15} aria-hidden="true" />
                <span>{lang === "en" ? "Invitation" : "សំបុត្រអញ្ជើញ"}</span>
              </button>
            </div>
          </div>

          <StudioPreviewFrame device={deviceView} style={{
            '--primary-color': form.primaryColor,
            '--secondary-color': form.secondaryColor,
          }}>
            <div className="studio-preview-content">
              <iframe
                key={form.code || form.presetId || "template-preview"}
                ref={iframeRef}
                allow="clipboard-write; clipboard-read; autoplay"
                src={buildPreviewUrl(userTemplateUrl(`${
                  form.code ||
                  (form.presetId === "GOLDEN_RESIDENCE"
                    ? "housewarming-golden-residence"
                    : form.presetId === "KHMER_CELESTIAL"
                    ? "khmer-celestial"
                    : form.presetId === "KHMER_GOLDEN" || form.presetId === "CHAMPAGNE"
                    ? "cover-khmer-golden-wedding"
                    : form.presetId === "ROYAL_KHMER" || form.presetId === "RUBY_RED"
                    ? "khmer-celestial"
                    : form.presetId === "EMERALD_GREEN"
                    ? "emerald-canva-luxe-wedding"
                    : "the-digital-yes-wedding")
                }?embed=demo`), previewSession)}
                className={`w-full h-full border-0 bg-zinc-950 ${
                  isDraggingDivider ? "pointer-events-none" : ""
                }`}
                title="Live User Template Preview"
                onLoad={() => {
                  synchronizeLoadedPreview();
                  if (previewGateOpen && iframeRef.current?.contentWindow) {
                    try {
                      sendPreview(
                        {
                          type: "TOGGLE_GATE",
                          open: true,
                          isOpen: true,
                        }
                      );
                    } catch {
                      // The preview can navigate away while the synchronization event is sent.
                    }
                  }
                }}
              />
            </div>
          </StudioPreviewFrame>
        </main>
      </div>

      {/* ============================================================== */}
      {/* CUSTOM FONT MODAL (GOOGLE FONTS & LOCAL FILE UPLOAD) */}
      {/* ============================================================== */}
      {showFontModal && (
        <AdminDialog
          label={lang === 'en' ? 'Add Custom Font' : 'បន្ថែមពុម្ពអក្សរផ្ទាល់ខ្លួន'}
          className="studio-font-dialog"
          returnFocusRef={fontDialogTriggerRef}
          onClose={() => setShowFontModal(false)}
        >
          <div className="p-6 space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Type className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">{lang === 'en' ? 'Add Custom Font' : 'បន្ថែមពុម្ពអក្សរផ្ទាល់ខ្លួន'}</h2>
                  <p className="text-[11px] text-zinc-400">{isEn ? 'Use Google Fonts or upload a font file' : 'ប្រើ Google Font ឬ Upload file .ttf / .woff2'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFontModal(false)}
                aria-label={t('common.close', 'Close')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Sub-tab Pills */}
            <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setFontModalTab("google")}
                aria-pressed={fontModalTab === 'google'}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  fontModalTab === "google"
                    ? "bg-amber-500 text-black font-bold shadow-sm"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Google Fonts</span>
              </button>
              <button
                type="button"
                onClick={() => setFontModalTab("file")}
                aria-pressed={fontModalTab === 'file'}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  fontModalTab === "file"
                    ? "bg-amber-500 text-black font-bold shadow-sm"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isEn ? 'Upload File Font' : 'ផ្ទុកឯកសារពុម្ពអក្សរ'}</span>
              </button>
            </div>

            {/* Category Selector: Khmer vs Latin */}
            <div>
              <p className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {isEn ? 'Font Target' : 'ប្រភេទ Font (Font Target)'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewFontCategory("khmer")}
                  aria-pressed={newFontCategory === 'khmer'}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2 ${
                    newFontCategory === "khmer"
                      ? "border-amber-500 bg-amber-500/10 text-amber-300 font-bold"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <span>{isEn ? 'Khmer' : '🇰🇭 អក្សរខ្មែរ (Khmer)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewFontCategory("latin")}
                  aria-pressed={newFontCategory === 'latin'}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2 ${
                    newFontCategory === "latin"
                      ? "border-amber-500 bg-amber-500/10 text-amber-300 font-bold"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700"
                  }`}
                >
                  <span>{isEn ? 'Latin' : '🔤 អក្សរឡាតាំង (Latin)'}</span>
                </button>
              </div>
            </div>

            {/* TAB 1: Google Font Mode */}
            {fontModalTab === "google" && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="studio-google-font-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    {isEn ? 'Google Font Family Name' : 'ឈ្មោះ Google Font (Family Name)'}
                  </label>
                  <input
                    id="studio-google-font-name"
                    type="text"
                    value={newFontName}
                    onChange={(e) => {
                      setNewFontName(e.target.value);
                      if (e.target.value.trim()) {
                        ensureGoogleFontLoaded(e.target.value.trim());
                      }
                    }}
                    placeholder={
                      newFontCategory === "khmer"
                        ? (isEn ? "e.g. Odor Mean Chey, Koh Santepheap, Kdam Thmor Pro..." : "ឧ. Odor Mean Chey, Koh Santepheap, Kdam Thmor Pro...")
                        : "e.g. MonteCarlo, Italianno, Parisienne, Marck Script..."
                    }
                    className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                  />
                </div>

                {/* Popular Suggestions Chips */}
                <div>
                  <span className="block text-[10px] font-semibold text-zinc-400 mb-1.5">
                    {isEn ? 'Popular fonts — choose one to preview' : '💡 ពុម្ពអក្សរពេញនិយម (ចុចដើម្បីជ្រើសរើសភ្លាមៗ)៖'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_GOOGLE_FONTS_SUGGESTIONS
                      .filter((s) => s.category === newFontCategory)
                      .map((s) => (
                        <button
                          key={s.name}
                          type="button"
                          onClick={() => {
                            setNewFontName(s.name);
                            ensureGoogleFontLoaded(s.name);
                          }}
                          className={`text-[11px] px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                            newFontName === s.name
                              ? "border-amber-500 bg-amber-500/20 text-amber-300 font-bold"
                              : "border-zinc-800 bg-zinc-900 hover:border-zinc-700 text-zinc-300"
                          }`}
                        >
                          {s.name}
                        </button>
                      ))}
                  </div>
                </div>

                {/* Live Preview Box */}
                {newFontName.trim() && (
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-center space-y-1">
                    <span className="text-[10px] font-mono text-amber-400">{isEn ? 'Live Preview:' : 'មើលជាមុន:'}</span>
                    <div
                      className="text-base text-zinc-100 py-1"
                      style={{ fontFamily: `"${newFontName.trim()}", sans-serif` }}
                    >
                      {newFontCategory === "khmer" ? "នី បញ្ញា & កត់ ស្រីផ្កាយ ២០២៦" : "Nha & SreyPkay Wedding Invitation 2026"}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleAddGoogleFont()}
                  disabled={!newFontName.trim()}
                  className="btn-primary w-full h-10 rounded-xl disabled:opacity-50 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isEn ? '+ Add & Apply This Google Font' : 'បន្ថែម និងប្រើពុម្ពអក្សរនេះ'}</span>
                </button>
              </div>
            )}

            {/* TAB 2: File Upload Mode */}
            {fontModalTab === "file" && (
              <div className="space-y-3.5">
                <input
                  type="file"
                  ref={fontFileInputRef}
                  accept=".ttf,.otf,.woff,.woff2"
                  className="hidden"
                  onChange={handleUploadFontFile}
                />

                <div>
                  <label htmlFor="studio-upload-font-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    {isEn ? 'Font Family Name' : 'ឈ្មោះ Font (Font Family Name)'}
                  </label>
                  <input
                    id="studio-upload-font-name"
                    type="text"
                    value={newFontName}
                    onChange={(e) => setNewFontName(e.target.value)}
                    placeholder={isEn ? 'e.g. My Royal Wedding Font' : 'ឧ. My Royal Wedding Font'}
                    className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 outline-none focus:border-amber-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => fontFileInputRef.current?.click()}
                  className="w-full rounded-2xl border-2 border-dashed border-zinc-800 hover:border-amber-500/50 bg-zinc-900/50 hover:bg-amber-500/5 p-6 text-center transition cursor-pointer space-y-2"
                >
                  <Upload className="h-7 w-7 text-amber-500 mx-auto" />
                  <div>
                    <span className="text-xs font-bold text-zinc-200">
                      {isEn ? 'Choose a font file' : 'ចុចដើម្បីជ្រើសរើស file Font'}
                    </span>
                    <p className="text-[10px] text-zinc-400 mt-0.5">
                      {isEn ? 'Supported files: .ttf, .otf, .woff, .woff2' : 'គាំទ្រប្រភេទ file: .ttf, .otf, .woff, .woff2'}
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </AdminDialog>
      )}

      <Toast toast={toast} onClose={clear} />
    </div>
  );
}
