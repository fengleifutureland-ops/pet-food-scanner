import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  PawPrint,
  Camera,
  Home,
  BarChart3,
  Plus,
  Minus,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  Dog,
  Cat,
  Package,
  Utensils,
  Flame,
  Egg,
  Wheat,
  Droplet,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Pencil,
  Download,
  RotateCcw,
  Copy,
  Check,
  Users,
  Scale,
  Settings2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from "recharts";

// ---------- Design tokens ----------
const C = {
  bg: "#FFF6EE",
  paper: "#FFFFFF",
  cream: "#FFF8F2",
  border: "#F3D9C8",
  ink: "#3D2B25",
  inkSoft: "#8A6A5C",
  inkFaint: "#CDB3A6",
  forest: "#E07A4A",
  forestDark: "#E06A62",
  forestGrad1: "#FF9A7A",
  amber: "#FFB24A",
  amberSoft: "#FFE7C2",
  coral: "#FF8A78",
  danger: "#E25B52",
  dangerSoft: "#FFD8D3",
  caution: "#D4922E",
  cautionSoft: "#FBE6C2",
  safe: "#6FA56A",
  safeSoft: "#E7F3DC",
  chipBlue: "#C47AA8",
  chipBlueSoft: "#F8E4F0",
};
const FONT_DISPLAY = "'Fredoka', 'Noto Sans SC', sans-serif";
const FONT_BODY = "'Noto Sans SC', sans-serif";

