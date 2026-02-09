import React from 'react';
import { Nav, Button } from 'react-bootstrap';
import {
    FileUp,
    MessageSquare,
    FileText,
    ChevronLeft,
    ChevronRight,
    Moon,
    Sun,
    Palette,
    Target,
    Brain,
    Scale
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface SidebarProps {
    activeTab: number;
    onTabChange: (index: number) => void;
    isCollapsed: boolean;
    setIsCollapsed: (collapsed: boolean) => void;
}

const navItems = [
    {
        icon: FileUp,
        label: 'Ingestion',
        color: 'var(--primary)',
        bg: 'var(--accent-bg)',
        description: 'Upload & Index'
    },
    {
        icon: MessageSquare,
        label: 'Chat Assistant',
        color: 'var(--primary)',
        bg: 'var(--accent-bg)',
        description: 'AI Research'
    },
    {
        icon: Target,
        label: 'Viability Predictor',
        color: 'var(--primary)',
        bg: 'var(--accent-bg)',
        description: 'Case ROI'
    },
    {
        icon: Brain,
        label: 'Argument Miner',
        color: 'var(--primary)',
        bg: 'var(--accent-bg)',
        description: 'Strategy Discovery'
    },
    {
        icon: FileText,
        label: 'Petition Drafter',
        color: 'var(--primary)',
        bg: 'var(--accent-bg)',
        description: 'Legal Drafting'
    },
];

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, isCollapsed, setIsCollapsed }) => {
    const { theme, setTheme, customColor, setCustomColor } = useTheme();
    const [showPalette, setShowPalette] = React.useState(false);

    const customColors = [
        { name: 'Spectrum', value: 'spectrum', isSpecial: true },
        { name: 'Forest', value: '#10b981' },
        { name: 'Teal', value: '#14b8a6' },
        { name: 'Ocean', value: '#06b6d4' },
        { name: 'Royal', value: '#3b82f6' },
        { name: 'Indigo', value: '#6366f1' },
        { name: 'Purple', value: '#8b5cf6' },
        { name: 'Rose', value: '#f43f5e' },
        { name: 'Crimson', value: '#ef4444' },
        { name: 'Sunset', value: '#f59e0b' },
        { name: 'Amber', value: '#fbbf24' },
        { name: 'Gold', value: '#eab308' },
        { name: 'Slate', value: '#64748b' }
    ];

    const handleColorSelect = (color: string) => {
        setCustomColor(color);
        // Automatically close palette after selection for a cleaner UI
        setTimeout(() => setShowPalette(false), 300);
    };

    return (
        <div className={cn(
            'sidebar d-flex flex-column border-end transition-all duration-300',
            isCollapsed && 'sidebar-collapsed'
        )} style={{ background: 'var(--bg-soft)', borderColor: 'var(--border-color)', width: isCollapsed ? '80px' : '280px' }}>

            {/* Logo Section */}
            <div className="d-flex align-items-center justify-content-between p-4 mb-4">
                {!isCollapsed && (
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="d-flex align-items-center gap-3"
                    >
                        <div className="position-relative">
                            <motion.div
                                animate={{
                                    scale: [1, 1.05, 1],
                                }}
                                transition={{
                                    duration: 4,
                                    repeat: Infinity,
                                    ease: "easeInOut"
                                }}
                                className="p-2 rounded-xl shadow-lg d-flex align-items-center justify-content-center"
                                style={{
                                    background: theme === 'custom' ? `linear-gradient(135deg, ${customColor} 0%, ${customColor}cc 100%)` : 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                                    boxShadow: theme === 'custom' ? `0 8px 24px ${customColor}4d` : '0 8px 24px rgba(99, 102, 241, 0.35)'
                                }}
                            >
                                <Scale size={20} className="text-white" strokeWidth={2.5} />
                            </motion.div>
                            {/* Glow Effect */}
                            <div className="position-absolute w-100 h-100 top-0 start-0 rounded-xl" style={{
                                background: theme === 'custom'
                                    ? `radial-gradient(circle at center, ${customColor}33 0%, transparent 70%)`
                                    : (theme === 'light'
                                        ? 'radial-gradient(circle at center, rgba(99, 102, 241, 0.2) 0%, transparent 70%)'
                                        : 'radial-gradient(circle at center, rgba(99, 102, 241, 0.4) 0%, transparent 70%)'),
                                filter: 'blur(8px)',
                                zIndex: -1
                            }} />
                        </div>
                        <div>
                            <h5 className="mb-0 fw-bold tracking-tight" style={{ color: theme === 'custom' ? customColor : 'var(--text-contrast)', fontSize: '1.2rem' }}>Legal Assistant</h5>
                            <span className="small text-secondary fw-bold" style={{ fontSize: '0.6rem', letterSpacing: '2px', textTransform: 'uppercase' }}>Version 1.2.0</span>
                        </div>
                    </motion.div>
                )}
                {isCollapsed && (
                    <div className="mx-auto position-relative">
                        <motion.div
                            animate={{
                                scale: [1, 1.05, 1],
                            }}
                            transition={{
                                duration: 4,
                                repeat: Infinity,
                                ease: "easeInOut"
                            }}
                            className="p-2 rounded-xl shadow-lg d-flex align-items-center justify-content-center"
                            style={{
                                background: theme === 'custom' ? `linear-gradient(135deg, ${customColor} 0%, ${customColor}cc 100%)` : 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                                boxShadow: theme === 'custom'
                                    ? `0 8px 24px ${customColor}4d`
                                    : (theme === 'light'
                                        ? '0 4px 12px rgba(99, 102, 241, 0.15)'
                                        : '0 8px 24px rgba(99, 102, 241, 0.35)')
                            }}
                        >
                            <Scale size={20} className="text-white" strokeWidth={2.5} />
                        </motion.div>
                        <div className="position-absolute w-100 h-100 top-0 start-0 rounded-xl" style={{
                            background: theme === 'custom'
                                ? `radial-gradient(circle at center, ${customColor}33 0%, transparent 70%)`
                                : (theme === 'light'
                                    ? 'radial-gradient(circle at center, rgba(99, 102, 241, 0.2) 0%, transparent 70%)'
                                    : 'radial-gradient(circle at center, rgba(99, 102, 241, 0.4) 0%, transparent 70%)'),
                            filter: 'blur(8px)',
                            zIndex: -1
                        }} />
                    </div>
                )}
            </div>

            {/* Navigation Section */}
            <div className="px-3 flex-grow-1">
                <Nav className="flex-column gap-1" style={{
                    background: theme === 'light' ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.2)',
                    backdropFilter: 'blur(10px)',
                    borderRadius: '1.25rem',
                    padding: '0.5rem',
                    border: '1px solid var(--border-color)'
                }}>
                    {navItems.map((item, index) => {
                        const isActive = activeTab === index;
                        return (
                            <Nav.Link
                                key={index}
                                className={cn(
                                    'd-flex align-items-center rounded-xl py-2.5 transition-all duration-200',
                                    isCollapsed ? 'px-0 justify-content-center' : 'px-3',
                                    isActive ? 'bg-opacity-10 shadow-sm' : 'opacity-70 hover:opacity-100'
                                )}
                                style={{
                                    background: isActive ? item.bg : 'transparent',
                                    marginBottom: '2px'
                                }}
                                onClick={() => onTabChange(index)}
                            >
                                <div
                                    className={cn(
                                        "flex-shrink-0 d-flex align-items-center justify-content-center rounded-lg transition-all duration-300",
                                        isActive && "shadow-lg scale-105"
                                    )}
                                    style={{
                                        background: isActive ? item.color : 'rgba(255, 255, 255, 0.03)',
                                        color: isActive ? '#fff' : 'var(--text-secondary)',
                                        width: '38px',
                                        height: '38px',
                                        marginRight: isCollapsed ? '0' : '14px'
                                    }}
                                >
                                    <item.icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
                                </div>
                                {!isCollapsed && (
                                    <div className="d-flex flex-column justify-content-center overflow-hidden">
                                        <span
                                            className="fw-bold"
                                            style={{
                                                color: isActive ? (theme === 'light' ? 'var(--primary)' : 'var(--text-contrast)') : 'var(--text-secondary)',
                                                fontSize: '14.5px',
                                                lineHeight: '1.2'
                                            }}
                                        >
                                            {item.label}
                                        </span>
                                        <span
                                            className="text-truncate fw-medium"
                                            style={{
                                                fontSize: '12px',
                                                marginTop: '2px',
                                                opacity: isActive ? 0.95 : 0.7,
                                                color: isActive ? (theme === 'light' ? 'var(--primary)' : 'var(--text-contrast)') : 'var(--text-secondary)'
                                            }}
                                        >
                                            {item.description}
                                        </span>
                                    </div>
                                )}
                            </Nav.Link>
                        );
                    })}
                </Nav>
            </div>

            {/* Footer / Theme Section */}
            <div className={cn("mt-auto p-4 d-flex flex-column gap-3", isCollapsed && "px-2 align-items-center")}>
                <AnimatePresence>
                    {theme === 'custom' && showPalette && (
                        <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className={cn("p-3 rounded-2xl border mb-1 w-100", isCollapsed && "p-2")}
                            style={{
                                background: 'rgba(0,0,0,0.4)',
                                borderColor: 'var(--border-color)',
                                boxShadow: 'inset 0 0 20px rgba(0,0,0,0.2)'
                            }}
                        >
                            {!isCollapsed && (
                                <div className="d-flex justify-content-between align-items-center mb-3 px-1">
                                    <span className="small fw-bold text-uppercase tracking-wider" style={{ fontSize: '10px', color: 'white', opacity: 0.4 }}>Custom Palette</span>
                                    <div className="rounded-circle shadow-sm" style={{
                                        width: '8px',
                                        height: '8px',
                                        background: customColor === 'spectrum' ? 'linear-gradient(45deg, #ff0000, #00ff00, #0000ff)' : customColor,
                                        border: '1px solid rgba(255,255,255,0.2)'
                                    }} />
                                </div>
                            )}
                            <div className={cn(
                                "d-grid gap-2",
                                isCollapsed ? "grid-cols-2" : "grid-cols-4"
                            )} style={{
                                gridTemplateColumns: isCollapsed ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                                display: 'grid'
                            }}>
                                {customColors.map((c) => (
                                    <motion.button
                                        key={c.value}
                                        whileHover={{ scale: 1.15 }}
                                        whileTap={{ scale: 0.9 }}
                                        onClick={() => handleColorSelect(c.value)}
                                        className="rounded-lg border-0 p-0 transition-all w-100"
                                        style={{
                                            background: c.value === 'spectrum' ? 'linear-gradient(45deg, #f43f5e, #3b82f6, #10b981)' : c.value,
                                            aspectRatio: '1',
                                            boxShadow: customColor === c.value ? (c.value === 'spectrum' ? '0 0 12px rgba(255,255,255,0.4)' : `0 0 12px ${c.value}66`) : 'none',
                                            border: customColor === c.value ? '2px solid white' : 'none',
                                            opacity: customColor === c.value ? 1 : 0.8
                                        }}
                                        title={c.name}
                                    />
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <Button
                    className={cn(
                        "p-2 border-0 shadow-none text-secondary hover:text-primary transition-all d-flex align-items-center justify-content-center w-100 mb-1",
                    )}
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    style={{
                        background: theme === 'light' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.03)',
                        borderRadius: '12px',
                        textDecoration: 'none',
                        minHeight: '40px'
                    }}
                >
                    {isCollapsed ? <ChevronRight size={18} /> : (
                        <div className="d-flex align-items-center justify-content-center gap-2 opacity-60 hover:opacity-100">
                            <ChevronLeft size={16} />
                            <span className="small fw-bold text-uppercase tracking-wider" style={{ fontSize: '10px', letterSpacing: '1px' }}>Collapse Sidebar</span>
                        </div>
                    )}
                </Button>

                <div className={cn(
                    "rounded-2xl overflow-hidden w-100",
                )} style={{
                    border: '1px solid var(--border-color)',
                    background: theme === 'light' ? 'rgba(0,0,0,0.03)' : 'rgba(0,0,0,0.3)',
                    boxShadow: theme === 'light' ? 'none' : '0 8px 32px rgba(0,0,0,0.2)'
                }}>
                    <div className={cn("d-flex w-100", isCollapsed ? "flex-column" : "flex-row")}>
                        {[
                            { id: 'custom', icon: Palette, label: 'Custom' },
                            { id: 'dark', icon: Moon, label: 'Ambience' },
                            { id: 'light', icon: Sun, label: 'Ivory' }
                        ].map((t) => (
                            <button
                                key={t.id}
                                className={cn(
                                    "p-2 transition-all border-0 position-relative d-flex flex-column align-items-center justify-content-center outline-none",
                                    !isCollapsed && "flex-grow-1",
                                    theme === t.id ? "text-white scale-100" : "opacity-40 hover:opacity-100 bg-transparent"
                                )}
                                style={{
                                    color: theme === t.id ? '#fff' : 'var(--text-secondary)',
                                    minHeight: '52px',
                                    background: theme === t.id ? 'var(--primary)' : 'transparent',
                                    cursor: 'pointer',
                                    flex: isCollapsed ? '0 0 auto' : '1 1 0'
                                }}
                                onClick={() => {
                                    if (t.id === 'custom' && theme === 'custom') {
                                        setShowPalette(!showPalette);
                                    } else {
                                        setTheme(t.id as any);
                                        // Do not auto-open palette on switch
                                        if (t.id !== 'custom') setShowPalette(false);
                                    }
                                }}
                                title={t.label}
                            >
                                <t.icon size={18} strokeWidth={theme === t.id ? 2.5 : 2} />
                                {!isCollapsed && (
                                    <span className="fw-bold mt-1" style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.label}</span>
                                )}
                                {t.id === 'custom' && theme === 'custom' && (
                                    <div
                                        className="position-absolute bottom-0 start-0 w-100"
                                        style={{ height: '3px', background: 'rgba(255,255,255,0.5)' }}
                                    />
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
