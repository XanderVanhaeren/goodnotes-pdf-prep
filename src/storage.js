export const CONFIG_COOKIE_NAME = "gn_pdf_prep_config";
export const COLORS_COOKIE_NAME = "gn_pdf_prep_colors";
export const PRESETS_COOKIE_NAME = "gn_pdf_prep_presets";
export const ONBOARDING_COOKIE_NAME = "gn_pdf_prep_onboarded";

export const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year
export const MAX_CUSTOM_COLORS = 12;
export const MAX_PRESETS = 10;
export const MAX_PRESET_NAME_LENGTH = 28;

export const DEFAULT_BACKGROUND_COLOR = "#F1F1F1";
export const DEFAULT_PATTERN_COLOR = "#7E94AB";

export const VALID_PAPER_STYLES = new Set(["grid", "lines", "dots", "blank"]);
export const VALID_PAPER_SPACINGS = new Set(["2.5", "5", "10"]);
export const VALID_THICKNESSES = new Set(["thin", "regular", "medium", "thick"]);
export const VALID_OUTLINE_MODES = new Set(["detect", "keep"]);

export const DEFAULT_CONFIG = {
  leftMargin: 10,
  rightMargin: 40,
  topMargin: 10,
  bottomMargin: 10,
  paperStyle: "grid",
  paperSpacing: "5",
  patternThickness: "regular",
  backgroundColor: DEFAULT_BACKGROUND_COLOR,
  patternColor: DEFAULT_PATTERN_COLOR,
  showBorder: false,
  outlineMode: "detect",
};

export const normalizeHex = (value = "") => {
  const cleaned = String(value).trim().replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split("")
      .map((channel) => channel + channel)
      .join("")
      .toUpperCase()}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }

  return null;
};

const clampMargin = (value, fallback) => {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(100, Math.max(0, Math.round(number)));
};

export const sanitizePresetName = (value = "") =>
  String(value)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_PRESET_NAME_LENGTH);