// ---------- helpers ----------
function isoDate(d) {
  return d.toISOString().slice(0, 10);
}
function todayStr() {
  return isoDate(new Date());
}
function shiftDate(daysBack) {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  return isoDate(d);
}
function dayLabel(iso) {
  const d = new Date(iso + "T00:00:00");
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
const WEEKDAY = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
function friendlyDate(iso) {
  if (iso === todayStr()) return "今天";
  if (iso === shiftDate(1)) return "昨天";
  const d = new Date(iso + "T00:00:00");
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAY[d.getDay()]}`;
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

const SPECIES_META = {
  dog: { label: "狗狗", Icon: Dog, supportsGoal: true },
  cat: { label: "猫咪", Icon: Cat, supportsGoal: true },
};
function speciesMeta(species) {
  return SPECIES_META[species] || SPECIES_META.dog;
}

const ACTIVITY_FACTORS = {
  low: { label: "偏低活动 · 老年/减重期", factor: 1.2 },
  normal: { label: "正常活动 · 健康成年", factor: 1.6 },
  high: { label: "高活动 · 幼年/工作犬", factor: 2.4 },
};

function getCurrentWeight(pet) {
  if (!pet) return 0;
  const wIns = pet.weighIns || [];
  if (wIns.length === 0) return Number(pet.weight) || 0;
  const sorted = [...wIns].sort((a, b) => (a.date < b.date ? -1 : 1));
  return Number(sorted[sorted.length - 1].weight) || 0;
}
function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatReadableBackup(pets, logs, exportedAt = new Date()) {
  const d = exportedAt instanceof Date ? exportedAt : new Date(exportedAt);
  const time = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  const lines = ["萌宠时光 · 我的数据备份", `导出时间：${time}`, ""];

  if (!pets.length) {
    lines.push("还没有宠物档案，也没有饮食记录。");
    return lines.join("\n");
  }

  lines.push(`宠物档案：${pets.length} 只`);
  pets.forEach((p, i) => {
    const n = logs.filter((l) => l.petId === p.id).length;
    const w = getCurrentWeight(p);
    const bits = [`${i + 1}. ${p.name}（${speciesMeta(p.species).label}）`];
    if (p.breed) bits.push(p.breed);
    if (w) bits.push(`${w} kg`);
    bits.push(`饮食 ${n} 条`);
    lines.push(bits.join(" · "));
  });

  lines.push("", `饮食记录一共 ${logs.length} 条`);
  const recent = [...logs].sort((a, b) => (String(a.date) < String(b.date) ? 1 : -1)).slice(0, 12);
  if (recent.length) {
    lines.push("最近记录：");
    recent.forEach((l) => {
      const pet = pets.find((p) => p.id === l.petId);
      const kcal = Math.round(Number(l.totalCalories) || 0);
      const grams = Number(l.grams) || 0;
      lines.push(`${l.date || ""}  ${pet?.name || ""}  ${l.foodName || "食物"}  ${grams}g  ${kcal}kcal`);
    });
  }

  lines.push("", "这些数据只存在你当前使用的手机或浏览器里。");
  return lines.join("\n");
}

function downloadTextFile(filename, text, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

function goalSupported(pet) {
  return !!pet && speciesMeta(pet.species).supportsGoal;
}
function calcDailyGoal(pet) {
  if (!goalSupported(pet)) return 0;
  const w = getCurrentWeight(pet);
  if (!w) return 0;
  const rer = 70 * Math.pow(w, 0.75);
  const factor = ACTIVITY_FACTORS[pet.activity]?.factor || 1.6;
  return Math.round(rer * factor);
}

const DANGER_META = {
  safe: { label: "对宠物友好", color: C.safe, bg: C.safeSoft, Icon: CheckCircle2 },
  caution: { label: "适量注意", color: C.caution, bg: C.cautionSoft, Icon: AlertTriangle },
  danger: { label: "对宠物有害", color: C.danger, bg: C.dangerSoft, Icon: ShieldAlert },
};

const TOXIC_FOODS = [
  { name: "巧克力 / 可可", note: "含可可碱，可致心律失常、抽搐，严重可致命" },
  { name: "葡萄 / 葡萄干", note: "少量即可引发急性肾衰竭，机制尚不明确" },
  { name: "洋葱 / 大蒜 / 韭菜", note: "破坏红细胞，可致溶血性贫血" },
  { name: "木糖醇", note: "常见于无糖口香糖，可致低血糖、肝衰竭" },
  { name: "牛油果", note: "含persin，可致呕吐腹泻，鸟类/兔子更危险" },
  { name: "夏威夷果等坚果", note: "可致无力、呕吐、体温升高" },
  { name: "酒精 / 生面团", note: "生面团在胃中发酵产生酒精和气体，十分危险" },
  { name: "咖啡因", note: "咖啡、茶、能量饮料，可致心跳过速、震颤" },
  { name: "煮熟的骨头", note: "易碎裂，可能划伤或堵塞消化道" },
  { name: "高盐/高脂人类食物", note: "加重肾脏负担，可能诱发胰腺炎" },
];

const ARTICLE_LIBRARY = [
  {
    id: "article-1",
    title: "幼犬/幼猫怎么吃才更稳？",
    tag: "营养基础",
    intro: "从胃口、主食比例到每周体重变化，掌握 3 个关键点，能让营养更稳定。",
    body: "少量少量喂养更稳妥：新宠先用 1-2 周观察胃口和便便，再逐步调整主食比例。热量不宜突增，建议按体重与活动量估算目标，再用体重曲线校准。每日记录很重要，体重波动是最可靠的反馈信号。",
  },
  {
    id: "article-2",
    title: "碗中食物拍照识别的 4 个小技巧",
    tag: "AI 识别",
    intro: "尽量让碗处于图片中心，背景保持单一，识别率会明显提升。",
    body: "拍摄时尽量让碗与背景对比明显；避免将桌布、手、玩具和其他食物混进同一视角。用自然光并避免逆光，保持镜头垂直俯拍效果最好。若是混食，可以先把拍摄区域裁到中心，再让 AI 聚焦食物主体。",
  },
  {
    id: "article-3",
    title: "宠物食物过敏的早期信号",
    tag: "健康警示",
    intro: "皮肤瘙痒、反复呕吐或腹泻可能是食物过敏的表现，及时观察很重要。",
    body: "若连续数天出现皮肤红斑、抓挠或消化不良，应暂停新引入的食物，并记录时间与症状。必要时咨询兽医进行饮食排查或更换低敏处方食。",
  },
  {
    id: "article-4",
    title: "如何把人类食物安全地转为宠物餐",
    tag: "饮食指南",
    intro: "并非所有人类食物都能直接给宠物吃，掌握替代与份量很关键。",
    body: "去盐、去调料、少油是基本原则；肉类应彻底煮熟并去骨；避免洋葱、葡萄、巧克力等明确禁食名单。可将熟肉与富含纤维的南瓜泥、适量米饭混合成均衡配方。",
  },
  {
    id: "article-5",
    title: "训练与奖励：零食的使用时机与份量",
    tag: "行为训练",
    intro: "把握奖励频率与每次份量，避免把零食当作主食。",
    body: "训练时使用低热量、高吸引力的小份食物，每次不超过日总热量的 5%。将奖励计入日常摄入可以避免体重管理失控。",
  },
];

const FOOD_LIBRARY = [
  { name: "鸡肉泥", kcal: 120, protein: 21, fat: 3, carb: 1, note: "高蛋白、低脂，适合换粮或补充餐" },
  { name: "牛肉颗粒", kcal: 180, protein: 22, fat: 8, carb: 0, note: "适量可作高蛋白加餐" },
  { name: "白饭", kcal: 130, protein: 2, fat: 0.3, carb: 28, note: "适合少量搭配，别当主食过量" },
  { name: "鸡蛋", kcal: 155, protein: 13, fat: 11, carb: 1, note: "优质蛋白，适量可作为零食或辅食" },
  { name: "南瓜泥", kcal: 40, protein: 1, fat: 0.1, carb: 9, note: "易消化，适合补水和增加饱腹感" },
  { name: "无糖酸奶", kcal: 60, protein: 4, fat: 1, carb: 3, note: "选择无糖无添加剂更安全" },
  { name: "三文鱼丁", kcal: 208, protein: 20, fat: 13, carb: 0, note: "富含 Omega-3，适量有助皮毛健康（注意无骨）" },
  { name: "甘薯泥", kcal: 85, protein: 1.6, fat: 0.1, carb: 20, note: "高纤维、低脂，适合调理肠道" },
  { name: "鸡肝小块", kcal: 165, protein: 20, fat: 6, carb: 2, note: "营养丰富但不能过量，避免维生素 A 过量" },
  { name: "无盐坚果碎（极少）", kcal: 600, protein: 20, fat: 55, carb: 20, note: "大多数坚果不适合宠物，仅极少量且需去皮去盐" },
];

const MEAL_PLAN_LIBRARY = [
  { id: "protein", title: "高蛋白轻食", subtitle: "鸡肉 + 南瓜 + 鸡蛋", kcal: "约 350 kcal", color: C.forestDark },
  { id: "lowfat", title: "低脂消化", subtitle: "白饭 + 南瓜泥 + 低脂酸奶", kcal: "约 300 kcal", color: C.caution },
  { id: "energy", title: "高能日", subtitle: "牛肉颗粒 + 鸡蛋 + 白饭", kcal: "约 480 kcal", color: C.forest },
];

const RECIPE_LIBRARY = [
  { id: "recipe-1", title: "鸡肉南瓜碗", tags: ["high-protein", "easy-digest", "mild"], kcal: 360, desc: "鸡肉泥 + 南瓜泥 + 少量白饭，适合日常摄入稳妥。", badge: "轻食" },
  { id: "recipe-2", title: "牛肉米饭碗", tags: ["energy", "high-protein"], kcal: 470, desc: "牛肉颗粒搭配米饭，适合活动量高的宠物。", badge: "高能" },
  { id: "recipe-3", title: "低脂酸奶杯", tags: ["low-fat", "low-sugar"], kcal: 210, desc: "无糖酸奶搭配南瓜泥，适合补水和加餐。", badge: "低脂" },
  { id: "recipe-4", title: "海鲜清淡碗", tags: ["mild", "easy-digest", "low-fat"], kcal: 300, desc: "清淡海鲜搭配蒸熟米饭，适合胃口不太好的日子。", badge: "清淡" },
  { id: "recipe-5", title: "三文鱼甘薯碗", tags: ["mild", "omega-3"], kcal: 420, desc: "烤熟三文鱼丁搭配甘薯泥和少量蒸饭，对皮毛保健友好。", badge: "海鲜" },
  { id: "recipe-6", title: "鸡肝蔬菜拌碗", tags: ["treat", "nutrient-dense"], kcal: 330, desc: "少量鸡肝与熟蔬菜拌匀，作为奖励或营养补充。", badge: "奖励" },
];

const NUTRITION_FILTERS = [
  { label: "低脂", value: "low-fat" },
  { label: "高蛋白", value: "high-protein" },
  { label: "易消化", value: "easy-digest" },
  { label: "低糖", value: "low-sugar" },
  { label: "口味清淡", value: "mild" },
  { label: "高能量", value: "energy" },
];

const POPULAR_MEAL_KITS = [
  { name: "鸡肉南瓜碗", tag: "轻食", kcal: 360, note: "适合日常修复" },
  { name: "牛肉米饭碗", tag: "高能", kcal: 470, note: "适合活动量高" },
  { name: "蛋白酸奶杯", tag: "低脂", kcal: 210, note: "适合补水加餐" },
  { name: "海鲜米粉碗", tag: "清淡", kcal: 300, note: "适合闷热天气" },
  { name: "三文鱼甘薯碗", tag: "皮毛", kcal: 420, note: "有助改善毛质与光泽" },
  { name: "鸡肝小食盘", tag: "奖励", kcal: 330, note: "适合训练时的小奖励（少量）" },
];

const COMMON_BOWL_FOODS = [
  { name: "鸡肉饭", keywords: ["鸡肉", "鸡", "饭", "米饭"], kcal: 180 },
  { name: "牛肉饭", keywords: ["牛肉", "牛", "饭", "米饭"], kcal: 200 },
  { name: "海鲜饭", keywords: ["海鲜", "虾", "蟹", "鱼", "饭"], kcal: 170 },
  { name: "鸡蛋面", keywords: ["鸡蛋", "面", "面条", " noodles"], kcal: 220 },
  { name: "南瓜泥", keywords: ["南瓜", "pumpkin"], kcal: 40 },
  { name: "鸡肉泥", keywords: ["鸡肉泥", "肉泥", "鸡肉"], kcal: 120 },
  { name: "狗粮", keywords: ["狗粮", "宠物粮", "dry food", "kibble"], kcal: 330 },
  { name: "猫粮", keywords: ["猫粮", "cat food", "dry food"], kcal: 320 },
  { name: "酸奶", keywords: ["酸奶", "yogurt", " yogurt "], kcal: 60 },
  { name: "泡软粮", keywords: ["湿粮", "泡软", "wet food", "罐头"], kcal: 140 },
  { name: "三文鱼饭", keywords: ["三文鱼", "鱼", "饭"], kcal: 200 },
  { name: "甘薯鸡肉碗", keywords: ["甘薯", "鸡肉", "饭"], kcal: 220 },
  { name: "鸡肝小碗", keywords: ["鸡肝", "肝", "小食"], kcal: 165 },
];

function guessCommonBowlFood(text) {
  const normalized = (text || "").toLowerCase();
  let best = null;
  for (const item of COMMON_BOWL_FOODS) {
    const matches = item.keywords.filter((word) => normalized.includes(word.toLowerCase())).length;
    if (matches > 0) {
      const score = matches * 10 + (normalized.includes(item.name.toLowerCase()) ? 5 : 0);
      if (!best || score > best.score) best = { ...item, score };
    }
  }
  return best ? { name: best.name, calories_per_100g: best.kcal, protein_per_100g: 12, fat_per_100g: 6, carb_per_100g: 15, suggested_portion_g: 90, danger_level: "safe", species_warning: "", tip: "若是混合餐，建议按主食/主蛋白分开计量。" } : null;
}

function makeThumbnail(dataUrl, size = 140) {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, size / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.62));
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    } catch (e) {
      resolve(null);
    }
  });
}

// ---------- style atoms ----------
function CuteDog({ size = 92 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="28" cy="40" rx="16" ry="26" fill="#E39B63" transform="rotate(-18 28 40)" />
      <ellipse cx="92" cy="40" rx="16" ry="26" fill="#E39B63" transform="rotate(18 92 40)" />
      <circle cx="60" cy="66" r="36" fill="#F6C48E" />
      <ellipse cx="60" cy="80" rx="18" ry="13" fill="#FFE9C8" />
      <ellipse cx="60" cy="75" rx="7" ry="5" fill="#3D2B25" />
      <path d="M56 80 Q60 86 64 80" stroke="#3D2B25" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="62" r="5.2" fill="#3D2B25" />
      <circle cx="74" cy="62" r="5.2" fill="#3D2B25" />
      <circle cx="47.6" cy="60.6" r="1.7" fill="#fff" />
      <circle cx="75.6" cy="60.6" r="1.7" fill="#fff" />
      <ellipse cx="38" cy="74" rx="7" ry="4" fill="#F3A39A" opacity="0.75" />
      <ellipse cx="82" cy="74" rx="7" ry="4" fill="#F3A39A" opacity="0.75" />
    </svg>
  );
}
function CuteCat({ size = 92 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M22 52 L32 18 L52 42 Z" fill="#F0B27A" />
      <path d="M98 52 L88 18 L68 42 Z" fill="#F0B27A" />
      <path d="M28 46 L34 26 L48 42 Z" fill="#FFD6C4" />
      <path d="M92 46 L86 26 L72 42 Z" fill="#FFD6C4" />
      <circle cx="60" cy="68" r="34" fill="#F7C89A" />
      <ellipse cx="60" cy="80" rx="14" ry="10" fill="#FFE6CC" />
      <ellipse cx="60" cy="76" rx="5" ry="4" fill="#3D2B25" />
      <path d="M56 81 Q60 86 64 81" stroke="#3D2B25" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="46" cy="64" rx="5.4" ry="6.2" fill="#3D2B25" />
      <ellipse cx="74" cy="64" rx="5.4" ry="6.2" fill="#3D2B25" />
      <circle cx="47.5" cy="62.2" r="1.6" fill="#fff" />
      <circle cx="75.5" cy="62.2" r="1.6" fill="#fff" />
      <path d="M18 72 H42 M18 78 H40 M78 72 H102 M80 78 H102" stroke="#C98968" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="38" cy="76" rx="6" ry="3.5" fill="#F3A39A" opacity="0.8" />
      <ellipse cx="82" cy="76" rx="6" ry="3.5" fill="#F3A39A" opacity="0.8" />
    </svg>
  );
}
function primaryBtnStyle(extra = {}) {
  return {
    background: `linear-gradient(135deg, ${C.forestGrad1}, ${C.forestDark})`,
    color: "#FFF8F2",
    border: "none",
    borderRadius: 16,
    padding: "13px 20px",
    fontSize: 15,
    fontWeight: 700,
    fontFamily: FONT_BODY,
    cursor: "pointer",
    boxShadow: "0 10px 20px rgba(224,106,98,0.28)",
    ...extra,
  };
}
function secondaryBtnStyle(extra = {}) {
  return {
    background: "#fff",
    color: C.forestDark,
    border: `1.5px solid ${C.forestDark}`,
    borderRadius: 12,
    padding: "10px 18px",
    fontSize: 14,
    fontWeight: 700,
    fontFamily: FONT_BODY,
    cursor: "pointer",
    ...extra,
  };
}
function dangerBtnStyle(extra = {}) {
  return {
    background: "#fff",
    color: C.danger,
    border: `1.5px solid ${C.dangerSoft}`,
    borderRadius: 12,
    padding: "10px 18px",
    fontSize: 13,
    fontWeight: 700,
    fontFamily: FONT_BODY,
    cursor: "pointer",
    ...extra,
  };
}
function inputStyle() {
  return {
    width: "100%",
    boxSizing: "border-box",
    border: `1.5px solid ${C.border}`,
    borderRadius: 14,
    padding: "12px 14px",
    fontSize: 14,
    fontFamily: FONT_BODY,
    color: C.ink,
    background: "#fff",
    outline: "none",
  };
}
function cardStyle(extra = {}) {
  return {
    background: C.paper,
    border: `1px solid ${C.border}`,
    borderRadius: 22,
    boxShadow: "0 10px 28px rgba(224, 122, 74, 0.08)",
    ...extra,
  };
}
function PawBullet() {
  return (
    <span
      style={{
        display: "inline-flex",
        width: 6,
        height: 6,
        borderRadius: "50%",
        background: C.amber,
        marginRight: 8,
        marginTop: 6,
        flexShrink: 0,
      }}
    />
  );
}
function AppStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;700&display=swap');
      @keyframes spin { to { transform: rotate(360deg); } }
      @keyframes pha-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
      @keyframes pha-fade { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
      @keyframes pha-pulse {
        0%, 100% { transform: translateY(-16px) scale(1); }
        50% { transform: translateY(-20px) scale(1.06); }
      }
      .pha-spin { animation: spin 1s linear infinite; }
      .pha-float { animation: pha-float 3s ease-in-out infinite; display: inline-flex; }
      .pha-fade { animation: pha-fade 0.5s ease both; }
      .pha-pulse { animation: pha-pulse 2.2s ease-in-out infinite; }
      .pha-scroll::-webkit-scrollbar { display: none; }
    `}</style>
  );
}
function EmptyState({ title, body, cta, onCta }) {
  return (
    <div style={{ textAlign: "center", padding: "36px 18px 28px", color: C.inkSoft }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
        <div className="pha-float"><CuteCat size={78} /></div>
      </div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 22, color: C.ink, marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 13.5, lineHeight: 1.7, marginBottom: 18 }}>{body}</div>
      {cta && (
        <button onClick={onCta} style={primaryBtnStyle()}>
          {cta}
        </button>
      )}
    </div>
  );
}

