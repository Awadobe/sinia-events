export const THEME_COLOR_HEX: Record<string, string> = {
    slate: '#524E47',
    rose: '#C25A6A',
    orange: '#D95D39',
    amber: '#C58225',
    emerald: '#2F7D57',
    sky: '#2A7898',
    indigo: '#4353B7',
    violet: '#6D4BA6',
    pink: '#C4537B',
    red: '#C23B3B',
    cyan: '#247B86',
    teal: '#246B62',
    lime: '#5A8528',
    yellow: '#B8891F',
    fuchsia: '#9C3B8E',
    burgundy: '#88243E',
    navy: '#253D73',
    brown: '#8A522B',
    zinc: '#141311',
};

export const THEME_STYLE_CONFIG: Record<string, {
    pageBackground: string;
    headerBackground: string;
    isDark: boolean;
}> = {
    minimal: {
        pageBackground: '#FAF9F5',
        headerBackground: 'rgba(250, 249, 245, 0.90)',
        isDark: false,
    },
    quantum: {
        pageBackground: '#F4F2EC',
        headerBackground: 'rgba(244, 242, 236, 0.90)',
        isDark: false,
    },
    warp: {
        pageBackground: '#141311',
        headerBackground: 'rgba(20, 19, 17, 0.92)',
        isDark: true,
    },
    confetti: {
        pageBackground: '#F9F5F2',
        headerBackground: 'rgba(249, 245, 242, 0.90)',
        isDark: false,
    },
    pattern: {
        pageBackground: '#F4F7F4',
        headerBackground: 'rgba(244, 247, 244, 0.90)',
        isDark: false,
    },
    seasonal: {
        pageBackground: '#FBF5F0',
        headerBackground: 'rgba(251, 245, 240, 0.90)',
        isDark: false,
    },
};

export const THEME_FONT_FAMILY: Record<string, string> = {
    standard: "var(--font-inter), ui-sans-serif, system-ui, -apple-system, sans-serif",
    classic: "var(--font-instrument-serif), Georgia, 'Times New Roman', serif",
    technical: "ui-monospace, SFMono-Regular, Menlo, monospace",
    display: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
};

export type ResolvedTheme = {
    primary: string;
    fontFamily: string;
    pageBackground: string;
    headerBackground: string;
    isDark: boolean;
    text: string;
    textMuted: string;
    cardBackground: string;
    cardBorder: string;
};

export function resolveTheme(opts: {
    color?: string | null;
    style?: string | null;
    font?: string | null;
    mode?: string | null;
}): ResolvedTheme {
    const color = opts.color || 'zinc';
    const style = opts.style || 'minimal';
    const font = opts.font || 'standard';
    const mode = opts.mode || 'light';

    const styleConfig = THEME_STYLE_CONFIG[style] || THEME_STYLE_CONFIG.minimal;
    const primary = THEME_COLOR_HEX[color] || '#141311';
    const isDark = mode === 'dark' || styleConfig.isDark;

    return {
        primary,
        fontFamily: THEME_FONT_FAMILY[font] || THEME_FONT_FAMILY.standard,
        pageBackground: isDark ? '#141311' : styleConfig.pageBackground,
        headerBackground: isDark ? 'rgba(20, 19, 17, 0.90)' : styleConfig.headerBackground,
        isDark,
        text: isDark ? '#FAF9F5' : '#141311',
        textMuted: isDark ? '#C8C3B8' : '#524E47',
        cardBackground: isDark ? '#1E1D1A' : '#FFFFFF',
        cardBorder: isDark ? 'rgba(250, 249, 245, 0.14)' : 'rgba(20, 19, 17, 0.10)',
    };
}
