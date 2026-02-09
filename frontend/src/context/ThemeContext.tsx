import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'dark' | 'light' | 'custom';

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    customColor: string;
    setCustomColor: (color: string) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [theme, setTheme] = useState<Theme>(() => {
        return (localStorage.getItem('theme') as Theme) || 'custom';
    });

    const [customColor, setCustomColor] = useState(() => {
        return localStorage.getItem('customColor') || '#6366f1'; // Default to static Indigo (Pleasant RGB)
    });

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);

        if (theme === 'custom' && customColor === 'spectrum') {
            document.documentElement.setAttribute('data-dynamic-theme', 'active');
            // Remove manual property overrides to let CSS animation take over
            document.documentElement.style.removeProperty('--primary');
            document.documentElement.style.removeProperty('--primary-hover');
            document.documentElement.style.removeProperty('--accent-bg');
            document.documentElement.style.removeProperty('--border-color');
            document.documentElement.style.removeProperty('--pill-bg');
            document.documentElement.style.removeProperty('--text-accent');
            document.documentElement.style.removeProperty('--glow-color');
        } else if (theme === 'custom') {
            document.documentElement.removeAttribute('data-dynamic-theme');
            document.documentElement.style.setProperty('--primary', customColor);
            document.documentElement.style.setProperty('--primary-hover', customColor + 'dd');
            document.documentElement.style.setProperty('--accent-bg', customColor + '1f');
            document.documentElement.style.setProperty('--border-color', customColor + '26');
            document.documentElement.style.setProperty('--pill-bg', customColor + '0d');
            document.documentElement.style.setProperty('--text-accent', customColor);
            document.documentElement.style.setProperty('--glow-color', customColor + '66');
            localStorage.setItem('customColor', customColor);
        } else {
            document.documentElement.removeAttribute('data-dynamic-theme');
            // Reset styles when not on custom theme to let CSS take over
            document.documentElement.style.removeProperty('--primary');
            document.documentElement.style.removeProperty('--primary-hover');
            document.documentElement.style.removeProperty('--accent-bg');
            document.documentElement.style.removeProperty('--border-color');
            document.documentElement.style.removeProperty('--pill-bg');
            document.documentElement.style.removeProperty('--text-accent');
            document.documentElement.style.removeProperty('--glow-color');
        }
    }, [theme, customColor]);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, customColor, setCustomColor }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used within ThemeProvider');
    return context;
};