// ================= MAIN APP =================
export default function MengChongApp() {
  const [tab, setTab] = useState("home");
  const [pets, setPets] = useState([]);
  const [activePetId, setActivePetId] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState("");
  const [dayOffset, setDayOffset] = useState(0);

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanImage, setScanImage] = useState(null);
  const [portion, setPortion] = useState(0);
  const fileInputRef = useRef(null);
  const [isBowl, setIsBowl] = useState(false);
  const [favoriteFoods, setFavoriteFoods] = useState([]);
  const [recentFoods, setRecentFoods] = useState([]);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualCal, setManualCal] = useState("");
  const [manualGrams, setManualGrams] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  };

  // ---- load & migrate ----
  useEffect(() => {
    (async () => {
      let loadedPets = [];
      try {
        const p = await window.storage.get("pets");
        if (p && p.value) loadedPets = JSON.parse(p.value);
      } catch (e) {
        loadedPets = [];
      }
      // migrate legacy single-pet profile if present and no pets yet
      if (loadedPets.length === 0) {
        try {
          const legacy = await window.storage.get("pet-profile");
          if (legacy && legacy.value) {
            const lp = JSON.parse(legacy.value);
            const newPet = {
              id: uid(),
              name: lp.name || "我的宠物",
              species: lp.species || "dog",
              breed: lp.breed || "",
              activity: lp.activity || "normal",
              createdAt: Date.now(),
              weighIns: lp.weight ? [{ id: uid(), date: todayStr(), weight: Number(lp.weight) }] : [],
            };
            loadedPets = [newPet];
            await window.storage.set("pets", JSON.stringify(loadedPets));
          }
        } catch (e) {
          /* no legacy data */
        }
      }
      setPets(loadedPets);

      let active = null;
      try {
        const a = await window.storage.get("active-pet");
        if (a && a.value) active = JSON.parse(a.value);
      } catch (e) {
        active = null;
      }
      if (!active || !loadedPets.find((p) => p.id === active)) {
        active = loadedPets[0]?.id || null;
      }
      setActivePetId(active);
      if (loadedPets.length === 0) setTab("manage");

      let loadedLogs = [];
      try {
        const l = await window.storage.get("food-logs");
        if (l && l.value) loadedLogs = JSON.parse(l.value);
      } catch (e) {
        loadedLogs = [];
      }
      // backward-compat: attach petId to legacy logs without one
      if (loadedPets.length > 0) {
        loadedLogs = loadedLogs.map((l) => (l.petId ? l : { ...l, petId: loadedPets[0].id }));
      }
      setLogs(loadedLogs);

      let loadedFavorites = [];
      try {
        const fav = await window.storage.get("favorites");
        if (fav && fav.value) loadedFavorites = JSON.parse(fav.value);
      } catch (e) {
        loadedFavorites = [];
      }
      setFavoriteFoods(loadedFavorites);

      let loadedRecent = [];
      try {
        const recent = await window.storage.get("recent-foods");
        if (recent && recent.value) loadedRecent = JSON.parse(recent.value);
      } catch (e) {
        loadedRecent = [];
      }
      setRecentFoods(loadedRecent);
      setLoaded(true);
    })();
  }, []);

  const persistFavorites = async (next) => {
    setFavoriteFoods(next);
    try {
      await window.storage.set("favorites", JSON.stringify(next));
    } catch (e) {
      console.error("保存收藏失败", e);
    }
  };
  const persistRecentFoods = async (next) => {
    setRecentFoods(next);
    try {
      await window.storage.set("recent-foods", JSON.stringify(next));
    } catch (e) {
      console.error("保存最近识别失败", e);
    }
  };
  const toggleFavorite = async (food) => {
    if (!food || !food.name) return;
    const next = favoriteFoods.some((item) => item.name === food.name)
      ? favoriteFoods.filter((item) => item.name !== food.name)
      : [{ id: uid(), name: food.name, calories: food.calories || 0, note: food.note || "" }, ...favoriteFoods].slice(0, 12);
    await persistFavorites(next);
  };
  const removeFavorite = async (name) => {
    await persistFavorites(favoriteFoods.filter((item) => item.name !== name));
  };
  const recordRecentFood = async (foodName) => {
    if (!foodName) return;
    const next = [{ id: uid(), name: foodName, at: Date.now() }, ...recentFoods.filter((item) => item.name !== foodName)].slice(0, 8);
    await persistRecentFoods(next);
  };

  const persistPets = async (next) => {
    setPets(next);
    try {
      await window.storage.set("pets", JSON.stringify(next));
    } catch (e) {
      console.error("保存宠物失败", e);
    }
  };
  const persistLogs = async (next) => {
    setLogs(next);
    try {
      await window.storage.set("food-logs", JSON.stringify(next));
    } catch (e) {
      console.error("保存记录失败", e);
    }
  };
  const switchActivePet = async (id) => {
    setActivePetId(id);
    setDayOffset(0);
    try {
      await window.storage.set("active-pet", JSON.stringify(id));
    } catch (e) {
      /* ignore */
    }
  };

  const savePet = async (petData, isNew, initialWeight) => {
    if (isNew) {
      const newPet = {
        id: uid(),
        name: petData.name,
        species: petData.species,
        breed: petData.breed || "",
        activity: petData.activity,
        createdAt: Date.now(),
        weighIns: initialWeight ? [{ id: uid(), date: todayStr(), weight: Number(initialWeight) }] : [],
      };
      const next = [...pets, newPet];
      await persistPets(next);
      await switchActivePet(newPet.id);
      showToast(`欢迎 ${newPet.name} 回家`);
      setTab("home");
      return newPet.id;
    } else {
      const next = pets.map((p) => (p.id === petData.id ? { ...p, ...petData } : p));
      await persistPets(next);
      showToast("已保存修改");
      return petData.id;
    }
  };
  const deletePet = async (id) => {
    const next = pets.filter((p) => p.id !== id);
    await persistPets(next);
    const nextLogs = logs.filter((l) => l.petId !== id);
    await persistLogs(nextLogs);
    if (activePetId === id) {
      await switchActivePet(next[0]?.id || null);
    }
    showToast("已删除该宠物档案");
  };
  const addWeighIn = async (petId, weight) => {
    const next = pets.map((p) =>
      p.id === petId
        ? { ...p, weighIns: [...(p.weighIns || []), { id: uid(), date: todayStr(), weight: Number(weight) }] }
        : p
    );
    await persistPets(next);
    showToast("体重已记录");
  };
  const deleteWeighIn = async (petId, weighId) => {
    const next = pets.map((p) =>
      p.id === petId ? { ...p, weighIns: (p.weighIns || []).filter((w) => w.id !== weighId) } : p
    );
    await persistPets(next);
  };

  const activePet = pets.find((p) => p.id === activePetId) || null;
  const dailyGoal = calcDailyGoal(activePet);
  const selectedDate = shiftDate(dayOffset);
  const petLogs = logs.filter((l) => l.petId === activePetId);
  const dayLogs = petLogs.filter((l) => l.date === selectedDate);
  const dayTotal = dayLogs.reduce((s, l) => s + l.totalCalories, 0);
  const dayProtein = dayLogs.reduce((s, l) => s + (l.protein || 0), 0);
  const dayFat = dayLogs.reduce((s, l) => s + (l.fat || 0), 0);
  const dayCarb = dayLogs.reduce((s, l) => s + (l.carb || 0), 0);
  const pct = dailyGoal ? Math.min(1, dayTotal / dailyGoal) : 0;

  const addLog = async (entry) => {
    const next = [{ id: uid(), petId: activePetId, date: selectedDate, timestamp: Date.now(), ...entry }, ...logs];
    await persistLogs(next);
  };
  const removeLog = async (id) => {
    await persistLogs(logs.filter((l) => l.id !== id));
  };
  const editLogGrams = async (id, grams) => {
    const next = logs.map((l) => {
      if (l.id !== id) return l;
      const ratio = grams / 100;
      return {
        ...l,
        grams,
        totalCalories: Math.round((l.caloriesPer100g || 0) * ratio),
        protein: Math.round((l.proteinPer100g || 0) * ratio * 10) / 10,
        fat: Math.round((l.fatPer100g || 0) * ratio * 10) / 10,
        carb: Math.round((l.carbPer100g || 0) * ratio * 10) / 10,
      };
    });
    await persistLogs(next);
  };

  const resetPhotoInputs = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const loadHtmlImage = (src, timeoutMs = 15000) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      const timer = setTimeout(() => {
        img.onload = img.onerror = null;
        reject(new Error("照片加载超时，请再拍一张清晰一点的试试。"));
      }, timeoutMs);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        reject(new Error("照片无法打开"));
      };
      img.src = src;
    });

  const canvasToJpeg = (source, maxDim, quality) => {
    const srcW = source.width;
    const srcH = source.height;
    if (!srcW || !srcH) throw new Error("照片尺寸异常，请再拍一次。");
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(srcW * scale));
    canvas.height = Math.max(1, Math.round(srcH * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("图片处理失败，请换一张照片试试。");
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("照片读取失败，请再拍一次。"));
      reader.readAsDataURL(file);
    });

  const snapshotPhotoFile = async (file) => {
    if (!file || file.size < 32) {
      throw new Error("没有读到照片，请对准食物再拍一次。");
    }
    const type = file.type && file.type !== "application/octet-stream" ? file.type : "image/jpeg";
    try {
      const buffer = await file.arrayBuffer();
      if (!buffer || buffer.byteLength < 32) {
        throw new Error("empty");
      }
      return new Blob([buffer], { type });
    } catch (e) {
      const sliced = file.slice(0, file.size, type);
      if (!sliced || sliced.size < 32) {
        throw new Error("没有读到照片，请对准食物再拍一次。");
      }
      return sliced;
    }
  };

  const normalizeImage = async (file, maxDim = 1200) => {
    const inWeChat = typeof navigator !== "undefined" && /MicroMessenger/i.test(navigator.userAgent);
    const dim = inWeChat ? Math.min(maxDim, 960) : maxDim;
    const quality = inWeChat ? 0.7 : 0.78;
    const blob = file instanceof Blob ? file : await snapshotPhotoFile(file);
    if (!blob || blob.size < 32) {
      throw new Error("没有读到照片，请对准食物再拍一次。");
    }

    try {
      if (typeof createImageBitmap === "function") {
        const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
        try {
          return canvasToJpeg(bitmap, dim, quality);
        } finally {
          if (typeof bitmap.close === "function") bitmap.close();
        }
      }
    } catch (e) {
      /* WeChat / iPhone camera often needs FileReader instead */
    }

    try {
      const dataUrl = await readFileAsDataUrl(blob);
      const img = await loadHtmlImage(dataUrl);
      return canvasToJpeg(img, dim, quality);
    } catch (e) {
      const url = URL.createObjectURL(blob);
      try {
        const img = await loadHtmlImage(url);
        return canvasToJpeg(img, dim, quality);
      } catch (err) {
        throw new Error("这张现场照片打不开，请再拍一次，或先保存到相册后再选。");
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  };

  const preprocessBowl = (dataUrl, cropRatio = 0.75, outDim = 1280) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.width;
          const h = img.height;
          const min = Math.min(w, h);
          const crop = Math.round(min * cropRatio);
          const sx = Math.round((w - crop) / 2);
          const sy = Math.round((h - crop) / 2);
          const canvas = document.createElement("canvas");
          canvas.width = outDim;
          canvas.height = outDim;
          const ctx = canvas.getContext("2d");
          // draw cropped center and resize to outDim
          ctx.drawImage(img, sx, sy, crop, crop, 0, 0, outDim, outDim);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject(new Error("图片预处理失败。"));
      img.src = dataUrl;
    });

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    let photoBlob;
    try {
      photoBlob = await snapshotPhotoFile(file);
    } catch (imgErr) {
      setScanError(imgErr.message || "没有读到照片，请对准食物再拍一次。");
      resetPhotoInputs();
      return;
    }
    setScanError("");
    setScanResult(null);
    setScanning(true);

    let dataUrl;
    try {
      dataUrl = await normalizeImage(photoBlob);
    } catch (imgErr) {
      setScanError(imgErr.message);
      setScanning(false);
      resetPhotoInputs();
      return;
    }

    try {
      // If user indicates this is a bowl photo, crop center to focus bowl
      if (isBowl) {
        try {
          dataUrl = await preprocessBowl(dataUrl, 0.75, 960);
        } catch (e) {
          console.warn("bowl preprocess failed", e);
        }
      }
      setScanImage(dataUrl);
      const base64 = dataUrl.split(",")[1];
      const speciesLabel = speciesMeta(activePet?.species).label;
      const prompt = `你是宠物营养助手。这张照片里的食物可能是没有拆封的零食/包装食品，也可能是食物本身。${
        isBowl ? "这是碗中的食物，请重点分析中心区域，校准每份估算并尽量估计每份克数。" : ""
      }如果是包装食品，请仔细阅读包装上的文字、品牌、图案来判断具体是什么产品，并据此估算营养信息，不要仅因为看不到食物本体就判定为无法识别。只返回一个 JSON 对象，不要包含任何 markdown 代码块标记或多余文字，严格匹配以下结构：\n{"food_name": "中文食物名称（尽量具体，如品牌+产品名）", "calories_per_100g": 数字, "protein_per_100g": 数字, "fat_per_100g": 数字, "carb_per_100g": 数字, "suggested_portion_g": 数字, "danger_level": "safe" 或 "caution" 或 "danger", "species_warning": "中文说明，如果对狗和猫都安全则为空字符串，否则说明对${speciesLabel}等宠物的风险", "tip": "一句简短的中文喂养建议"}\n只有在照片模糊、拍摄角度问题或完全看不清任何文字和图案、真正无法判断时，才将 food_name 设为 "无法识别"，danger_level 设为 "caution"。请特别留意巧克力、葡萄/葡萄干、洋葱、大蒜、木糖醇、牛油果、坚果（尤其夏威夷果）、酒精、咖啡因、生/熟骨头、高盐高脂人类食物、以及人类零食中常见的调味料和添加剂对宠物的潜在风险。`;

      const apiBase = import.meta.env.VITE_API_BASE || "https://meng-chong-shi-guang.vercel.app";
      const response = await fetch(`${apiBase}/api/analyze-food`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64, mediaType: "image/jpeg", prompt }),
      });
      if (!response.ok) {
        let detail = "";
        try {
          const errJson = await response.json();
          detail = errJson?.error || "";
        } catch (e) {
          /* response body wasn't JSON */
        }
        throw new Error(`识别请求失败（状态码 ${response.status}）${detail ? "：" + detail : ""}`);
      }
      const parsed = await response.json();
      const fallback = guessCommonBowlFood(parsed?.food_name || "") || guessCommonBowlFood(prompt);
      const normalized = {
        ...parsed,
        food_name: parsed?.food_name && parsed.food_name !== "无法识别" ? parsed.food_name : (fallback?.name || parsed?.food_name || "无法识别"),
        calories_per_100g: Number(parsed?.calories_per_100g) || Number(fallback?.calories_per_100g) || 0,
        protein_per_100g: Number(parsed?.protein_per_100g) || Number(fallback?.protein_per_100g) || 0,
        fat_per_100g: Number(parsed?.fat_per_100g) || Number(fallback?.fat_per_100g) || 0,
        carb_per_100g: Number(parsed?.carb_per_100g) || Number(fallback?.carb_per_100g) || 0,
        suggested_portion_g: Number(parsed?.suggested_portion_g) || Number(fallback?.suggested_portion_g) || 50,
        danger_level: parsed?.danger_level || fallback?.danger_level || "caution",
        species_warning: parsed?.species_warning || fallback?.species_warning || "",
        tip: parsed?.tip || fallback?.tip || "如情况不明显，可通过手动补录确认。",
      };
      setScanResult(normalized);
      setPortion(Number(normalized.suggested_portion_g) || 50);
    } catch (err) {
      console.error(err);
      const msg = err?.message || "";
      if (msg.startsWith("识别请求失败")) setScanError(msg);
      else if (msg.includes("Failed to fetch") || msg.includes("NetworkError") || msg.includes("fetch")) {
        setScanError("连不上识别服务，请检查网络后重试。也可以先手动添加食物。");
      } else setScanError("识别失败，可以重试，或直接手动添加食物信息。");
    } finally {
      setScanning(false);
      resetPhotoInputs();
    }
  };

  const confirmScanLog = async () => {
    if (!scanResult || !activePetId) return;
    const grams = Number(portion) || 0;
    const ratio = grams / 100;
    const thumb = scanImage ? await makeThumbnail(scanImage) : null;
    await addLog({
      foodName: scanResult.food_name,
      caloriesPer100g: scanResult.calories_per_100g || 0,
      proteinPer100g: scanResult.protein_per_100g || 0,
      fatPer100g: scanResult.fat_per_100g || 0,
      carbPer100g: scanResult.carb_per_100g || 0,
      grams,
      totalCalories: Math.round((scanResult.calories_per_100g || 0) * ratio),
      protein: Math.round((scanResult.protein_per_100g || 0) * ratio * 10) / 10,
      fat: Math.round((scanResult.fat_per_100g || 0) * ratio * 10) / 10,
      carb: Math.round((scanResult.carb_per_100g || 0) * ratio * 10) / 10,
      dangerLevel: scanResult.danger_level,
      speciesWarning: scanResult.species_warning,
      tip: scanResult.tip,
      source: "scan",
      photo: thumb,
    });
    await recordRecentFood(scanResult.food_name);
    setScanResult(null);
    setScanImage(null);
    setPortion(0);
    showToast("已记录到今日饮食");
    setDayOffset(0);
    setTab("home");
  };

  const submitManual = async () => {
    if (!manualName || !manualCal || !manualGrams || !activePetId) {
      showToast("请填写完整信息");
      return;
    }
    const totalCalories = Math.round((Number(manualCal) / 100) * Number(manualGrams));
    await addLog({
      foodName: manualName,
      caloriesPer100g: Number(manualCal),
      proteinPer100g: 0,
      fatPer100g: 0,
      carbPer100g: 0,
      grams: Number(manualGrams),
      totalCalories,
      protein: 0,
      fat: 0,
      carb: 0,
      dangerLevel: "safe",
      speciesWarning: "",
      tip: "",
      source: "manual",
      photo: null,
    });
    setManualName("");
    setManualCal("");
    setManualGrams("");
    setManualOpen(false);
    showToast("已记录到今日饮食");
    setDayOffset(0);
    setTab("home");
  };

  const chartData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const iso = shiftDate(i);
      const total = petLogs.filter((l) => l.date === iso).reduce((s, l) => s + l.totalCalories, 0);
      days.push({ date: iso, label: dayLabel(iso), kcal: total });
    }
    return days;
  }, [petLogs, activePetId]);
  const weekAvg = Math.round(chartData.reduce((s, d) => s + d.kcal, 0) / 7) || 0;
  const overDays = chartData.filter((d) => dailyGoal && d.kcal > dailyGoal).length;
  const flagged = petLogs.filter((l) => l.dangerLevel && l.dangerLevel !== "safe").slice(0, 6);
  const weekLogs = petLogs.filter((l) => chartData.some((d) => d.date === l.date));
  const safeScore = weekLogs.length
    ? Math.round((weekLogs.filter((l) => l.dangerLevel === "safe" || !l.dangerLevel).length / weekLogs.length) * 100)
    : 100;

  const getBackup = () => {
    const exportedAt = new Date();
    return {
      json: JSON.stringify({ pets, logs, exportedAt: exportedAt.toISOString() }, null, 2),
      text: formatReadableBackup(pets, logs, exportedAt),
      petCount: pets.length,
      logCount: logs.length,
    };
  };
  const resetAllData = async () => {
    await persistPets([]);
    await persistLogs([]);
    setActivePetId(null);
    try {
      await window.storage.delete("active-pet");
    } catch (e) {
      /* ignore */
    }
    try {
      await window.storage.delete("pet-profile");
    } catch (e) {
      /* ignore, may not exist */
    }
    setTab("manage");
    showToast("已清空全部数据");
  };

  if (!loaded) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: FONT_BODY, color: C.ink, background: C.cream }}>
        <AppStyles />
        <div className="pha-float"><CuteDog size={104} /></div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 26, marginTop: 6 }}>萌宠时光</div>
        <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 6 }}>正在把小窝收拾好…</div>
      </div>
    );
  }

  const firstRun = pets.length === 0;

  return (
    <div
      style={{
        background: C.cream,
        minHeight: "100vh",
        fontFamily: FONT_BODY,
        color: C.ink,
        maxWidth: 430,
        margin: "0 auto",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <AppStyles />

      {!firstRun && (
      <div style={{ padding: "22px 20px 18px", background: "linear-gradient(165deg, #FFE7D2 0%, #FFD0BE 52%, #FFC2B4 100%)", color: C.ink }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 52, height: 52, borderRadius: 18, background: "rgba(255,255,255,0.72)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
              {activePet?.species === "cat" ? <CuteCat size={46} /> : <CuteDog size={46} />}
            </div>
            <div>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, fontWeight: 600, lineHeight: 1.15 }}>
                {activePet ? `${activePet.name} 的小食堂` : "萌宠时光"}
              </div>
              <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 3 }}>拍一拍，就知道这顿吃得安不安心</div>
            </div>
          </div>
          <div
            style={{
              display: "flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.7)",
              borderRadius: 20, padding: "6px 10px 6px 8px", fontSize: 11.5, fontWeight: 700, color: C.forestDark,
            }}
          >
            <Sparkles size={13} /> AI
          </div>
        </div>

        <div className="pha-scroll" style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
          {pets.map((p) => (
            <button
              key={p.id}
              onClick={() => switchActivePet(p.id)}
              style={{
                display: "flex", alignItems: "center", gap: 5, flexShrink: 0, cursor: "pointer",
                border: "none", borderRadius: 20, padding: "6px 12px 6px 8px",
                background: p.id === activePetId ? "#fff" : "rgba(255,255,255,0.38)",
                color: C.ink,
                boxShadow: p.id === activePetId ? "0 6px 14px rgba(224,122,74,0.16)" : "none",
              }}
            >
              {p.species === "cat" ? <CuteCat size={22} /> : <CuteDog size={22} />}
              <span style={{ fontSize: 12, fontWeight: 700 }}>{p.name}</span>
            </button>
          ))}
          <button
            onClick={() => setTab("manage")}
            style={{
              display: "flex", alignItems: "center", gap: 4, flexShrink: 0, cursor: "pointer",
              border: `1px dashed ${C.forestDark}`, borderRadius: 20, padding: "6px 12px",
              background: "transparent", color: C.forestDark,
            }}
          >
            <Plus size={13} /> <span style={{ fontSize: 12 }}>加一只</span>
          </button>
        </div>
      </div>
      )}

      {/* content */}
      <div style={{ padding: firstRun ? "18px 18px 32px" : "16px 18px 110px" }}>
        {tab === "home" && (
          <HomeTab
            pet={activePet}
            dailyGoal={dailyGoal}
            dayTotal={dayTotal}
            dayProtein={dayProtein}
            dayFat={dayFat}
            dayCarb={dayCarb}
            pct={pct}
            dayLogs={dayLogs}
            selectedDate={selectedDate}
            dayOffset={dayOffset}
            setDayOffset={setDayOffset}
            onRemove={removeLog}
            onEditGrams={editLogGrams}
            onGoScan={() => setTab("scan")}
            onGoManage={() => setTab("manage")}
            favoriteFoods={favoriteFoods}
            recentFoods={recentFoods}
            onToggleFavorite={toggleFavorite}
            onRemoveFavorite={removeFavorite}
          />
        )}
        {tab === "scan" && (
          <ScanTab
            pet={activePet}
            scanning={scanning}
            scanError={scanError}
            scanResult={scanResult}
            scanImage={scanImage}
            portion={portion}
            setPortion={setPortion}
            isBowl={isBowl}
            setIsBowl={setIsBowl}
            fileInputRef={fileInputRef}
            handleFile={handleFile}
            confirmScanLog={confirmScanLog}
            resetScan={() => {
              setScanResult(null);
              setScanImage(null);
              setScanError("");
            }}
            manualOpen={manualOpen}
            setManualOpen={setManualOpen}
            manualName={manualName}
            setManualName={setManualName}
            manualCal={manualCal}
            setManualCal={setManualCal}
            manualGrams={manualGrams}
            setManualGrams={setManualGrams}
            submitManual={submitManual}
          />
        )}
        {tab === "report" && (
          <ReportTab pet={activePet} chartData={chartData} dailyGoal={dailyGoal} weekAvg={weekAvg} overDays={overDays} flagged={flagged} safeScore={safeScore} />
        )}
        {tab === "manage" && (
          <ManageTab
            pets={pets}
            activePetId={activePetId}
            onSelect={switchActivePet}
            onSave={savePet}
            onDelete={deletePet}
            onAddWeighIn={addWeighIn}
            onDeleteWeighIn={deleteWeighIn}
            getBackup={getBackup}
            resetAllData={resetAllData}
          />
        )}
      </div>

      {!firstRun && (
      <div style={{ position: "sticky", bottom: 0, background: "rgba(255,248,242,0.94)", borderTop: `1px solid ${C.border}`, display: "flex", alignItems: "center", padding: "8px 6px 10px", backdropFilter: "blur(10px)" }}>
        <NavItem active={tab === "home"} onClick={() => setTab("home")} icon={Home} label="首页" />
        <NavItem active={tab === "report"} onClick={() => setTab("report")} icon={BarChart3} label="报告" />
        <div style={{ width: 74, flexShrink: 0, display: "flex", justifyContent: "center" }}>
          <button
            onClick={() => setTab("scan")}
            className="pha-pulse"
            style={{
              width: 58, height: 58, borderRadius: "50%", border: "none",
              cursor: "pointer",
              background: `linear-gradient(135deg, ${C.amber}, ${C.coral})`,
              display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
              boxShadow: "0 10px 22px rgba(255,138,120,0.45)",
            }}
          >
            <Camera size={23} />
          </button>
        </div>
        <NavItem active={tab === "manage"} onClick={() => setTab("manage")} icon={Users} label="宠物" />
      </div>
      )}

      {toast && (
        <div
          style={{
            position: "absolute", bottom: 76, left: "50%", transform: "translateX(-50%)",
            background: C.forestDark, color: "#fff", padding: "8px 16px", borderRadius: 20,
            fontSize: 12.5, whiteSpace: "nowrap", boxShadow: "0 6px 16px rgba(0,0,0,0.2)", zIndex: 10,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function NavItem({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "6px 0",
        background: "none", border: "none", cursor: "pointer", color: active ? C.forestDark : C.inkFaint,
      }}
    >
      <Icon size={19} strokeWidth={active ? 2.4 : 1.8} />
      <span style={{ fontSize: 10.5, fontWeight: active ? 700 : 500 }}>{label}</span>
    </button>
  );
}
function MacroPill({ icon: Icon, value, unit, label, color, bg }) {
  return (
    <div style={{ flex: 1, background: bg, borderRadius: 12, padding: "10px 8px", display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
      <Icon size={15} color={color} />
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 14.5, color: C.ink, lineHeight: 1 }}>
        {value}
        <span style={{ fontSize: 10, fontFamily: FONT_BODY, color: C.inkSoft }}> {unit}</span>
      </div>
      <div style={{ fontSize: 9.5, color: C.inkSoft }}>{label}</div>
    </div>
  );
}

// ================= HOME =================
function HomeTab({ pet, dailyGoal, dayTotal, dayProtein, dayFat, dayCarb, pct, dayLogs, selectedDate, dayOffset, setDayOffset, onRemove, onEditGrams, onGoScan, onGoManage, favoriteFoods, recentFoods, onToggleFavorite, onRemoveFavorite }) {
  const [editingId, setEditingId] = useState(null);
  const [editGrams, setEditGrams] = useState("");
  const [foodQuery, setFoodQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("high-protein");
  const visibleFoods = FOOD_LIBRARY.filter((item) => item.name.toLowerCase().includes(foodQuery.toLowerCase()) || item.note.toLowerCase().includes(foodQuery.toLowerCase()));
  const filteredRecipes = RECIPE_LIBRARY.filter((recipe) => recipe.tags.includes(selectedFilter));

  if (!pet) {
    return (
      <div style={{ ...cardStyle(), padding: 6 }}>
        <EmptyState title="先把毛孩子领回家" body="建一份小小档案，之后拍张照片就能记下这一餐，看看吃得安不安心。" cta="认识我家宝贝" onCta={onGoManage} />
      </div>
    );
  }

  const r = 50;
  const circ = 2 * Math.PI * r;
  const hasGoal = goalSupported(pet) && dailyGoal > 0;
  const dash = hasGoal ? circ * pct : circ;
  const over = hasGoal && dayTotal > dailyGoal;
  const gradId = "ringGrad";
  const isToday = dayOffset === 0;

  return (
    <div>
      {/* date nav */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button onClick={() => setDayOffset(dayOffset + 1)} style={dateNavBtnStyle()}>
          <ChevronLeft size={16} />
        </button>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.ink }}>{friendlyDate(selectedDate)}</div>
        <button onClick={() => setDayOffset(Math.max(0, dayOffset - 1))} disabled={isToday} style={dateNavBtnStyle(isToday)}>
          <ChevronRight size={16} />
        </button>
      </div>

      <div style={{ ...cardStyle(), padding: "20px 18px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="112" height="112" viewBox="0 0 112 112" style={{ flexShrink: 0 }}>
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={over ? C.coral : C.amber} />
                <stop offset="100%" stopColor={over ? C.danger : C.forest} />
              </linearGradient>
            </defs>
            <circle cx="56" cy="56" r={r} fill="none" stroke={C.border} strokeWidth="10" />
            <circle
              cx="56" cy="56" r={r} fill="none" stroke={hasGoal ? `url(#${gradId})` : C.forest} strokeWidth="10"
              strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round" transform="rotate(-90 56 56)"
              style={{ transition: "stroke-dasharray 0.4s ease" }}
            />
            <text x="56" y="52" textAnchor="middle" style={{ fontFamily: FONT_DISPLAY, fontSize: 24, fontWeight: 700, fill: C.ink }}>
              {dayTotal}
            </text>
            <text x="56" y="70" textAnchor="middle" style={{ fontSize: 10.5, fill: C.inkSoft }}>
              {hasGoal ? `/ ${dailyGoal} kcal` : "kcal"}
            </text>
          </svg>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: C.inkSoft, marginBottom: 3 }}>{isToday ? "今日摄入进度" : "当日摄入总量"}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: over ? C.danger : C.forest, marginBottom: 10 }}>
              {!goalSupported(pet)
                ? "该物种暂不提供精确热量目标，仅做记录"
                : dailyGoal === 0
                ? "先记录体重以计算目标"
                : over
                ? `超出目标 ${dayTotal - dailyGoal} kcal`
                : `还可摄入 ${dailyGoal - dayTotal} kcal`}
            </div>
            {isToday && (
              <button onClick={onGoScan} style={primaryBtnStyle({ width: "100%", display: "flex", justifyContent: "center", gap: 6, alignItems: "center", padding: "9px 12px" })}>
                <Camera size={15} /> 拍下这一餐
              </button>
            )}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <MacroPill icon={Egg} value={dayProtein} unit="g" label="蛋白质" color={C.chipBlue} bg={C.chipBlueSoft} />
          <MacroPill icon={Droplet} value={dayFat} unit="g" label="脂肪" color={C.amber} bg={C.amberSoft} />
          <MacroPill icon={Wheat} value={dayCarb} unit="g" label="碳水" color={C.forest} bg={C.safeSoft} />
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "20px 2px 10px" }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16 }}>{isToday ? "今日饮食" : "当日饮食"}</div>
        <div style={{ fontSize: 11.5, color: C.inkSoft }}>{dayLogs.length} 项</div>
      </div>

      {dayLogs.length === 0 ? (
        <div style={{ fontSize: 13, color: C.inkSoft, padding: "6px 2px" }}>
          {isToday ? "还没记下今天吃了什么。点中间相机，拍一顿就好。" : "这一天没有记录。"}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {dayLogs.map((l) => {
            const meta = DANGER_META[l.dangerLevel] || DANGER_META.safe;
            const isEditing = editingId === l.id;
            return (
              <div key={l.id} style={{ ...cardStyle(), padding: "9px 11px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                  {l.photo ? (
                    <img src={l.photo} alt={l.foodName} style={{ width: 46, height: 46, borderRadius: 11, objectFit: "cover", flexShrink: 0 }} />
                  ) : (
                    <div style={{ width: 46, height: 46, borderRadius: 11, background: C.safeSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Wheat size={18} color={C.forest} />
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.foodName}</div>
                    <div style={{ fontSize: 11, color: C.inkSoft, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{l.grams} g · {l.totalCalories} kcal</span>
                      {l.dangerLevel && l.dangerLevel !== "safe" && <span style={{ color: meta.color, fontWeight: 600 }}>· {meta.label}</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (isEditing) {
                        setEditingId(null);
                      } else {
                        setEditingId(l.id);
                        setEditGrams(String(l.grams));
                      }
                    }}
                    style={{ background: "none", border: "none", cursor: "pointer", color: C.inkFaint }}
                  >
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => onRemove(l.id)} style={{ background: "none", border: "none", cursor: "pointer", color: C.inkFaint }}>
                    <Trash2 size={15} />
                  </button>
                </div>
                {isEditing && (
                  <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
                    <input type="number" value={editGrams} onChange={(e) => setEditGrams(e.target.value)} style={{ ...inputStyle(), padding: "7px 10px" }} />
                    <button
                      onClick={() => {
                        onEditGrams(l.id, Number(editGrams) || 0);
                        setEditingId(null);
                      }}
                      style={primaryBtnStyle({ padding: "7px 14px", fontSize: 12.5 })}
                    >
                      保存
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 22 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>收藏与最近识别</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ ...cardStyle(), padding: "12px 12px 10px" }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>我的收藏</div>
            {favoriteFoods.length === 0 ? (
              <div style={{ fontSize: 11.5, color: C.inkSoft }}>还没有收藏，识别结果页可一键收藏常见食物。</div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {favoriteFoods.map((food) => (
                  <div key={food.id || food.name} style={{ display: "flex", alignItems: "center", gap: 6, background: C.safeSoft, color: C.forestDark, borderRadius: 999, padding: "5px 8px", fontSize: 11.5, fontWeight: 700 }}>
                    <span>{food.name}</span>
                    <button onClick={() => onRemoveFavorite(food.name)} style={{ border: "none", background: "none", color: C.forestDark, cursor: "pointer", padding: 0, fontSize: 12 }}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ ...cardStyle(), padding: "12px 12px 10px" }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>最近识别</div>
            {recentFoods.length === 0 ? (
              <div style={{ fontSize: 11.5, color: C.inkSoft }}>还没有识别记录。</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {recentFoods.map((food) => (
                  <div key={food.id || food.name} style={{ fontSize: 12, color: C.inkSoft, display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span>{food.name}</span>
                    <button onClick={() => onToggleFavorite({ name: food.name, calories: 0, note: "从最近记录中加入收藏" })} style={{ background: "none", border: "none", cursor: "pointer", color: C.forestDark, fontWeight: 700 }}>收藏</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>AI 智能餐盘</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, overflowX: "auto", paddingBottom: 4 }}>
          {NUTRITION_FILTERS.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setSelectedFilter(filter.value)}
              style={{
                flexShrink: 0,
                background: selectedFilter === filter.value ? C.forestDark : C.safeSoft,
                border: `1px solid ${C.border}`,
                color: selectedFilter === filter.value ? "#fff" : C.forestDark,
                borderRadius: 999,
                fontSize: 11,
                padding: "6px 10px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filteredRecipes.map((recipe) => (
            <div key={recipe.id} style={{ ...cardStyle(), padding: "12px 12px", borderLeft: `4px solid ${C.forestDark}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 12.5, color: C.forestDark, background: C.safeSoft, borderRadius: 999, padding: "4px 8px", display: "inline-block", marginBottom: 6, fontWeight: 700 }}>{recipe.badge}</div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{recipe.title}</div>
                  <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 3 }}>{recipe.desc}</div>
                </div>
                <div style={{ fontSize: 11.5, color: C.forestDark, fontWeight: 700 }}>{recipe.kcal} kcal</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>热门搭配</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {POPULAR_MEAL_KITS.map((meal) => (
            <div key={meal.name} style={{ ...cardStyle(), padding: "10px 10px" }}>
              <div style={{ fontSize: 10.5, color: C.forestDark, fontWeight: 700, background: C.safeSoft, borderRadius: 999, display: "inline-block", padding: "4px 8px", marginBottom: 6 }}>{meal.tag}</div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{meal.name}</div>
              <div style={{ fontSize: 11, color: C.inkSoft, marginTop: 3 }}>{meal.note}</div>
              <div style={{ marginTop: 8, fontSize: 11.5, color: C.forestDark, fontWeight: 700 }}>{meal.kcal} kcal</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>宠物资讯 · 轻食堂</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {ARTICLE_LIBRARY.map((article) => (
            <div key={article.id} style={{ ...cardStyle(), padding: "12px 12px 10px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 10.5, color: C.forestDark, background: C.safeSoft, borderRadius: 999, padding: "4px 8px", fontWeight: 700 }}>{article.tag}</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{article.title}</div>
              <div style={{ fontSize: 11.5, color: C.inkSoft, marginBottom: 8 }}>{article.intro}</div>
              <div style={{ fontSize: 11.5, color: C.ink, lineHeight: 1.7 }}>{article.body}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>常见食物速查</div>
        <div style={{ ...cardStyle(), padding: "10px 12px" }}>
          <input
            value={foodQuery}
            onChange={(e) => setFoodQuery(e.target.value)}
            placeholder="搜索食物 / 关键词"
            style={{ ...inputStyle(), marginBottom: 10 }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {visibleFoods.length === 0 ? (
              <div style={{ fontSize: 12, color: C.inkSoft }}>没有匹配的食物。</div>
            ) : (
              visibleFoods.map((food) => (
                <div key={food.name} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: "9px 10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{food.name}</div>
                    <div style={{ fontSize: 11.5, color: C.forestDark, fontWeight: 700 }}>{food.kcal} kcal/100g</div>
                  </div>
                  <div style={{ fontSize: 11.2, color: C.inkSoft, marginTop: 4 }}>{food.note}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
function dateNavBtnStyle(disabled) {
  return {
    width: 30, height: 30, borderRadius: "50%", border: `1.5px solid ${C.border}`, background: "#fff",
    color: disabled ? C.inkFaint : C.forestDark, cursor: disabled ? "not-allowed" : "pointer",
    display: "flex", alignItems: "center", justifyContent: "center", opacity: disabled ? 0.5 : 1,
  };
}

// ================= SCAN =================
function ScanTab(props) {
  const {
    pet, scanning, scanError, scanResult, scanImage, portion, setPortion, isBowl, setIsBowl, fileInputRef, handleFile,
    confirmScanLog, resetScan, manualOpen, setManualOpen, manualName, setManualName, manualCal, setManualCal,
    manualGrams, setManualGrams, submitManual,
  } = props;
  const [showRef, setShowRef] = useState(false);
  const inWeChat = typeof navigator !== "undefined" && /MicroMessenger/i.test(navigator.userAgent);

  if (!pet) {
    return (
      <div style={{ ...cardStyle(), padding: 6 }}>
        <EmptyState title="先添加一只宠物" body="设置宠物档案后就可以开始记录饮食了。" />
      </div>
    );
  }

  if (scanResult) {
    const meta = DANGER_META[scanResult.danger_level] || DANGER_META.safe;
    const Icon = meta.Icon;
    const ratio = (Number(portion) || 0) / 100;
    const total = Math.round((scanResult.calories_per_100g || 0) * ratio);
    const protein = Math.round((scanResult.protein_per_100g || 0) * ratio * 10) / 10;
    const fat = Math.round((scanResult.fat_per_100g || 0) * ratio * 10) / 10;
    const carb = Math.round((scanResult.carb_per_100g || 0) * ratio * 10) / 10;

    return (
      <div style={{ ...cardStyle(), overflow: "hidden" }}>
        <div style={{ position: "relative" }}>
          {scanImage ? (
            <img src={scanImage} alt="拍摄的食物" style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }} />
          ) : (
            <div style={{ width: "100%", height: 100, background: C.safeSoft }} />
          )}
          <button
            onClick={resetScan}
            style={{
              position: "absolute", top: 10, right: 10, width: 30, height: 30, borderRadius: "50%",
              background: "rgba(0,0,0,0.45)", border: "none", color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <X size={16} />
          </button>
          <div
            style={{
              position: "absolute", bottom: 10, left: 10, display: "flex", alignItems: "center", gap: 4,
              background: "rgba(74,55,48,0.72)", color: "#fff", fontSize: 10.5, fontWeight: 700, borderRadius: 20, padding: "4px 9px",
            }}
          >
            <Sparkles size={11} /> AI 识别结果
          </div>
        </div>

        <div style={{ padding: "16px 16px 18px" }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 19, marginBottom: 10 }}>{scanResult.food_name}</div>

          <div style={{ display: "flex", alignItems: "flex-start", gap: 8, background: meta.bg, color: meta.color, padding: "9px 11px", borderRadius: 11, fontSize: 12.5, marginBottom: 14 }}>
            <Icon size={16} style={{ marginTop: 1, flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700 }}>{meta.label}</div>
              {scanResult.species_warning && <div style={{ marginTop: 2 }}>{scanResult.species_warning}</div>}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <MacroPill icon={Flame} value={total} unit="kcal" label="热量" color={C.coral} bg={C.dangerSoft} />
            <MacroPill icon={Egg} value={protein} unit="g" label="蛋白质" color={C.chipBlue} bg={C.chipBlueSoft} />
            <MacroPill icon={Droplet} value={fat} unit="g" label="脂肪" color={C.amber} bg={C.amberSoft} />
            <MacroPill icon={Wheat} value={carb} unit="g" label="碳水" color={C.forest} bg={C.safeSoft} />
          </div>

          {scanResult.tip && (
            <div style={{ fontSize: 12.5, color: C.inkSoft, marginBottom: 14, display: "flex" }}>
              <PawBullet />
              <span>{scanResult.tip}</span>
            </div>
          )}

          <div style={{ fontSize: 12, color: C.inkSoft, marginBottom: 6 }}>喂食分量</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <button onClick={() => setPortion(Math.max(0, Number(portion) - 10))} style={stepperBtnStyle()}>
              <Minus size={15} />
            </button>
            <div style={{ flex: 1, textAlign: "center", fontFamily: FONT_DISPLAY, fontSize: 20 }}>
              {portion} <span style={{ fontSize: 12, fontFamily: FONT_BODY, color: C.inkSoft }}>g</span>
            </div>
            <button onClick={() => setPortion(Number(portion) + 10)} style={stepperBtnStyle()}>
              <Plus size={15} />
            </button>
          </div>

          <button
            onClick={confirmScanLog}
            disabled={scanResult.danger_level === "danger"}
            style={primaryBtnStyle({ width: "100%", opacity: scanResult.danger_level === "danger" ? 0.5 : 1, cursor: scanResult.danger_level === "danger" ? "not-allowed" : "pointer" })}
          >
            {scanResult.danger_level === "danger" ? "此食物不建议喂食" : "添加到今日记录"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...cardStyle(), padding: "22px 16px 20px", textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 18, marginBottom: 4 }}>拍照识别食物</div>
        <div style={{ fontSize: 12.5, color: C.inkSoft, marginBottom: 14, lineHeight: 1.65 }}>
          拍下猫粮、狗粮、零食包装，或碗里已经盛好的食物。AI 会估算热量与营养，并提示对{speciesMeta(pet?.species).label}是否安全。
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          <button
            type="button"
            onClick={() => setIsBowl(false)}
            style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "10px 8px",
              borderRadius: 12, cursor: "pointer",
              border: `1.5px solid ${!isBowl ? C.forestDark : C.border}`,
              background: !isBowl ? C.safeSoft : "#fff", color: C.ink, fontFamily: FONT_BODY,
            }}
          >
            <Package size={18} color={!isBowl ? C.forestDark : C.inkSoft} />
            <span style={{ fontSize: 12, fontWeight: 700 }}>包装 / 零食</span>
            <span style={{ fontSize: 10.5, color: C.inkSoft }}>拍包装正面</span>
          </button>
          <button
            type="button"
            onClick={() => setIsBowl(true)}
            style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "10px 8px",
              borderRadius: 12, cursor: "pointer",
              border: `1.5px solid ${isBowl ? C.forestDark : C.border}`,
              background: isBowl ? C.safeSoft : "#fff", color: C.ink, fontFamily: FONT_BODY,
            }}
          >
            <Utensils size={18} color={isBowl ? C.forestDark : C.inkSoft} />
            <span style={{ fontSize: 12, fontWeight: 700 }}>碗中食物</span>
            <span style={{ fontSize: 10.5, color: C.inkSoft }}>俯拍、放中间</span>
          </button>
        </div>
        {inWeChat && (
          <div style={{ fontSize: 12, color: C.forestDark, background: C.amberSoft, borderRadius: 12, padding: "8px 10px", marginBottom: 12, lineHeight: 1.55, textAlign: "left" }}>
            微信里请点橙色按钮，在弹出菜单里选「拍摄」或「从相册选择」。如果拍不了，点右上角 ··· → 在浏览器打开。
          </div>
        )}
        <label
          htmlFor="pha-food-photo-input"
          style={{ position: "relative", display: "block", width: 96, height: 96, margin: "0 auto", cursor: scanning ? "default" : "pointer" }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 96, height: 96, borderRadius: "50%",
              background: `linear-gradient(135deg, ${C.amber}, ${C.coral})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", boxShadow: "0 10px 24px rgba(240,132,126,0.35)",
              pointerEvents: "none", opacity: scanning ? 0.85 : 1,
            }}
          >
            {scanning ? <Loader2 size={30} className="pha-spin" /> : <Camera size={30} />}
          </div>
          <input
            id="pha-food-photo-input"
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={scanning}
            onChange={handleFile}
            title="拍照或选择食物照片"
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0,
              width: "100%",
              height: "100%",
              cursor: scanning ? "default" : "pointer",
              borderRadius: "50%",
            }}
          />
        </label>
        <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 14 }}>
          {scanning ? "正在识别中，请稍候…" : "点橙色按钮，可拍摄或从相册选图"}
        </div>
      </div>

      <div style={{ fontSize: 11, color: C.inkSoft, textAlign: "center", marginTop: -10, marginBottom: 16 }}>
        识别大约需要十几秒。微信转发后请用弹出菜单里的「拍摄」。
      </div>

      {scanError && <div style={{ color: C.danger, fontSize: 12.5, textAlign: "center", marginBottom: 14 }}>{scanError}</div>}

      {!manualOpen ? (
        <button onClick={() => setManualOpen(true)} style={secondaryBtnStyle({ width: "100%", marginBottom: 14 })}>
          手动添加食物
        </button>
      ) : (
        <div style={{ ...cardStyle(), padding: 14, marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>手动添加</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <input placeholder="食物名称" value={manualName} onChange={(e) => setManualName(e.target.value)} style={inputStyle()} />
            <input placeholder="每100g热量 (kcal)" type="number" value={manualCal} onChange={(e) => setManualCal(e.target.value)} style={inputStyle()} />
            <input placeholder="喂食分量 (g)" type="number" value={manualGrams} onChange={(e) => setManualGrams(e.target.value)} style={inputStyle()} />
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button onClick={submitManual} style={primaryBtnStyle({ flex: 1 })}>添加</button>
            <button onClick={() => setManualOpen(false)} style={secondaryBtnStyle({ flex: 1 })}>取消</button>
          </div>
        </div>
      )}

      <button
        onClick={() => setShowRef(!showRef)}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "none", border: "none", cursor: "pointer", padding: "8px 2px", color: C.ink,
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700 }}>
          <ShieldAlert size={15} color={C.danger} /> 常见宠物饮食禁忌速查
        </span>
        <ChevronDown size={16} style={{ transform: showRef ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
      </button>
      {showRef && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
          <div style={{ fontSize: 11, color: C.inkSoft, padding: "0 2px" }}>
            以下针对猫咪和狗狗整理。不确定能不能喂时，请先咨询兽医。
          </div>
          {TOXIC_FOODS.map((f) => (
            <div key={f.name} style={{ ...cardStyle(), padding: "9px 12px" }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: C.danger }}>{f.name}</div>
              <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 2 }}>{f.note}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
function stepperBtnStyle() {
  return {
    width: 34, height: 34, borderRadius: "50%", border: `1.5px solid ${C.border}`, background: "#fff",
    color: C.forestDark, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
  };
}

// ================= REPORT =================
function ReportTab({ pet, chartData, dailyGoal, weekAvg, overDays, flagged, safeScore }) {
  if (!pet) {
    return (
      <div style={{ ...cardStyle(), padding: 6 }}>
        <EmptyState title="暂无数据" body="先添加宠物档案并记录几餐，健康报告就会出现在这里。" />
      </div>
    );
  }
  const scoreColor = safeScore >= 80 ? C.safe : safeScore >= 50 ? C.caution : C.danger;
  const ScoreIcon = safeScore >= 80 ? ShieldCheck : ShieldAlert;
  const weighIns = [...(pet.weighIns || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
  const weightChart = weighIns.map((w) => ({ label: dayLabel(w.date), weight: Number(w.weight) }));

  return (
    <div>
      <div style={{ ...cardStyle(), padding: "16px 18px", display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <div style={{ width: 52, height: 52, borderRadius: "50%", background: `${scoreColor}1A`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <ScoreIcon size={24} color={scoreColor} />
        </div>
        <div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 19 }}>本周安全评分 {safeScore}</div>
          <div style={{ fontSize: 12, color: C.inkSoft }}>基于本周记录中安全食物的占比</div>
        </div>
      </div>

      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>近7天摄入趋势</div>
      <div style={{ ...cardStyle(), padding: "14px 8px 4px", marginBottom: 16 }}>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={C.border} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.inkSoft }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: C.inkSoft }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: `1px solid ${C.border}` }} formatter={(v) => [`${v} kcal`, "摄入"]} />
            {dailyGoal > 0 && <ReferenceLine y={dailyGoal} stroke={C.amber} strokeDasharray="4 4" label={{ value: "目标", fontSize: 10, fill: C.amber, position: "insideTopRight" }} />}
            <Bar dataKey="kcal" radius={[5, 5, 0, 0]}>
              {chartData.map((d, i) => (
                <Cell key={i} fill={dailyGoal && d.kcal > dailyGoal ? C.coral : C.forest} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
        <StatCard label="日均摄入" value={`${weekAvg}`} unit="kcal" />
        <StatCard label="超标天数" value={`${overDays}`} unit="/ 7 天" warn={overDays > 2} />
      </div>

      {weightChart.length > 0 && (
        <>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>体重变化趋势</div>
          <div style={{ ...cardStyle(), padding: "14px 8px 4px", marginBottom: 18 }}>
            {weightChart.length >= 2 ? (
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={weightChart} margin={{ top: 4, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={C.border} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.inkSoft }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: C.inkSoft }} axisLine={false} tickLine={false} domain={["dataMin - 1", "dataMax + 1"]} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: `1px solid ${C.border}` }} formatter={(v) => [`${v} kg`, "体重"]} />
                  <Line type="monotone" dataKey="weight" stroke={C.forest} strokeWidth={2.5} dot={{ r: 3, fill: C.forest }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ fontSize: 12.5, color: C.inkSoft, padding: "16px 10px" }}>再记录一次体重即可查看趋势图</div>
            )}
          </div>
        </>
      )}

      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 16, marginBottom: 10 }}>需要留意的食物</div>
      {flagged.length === 0 ? (
        <div style={{ fontSize: 13, color: C.inkSoft }}>暂无风险提示，饮食记录都很安心。</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {flagged.map((l) => {
            const meta = DANGER_META[l.dangerLevel] || DANGER_META.safe;
            const Icon = meta.Icon;
            return (
              <div key={l.id} style={{ ...cardStyle(), display: "flex", gap: 10, alignItems: "center", padding: "10px 12px" }}>
                {l.photo ? (
                  <img src={l.photo} alt={l.foodName} style={{ width: 38, height: 38, borderRadius: 9, objectFit: "cover", flexShrink: 0 }} />
                ) : (
                  <div style={{ width: 38, height: 38, borderRadius: 9, background: meta.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={16} color={meta.color} />
                  </div>
                )}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: C.ink }}>{l.foodName}</div>
                  {l.speciesWarning && <div style={{ fontSize: 11.5, color: meta.color, marginTop: 1 }}>{l.speciesWarning}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
function StatCard({ label, value, unit, warn }) {
  return (
    <div style={{ ...cardStyle(), flex: 1, padding: "12px 14px" }}>
      <div style={{ fontSize: 11.5, color: C.inkSoft, marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, color: warn ? C.danger : C.ink }}>
        {value} <span style={{ fontSize: 11.5, fontFamily: FONT_BODY, color: C.inkSoft }}>{unit}</span>
      </div>
    </div>
  );
}

// ================= MANAGE (multi-pet + weight + data) =================
function ManageTab({ pets, activePetId, onSelect, onSave, onDelete, onAddWeighIn, onDeleteWeighIn, getBackup, resetAllData }) {
  const [view, setView] = useState(pets.length ? "list" : "form");
  const [editingPet, setEditingPet] = useState(null);
  const [weightView, setWeightView] = useState(null);
  const [newWeight, setNewWeight] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedHint, setSavedHint] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const [form, setForm] = useState({ name: "", species: "dog", breed: "", activity: "normal", weight: "" });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const startNew = () => {
    setForm({ name: "", species: "dog", breed: "", activity: "normal", weight: "" });
    setEditingPet(null);
    setView("form");
  };
  const startEdit = (p) => {
    setForm({ name: p.name, species: SPECIES_META[p.species] ? p.species : "dog", breed: p.breed || "", activity: p.activity, weight: "" });
    setEditingPet(p);
    setView("form");
  };
  const save = async () => {
    if (!form.name || (!editingPet && !form.weight)) return;
    if (editingPet) {
      await onSave({ id: editingPet.id, name: form.name, species: form.species, breed: form.breed, activity: form.activity }, false);
    } else {
      await onSave({ name: form.name, species: form.species, breed: form.breed, activity: form.activity }, true, form.weight);
    }
    setView("list");
  };

  const doCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      return true;
    } catch (e) {
      return false;
    }
  };

  const handleExportCopy = async () => {
    const backup = getBackup();
    const ok = await doCopy(backup.text);
    if (!ok) setSavedHint("复制失败时，可以长按下面的文字自己选中复制。");
  };

  const handleExportSave = () => {
    const backup = getBackup();
    const stamp = new Date();
    const name = `萌宠时光备份-${stamp.getFullYear()}${pad2(stamp.getMonth() + 1)}${pad2(stamp.getDate())}.txt`;
    try {
      downloadTextFile(name, backup.text);
      setSavedHint("已尝试保存备份文件。微信里如果没有弹出下载，请改用「复制备份」。");
    } catch (e) {
      setSavedHint("这台设备不能直接存文件，请改用「复制备份」。");
    }
  };

  if (view === "weight" && weightView) {
    const p = pets.find((x) => x.id === weightView) || weightView;
    const weighIns = [...(p.weighIns || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
    return (
      <div>
        <BackRow onBack={() => setView("list")} title={`${p.name} · 体重记录`} />
        <div style={{ ...cardStyle(), padding: 14, marginBottom: 14 }}>
          <div style={{ fontSize: 12.5, color: C.inkSoft, marginBottom: 8 }}>记录新体重</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input type="number" placeholder="kg" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} style={inputStyle()} />
            <button
              onClick={async () => {
                if (!newWeight) return;
                await onAddWeighIn(p.id, newWeight);
                setNewWeight("");
              }}
              style={primaryBtnStyle({ padding: "10px 16px" })}
            >
              保存
            </button>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {weighIns.length === 0 && <div style={{ fontSize: 13, color: C.inkSoft }}>还没有体重记录。</div>}
          {weighIns.map((w) => (
            <div key={w.id} style={{ ...cardStyle(), display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 13px" }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>{w.weight} kg</div>
                <div style={{ fontSize: 11, color: C.inkSoft }}>{friendlyDate(w.date)}</div>
              </div>
              <button onClick={() => onDeleteWeighIn(p.id, w.id)} style={{ background: "none", border: "none", cursor: "pointer", color: C.inkFaint }}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "form") {
    const previewGoal = calcDailyGoal(
      editingPet
        ? { ...editingPet, species: form.species, activity: form.activity }
        : { species: form.species, weighIns: [], weight: form.weight, activity: form.activity }
    );
    const isWelcome = !editingPet && pets.length === 0;
    return (
      <div className="pha-fade">
        {isWelcome ? (
          <div style={{ textAlign: "center", padding: "10px 4px 18px" }}>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 2, marginBottom: 6 }}>
              <div className="pha-float"><CuteDog size={96} /></div>
              <div className="pha-float" style={{ animationDelay: "0.45s", marginBottom: -6 }}><CuteCat size={88} /></div>
            </div>
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 28, color: C.ink, lineHeight: 1.2, marginBottom: 8 }}>今天，也想好好喂它</div>
            <div style={{ fontSize: 13.5, color: C.inkSoft, lineHeight: 1.7, padding: "0 10px" }}>
              拍一张宠物食品包装或者是食物的照片，马上知道热量和对猫咪、狗狗安不安全。
            </div>
          </div>
        ) : (
          <BackRow onBack={() => setView(pets.length ? "list" : "form")} showBack={pets.length > 0} title={editingPet ? "编辑宠物" : "添加宠物"} />
        )}
        <div style={{ ...cardStyle(), padding: "18px 16px 20px" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.ink, marginBottom: 10 }}>{isWelcome ? "你家是小猫，还是小狗？" : "种类"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            {Object.entries(SPECIES_META).map(([key, { label }]) => (
              <button
                key={key}
                onClick={() => setForm({ ...form, species: key })}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "8px 6px 12px",
                  borderRadius: 18, cursor: "pointer", border: `2px solid ${form.species === key ? C.forestDark : "transparent"}`,
                  background: form.species === key ? "#FFF3EA" : "#FFFBF7", color: C.ink,
                  boxShadow: form.species === key ? "0 8px 18px rgba(224,106,98,0.16)" : "0 2px 8px rgba(61,43,37,0.04)",
                }}
              >
                {key === "cat" ? <CuteCat size={72} /> : <CuteDog size={72} />}
                <span style={{ fontSize: 14, fontWeight: 700 }}>{label}</span>
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 8 }}>
            <div>
              <label style={{ fontSize: 12, color: C.inkSoft }}>{isWelcome ? "它叫什么名字？" : "名字"}</label>
              <input value={form.name} onChange={set("name")} placeholder="例如：豆豆、奶茶、年糕" style={{ ...inputStyle(), marginTop: 4 }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: C.inkSoft }}>{isWelcome ? "什么品种？（选填）" : "品种（可选）"}</label>
              <input value={form.breed} onChange={set("breed")} placeholder={form.species === "cat" ? "例如：英短、布偶" : "例如：金毛、柯基"} style={{ ...inputStyle(), marginTop: 4 }} />
            </div>
            {!editingPet && (
              <div>
                <label style={{ fontSize: 12, color: C.inkSoft }}>{isWelcome ? "现在多重？（kg）" : "当前体重 (kg)"}</label>
                <input type="number" value={form.weight} onChange={set("weight")} placeholder="例如：4.5" style={{ ...inputStyle(), marginTop: 4 }} />
              </div>
            )}
            <div>
              <label style={{ fontSize: 12, color: C.inkSoft }}>{isWelcome ? "平时活泼吗？" : "活动量"}</label>
              <select value={form.activity} onChange={set("activity")} style={{ ...inputStyle(), marginTop: 4 }}>
                {Object.entries(ACTIVITY_FACTORS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          {editingPet && (
            <div style={{ fontSize: 12, color: C.inkSoft, marginBottom: 12 }}>
              体重通过「体重记录」单独更新，当前：{getCurrentWeight(editingPet) || "未记录"} kg
            </div>
          )}
          {speciesMeta(form.species).supportsGoal && (form.weight > 0 || editingPet) && (
            <div style={{ fontSize: 12.5, color: C.forest, marginBottom: 16 }}>
              预计每日建议摄入约 <b>{previewGoal}</b> kcal
            </div>
          )}

          <button onClick={save} style={primaryBtnStyle({ width: "100%" })}>{editingPet ? "保存修改" : isWelcome ? "开始照顾它" : "创建档案"}</button>
        </div>
      </div>
    );
  }

  // list view
  return (
    <div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, marginBottom: 4 }}>我的毛孩子</div>
      <div style={{ fontSize: 12.5, color: C.inkSoft, marginBottom: 14 }}>可以养好几只，点一下就能切到它的小食堂。</div>

      <div style={{ display: "flex", flexDirection: "column", gap: 9, marginBottom: 14 }}>
        {pets.map((p) => (
          <div key={p.id} style={{ ...cardStyle(), padding: "12px 13px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <button
                onClick={() => onSelect(p.id)}
                style={{
                  width: 42, height: 42, borderRadius: 12, border: "none", cursor: "pointer", flexShrink: 0,
                  background: p.id === activePetId ? C.forestDark : C.safeSoft,
                  color: p.id === activePetId ? "#fff" : C.forest,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                {React.createElement(speciesMeta(p.species).Icon, { size: 19 })}
              </button>
              <div style={{ flex: 1, cursor: "pointer" }} onClick={() => onSelect(p.id)}>
                <div style={{ fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                  {p.name}
                  {p.id === activePetId && (
                    <span style={{ fontSize: 10, color: C.forest, background: C.safeSoft, borderRadius: 6, padding: "1.5px 6px", fontWeight: 700 }}>当前</span>
                  )}
                </div>
                <div style={{ fontSize: 11.5, color: C.inkSoft }}>
                  {p.breed ? `${p.breed} · ` : ""}
                  {getCurrentWeight(p) ? `${getCurrentWeight(p)} kg` : "未记录体重"} · {ACTIVITY_FACTORS[p.activity]?.label.split(" · ")[0]}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button
                onClick={() => {
                  setWeightView(p.id);
                  setView("weight");
                }}
                style={secondaryBtnStyle({ flex: 1, padding: "7px 10px", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 })}
              >
                <Scale size={13} /> 体重记录
              </button>
              <button onClick={() => startEdit(p)} style={secondaryBtnStyle({ flex: 1, padding: "7px 10px", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 })}>
                <Pencil size={13} /> 编辑
              </button>
              {confirmDelete === p.id ? (
                <button onClick={() => { onDelete(p.id); setConfirmDelete(null); }} style={dangerBtnStyle({ flex: 1, padding: "7px 10px", fontSize: 12 })}>
                  确认删除？
                </button>
              ) : (
                <button onClick={() => setConfirmDelete(p.id)} style={{ background: "none", border: "none", cursor: "pointer", color: C.inkFaint, padding: "7px 8px" }}>
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <button onClick={startNew} style={secondaryBtnStyle({ width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 6, marginBottom: 22 })}>
        <Plus size={15} /> 添加宠物
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
        <Settings2 size={15} color={C.inkSoft} />
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 15 }}>备份与清空</div>
      </div>
      <div style={{ ...cardStyle(), padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontSize: 12.5, color: C.inkSoft, lineHeight: 1.65 }}>
          宠物档案和饮食记录只保存在你现在用的这台手机里，没有账号云同步。换手机前可以先备份；清空会把这里的记录全部删掉，删了就不能自动恢复。
        </div>
        <button
          onClick={() => {
            setExportOpen(!exportOpen);
            setSavedHint("");
          }}
          style={secondaryBtnStyle({ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 })}
        >
          <Download size={14} /> 备份我的记录
        </button>
        {exportOpen && (
          <div>
            <div style={{ fontSize: 12.5, color: C.ink, fontWeight: 700, marginBottom: 6 }}>
              当前可备份：{getBackup().petCount} 只宠物，{getBackup().logCount} 条饮食记录
            </div>
            <div
              style={{
                width: "100%",
                boxSizing: "border-box",
                fontSize: 12.5,
                fontFamily: FONT_BODY,
                lineHeight: 1.65,
                border: `1.5px solid ${C.border}`,
                borderRadius: 10,
                padding: "10px 12px",
                color: C.ink,
                background: C.cream,
                whiteSpace: "pre-wrap",
                maxHeight: 180,
                overflow: "auto",
              }}
            >
              {getBackup().text}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button
                onClick={handleExportCopy}
                style={secondaryBtnStyle({ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 12.5 })}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "已复制" : "复制备份"}
              </button>
              <button
                onClick={handleExportSave}
                style={secondaryBtnStyle({ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontSize: 12.5 })}
              >
                <Download size={13} /> 保存为文件
              </button>
            </div>
            {savedHint ? (
              <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 8, lineHeight: 1.55 }}>{savedHint}</div>
            ) : null}
          </div>
        )}
        <div style={{ fontSize: 12, color: C.inkSoft, lineHeight: 1.55 }}>
          清空全部数据：会删除所有宠物档案、体重和饮食记录。只影响这台设备，不会影响别人。
        </div>
        {confirmReset ? (
          <button
            onClick={() => {
              resetAllData();
              setConfirmReset(false);
              setExportOpen(false);
            }}
            style={dangerBtnStyle({ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 })}
          >
            确认删除全部宠物和记录？
          </button>
        ) : (
          <button onClick={() => setConfirmReset(true)} style={{ ...dangerBtnStyle({ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }), border: "none" }}>
            <RotateCcw size={14} /> 清空全部数据
          </button>
        )}
      </div>
    </div>
  );
}
function BackRow({ onBack, title, showBack = true }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
      {showBack && (
        <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", color: C.ink, padding: 2 }}>
          <ChevronLeft size={20} />
        </button>
      )}
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 17 }}>{title}</div>
    </div>
  );
}