export function readCookie(name, cookieSource) {
  try {
    const source =
      typeof cookieSource === "string"
        ? cookieSource
        : typeof document !== "undefined"
          ? document.cookie
          : "";

    if (!source) {
      return null;
    }

    const prefix = `${name}=`;
    const parts = source.split(";");

    for (const part of parts) {
      const trimmed = part.trim();

      if (trimmed.startsWith(prefix)) {
        return decodeURIComponent(trimmed.slice(prefix.length));
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function writeCookie(name, value, maxAgeSeconds = COOKIE_MAX_AGE_SECONDS) {
  try {
    if (typeof document === "undefined") {
      return false;
    }

    const secureFlag =
      typeof window !== "undefined" && window.location?.protocol === "https:"
        ? "; Secure"
        : "";

    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secureFlag}`;
    return true;
  } catch {
    return false;
  }
}

export function sanitizeLayoutConfig(raw) {
  if (!raw || typeof raw !== "object") {
    return {
      leftMargin: DEFAULT_CONFIG.leftMargin,
      rightMargin: DEFAULT_CONFIG.rightMargin,
      topMargin: DEFAULT_CONFIG.topMargin,
      bottomMargin: DEFAULT_CONFIG.bottomMargin,
      paperStyle: DEFAULT_CONFIG.paperStyle,
      paperSpacing: DEFAULT_CONFIG.paperSpacing,
      patternThickness: DEFAULT_CONFIG.patternThickness,
      backgroundColor: DEFAULT_CONFIG.backgroundColor,
      patternColor: DEFAULT_CONFIG.patternColor,
      showBorder: DEFAULT_CONFIG.showBorder,
    };
  }

  return {
    leftMargin: clampMargin(raw.leftMargin, DEFAULT_CONFIG.leftMargin),
    rightMargin: clampMargin(raw.rightMargin, DEFAULT_CONFIG.rightMargin),
    topMargin: clampMargin(raw.topMargin, DEFAULT_CONFIG.topMargin),
    bottomMargin: clampMargin(raw.bottomMargin, DEFAULT_CONFIG.bottomMargin),
    paperStyle: VALID_PAPER_STYLES.has(raw.paperStyle)
      ? raw.paperStyle
      : DEFAULT_CONFIG.paperStyle,
    paperSpacing: VALID_PAPER_SPACINGS.has(String(raw.paperSpacing))
      ? String(raw.paperSpacing)
      : DEFAULT_CONFIG.paperSpacing,
    patternThickness: VALID_THICKNESSES.has(raw.patternThickness)
      ? raw.patternThickness
      : DEFAULT_CONFIG.patternThickness,
    backgroundColor:
      normalizeHex(raw.backgroundColor) ?? DEFAULT_CONFIG.backgroundColor,
    patternColor:
      normalizeHex(raw.patternColor) ?? DEFAULT_CONFIG.patternColor,
    showBorder:
      typeof raw.showBorder === "boolean"
        ? raw.showBorder
        : DEFAULT_CONFIG.showBorder,
  };
}

export function sanitizeConfig(raw) {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_CONFIG };
  }

  return {
    ...sanitizeLayoutConfig(raw),
    outlineMode: VALID_OUTLINE_MODES.has(raw.outlineMode)
      ? raw.outlineMode
      : DEFAULT_CONFIG.outlineMode,
  };
}

export function sanitizeColorList(list, maxItems = MAX_CUSTOM_COLORS) {
  if (!Array.isArray(list)) {
    return [];
  }

  const unique = [];
  const seen = new Set();

  for (const entry of list) {
    const normalized = normalizeHex(entry);

    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      unique.push(normalized);

      if (unique.length >= maxItems) {
        break;
      }
    }
  }

  return unique;
}

export function sanitizePresetList(list, maxItems = MAX_PRESETS) {
  if (!Array.isArray(list)) {
    return [];
  }

  const sanitized = [];
  const seenNames = new Set();

  for (let index = 0; index < list.length; index += 1) {
    const entry = list[index];

    if (!entry || typeof entry !== "object") {
      continue;
    }

    const name = sanitizePresetName(entry.name ?? entry.n ?? "");

    if (!name) {
      continue;
    }

    const nameKey = name.toLowerCase();

    if (seenNames.has(nameKey)) {
      continue;
    }

    seenNames.add(nameKey);

    const rawConfig =
      entry.config && typeof entry.config === "object"
        ? entry.config
        : {
            leftMargin: entry.leftMargin ?? entry.l,
            rightMargin: entry.rightMargin ?? entry.r,
            topMargin: entry.topMargin ?? entry.t,
            bottomMargin: entry.bottomMargin ?? entry.b,
            paperStyle: entry.paperStyle ?? entry.p,
            paperSpacing: entry.paperSpacing ?? entry.s,
            patternThickness: entry.patternThickness ?? entry.w,
            backgroundColor: entry.backgroundColor ?? entry.bg,
            patternColor: entry.patternColor ?? entry.pc,
            showBorder: entry.showBorder ?? entry.bd,
          };

    const rawId =
      typeof entry.id === "string" && entry.id.trim()
        ? entry.id.trim()
        : typeof entry.i === "string" && entry.i.trim()
          ? entry.i.trim()
          : `preset-${nameKey}`;

    sanitized.push({
      id: rawId,
      name,
      config: sanitizeLayoutConfig(rawConfig),
    });

    if (sanitized.length >= maxItems) {
      break;
    }
  }

  return sanitized;
}

export function loadSavedConfig(cookieSource) {
  const rawCookie = readCookie(CONFIG_COOKIE_NAME, cookieSource);

  if (!rawCookie) {
    return { ...DEFAULT_CONFIG };
  }

  try {
    return sanitizeConfig(JSON.parse(rawCookie));
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config) {
  const sanitized = sanitizeConfig(config);
  return writeCookie(CONFIG_COOKIE_NAME, JSON.stringify({ v: 1, ...sanitized }));
}

export function loadSavedCustomColors(cookieSource) {
  const rawCookie = readCookie(COLORS_COOKIE_NAME, cookieSource);

  if (!rawCookie) {
    return { background: [], pattern: [] };
  }

  try {
    const parsed = JSON.parse(rawCookie);

    if (!parsed || typeof parsed !== "object") {
      return { background: [], pattern: [] };
    }

    return {
      background: sanitizeColorList(parsed.background),
      pattern: sanitizeColorList(parsed.pattern),
    };
  } catch {
    return { background: [], pattern: [] };
  }
}

export function saveCustomColors(colors) {
  const payload = {
    v: 1,
    background: sanitizeColorList(colors?.background),
    pattern: sanitizeColorList(colors?.pattern),
  };

  return writeCookie(COLORS_COOKIE_NAME, JSON.stringify(payload));
}

export function loadSavedPresets(cookieSource) {
  const rawCookie = readCookie(PRESETS_COOKIE_NAME, cookieSource);

  if (!rawCookie) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawCookie);
    const items = Array.isArray(parsed) ? parsed : parsed?.items;
    return sanitizePresetList(items);
  } catch {
    return [];
  }
}

export function savePresets(presets) {
  const sanitized = sanitizePresetList(presets);
  const compactItems = sanitized.map((preset) => ({
    n: preset.name,
    l: preset.config.leftMargin,
    r: preset.config.rightMargin,
    t: preset.config.topMargin,
    b: preset.config.bottomMargin,
    p: preset.config.paperStyle,
    s: preset.config.paperSpacing,
    w: preset.config.patternThickness,
    bg: preset.config.backgroundColor,
    pc: preset.config.patternColor,
    bd: preset.config.showBorder,
  }));

  return writeCookie(
    PRESETS_COOKIE_NAME,
    JSON.stringify({ v: 1, items: compactItems }),
  );
}

export function loadOnboardingSeen(cookieSource) {
  return readCookie(ONBOARDING_COOKIE_NAME, cookieSource) === "1";
}

export function saveOnboardingSeen(seen = true) {
  return writeCookie(ONBOARDING_COOKIE_NAME, seen ? "1" : "0");
}
