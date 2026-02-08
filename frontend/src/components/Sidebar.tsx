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
import { motion } from 'framer-motion';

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
        color: '#3b82f6', // blue
        bg: 'rgba(59, 130, 246, 0.12)',
        description: 'Upload & Index'
    },
    {
        icon: MessageSquare,
        label: 'Chat Assistant',
        color: '#8b5cf6', // violet
        bg: 'rgba(139, 92, 246, 0.12)',
        description: 'AI Research'
    },
    {
        icon: Target,
        label: 'Viability Predictor',
        color: '#10b981', // emerald
        bg: 'rgba(16, 185, 129, 0.12)',
        description: 'Case ROI'
    },
    {
        icon: Brain,
        label: 'Argument Miner',
        color: '#f59e0b', // amber
        bg: 'rgba(245, 158, 11, 0.12)',
        description: 'Strategy Discovery'
    },
    {
        icon: FileText,
        label: 'Petition Drafter',
        color: '#ec4899', // pink
        bg: 'rgba(236, 72, 153, 0.12)',
        description: 'Legal Drafting'
    },
];

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, isCollapsed, setIsCollapsed }) => {
    const { theme, setTheme } = useTheme();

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
                        <div className="bg-primary p-2 rounded-xl shadow-lg shadow-primary/30 rotate-12">
                            <Scale size={24} className="text-white" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h5 className="mb-0 fw-bold tracking-tight" style={{ color: 'var(--text-contrast)', fontSize: '1.2rem' }}>Legal Assistant</h5>
                            <span className="small text-secondary fw-bold" style={{ fontSize: '0.6rem', letterSpacing: '2px', textTransform: 'uppercase' }}>Version 1.2.0</span>
                        </div>
                    </motion.div>
                )}
                {isCollapsed && (
                    <div className="mx-auto bg-primary p-2 rounded-xl shadow-lg shadow-primary/30">
                        <Scale size={24} className="text-white" strokeWidth={2.5} />
                    </div>
                )}
            </div>

            {/* Navigation Section */}
            <Nav className="flex-column px-3 flex-grow-1 gap-2">
                {navItems.map((item, index) => {
                    const isActive = activeTab === index;
                    return (
                        <Nav.Link
                            key={index}
                            className={cn(
                                'd-flex align-items-center rounded-2xl py-3 transition-all duration-300 border-start border-4',
                                isCollapsed ? 'px-0 justify-content-center' : 'px-3',
                                isActive
                                    ? cn('shadow-lg', !isCollapsed && 'active-nav-item-expanded')
                                    : 'hover-nav-item opacity-80 hover:opacity-100 border-transparent'
                            )}
                            style={{
                                background: isActive ? item.bg : 'transparent',
                                borderLeftColor: isActive ? item.color : 'transparent',
                                paddingLeft: isCollapsed ? '0' : '1.2rem'
                            }}
                            onClick={() => onTabChange(index)}
                        >
                            <div
                                className={cn(
                                    "flex-shrink-0 d-flex align-items-center justify-content-center rounded-xl p-2 transition-all duration-300",
                                    isActive && "scale-110 shadow-lg"
                                )}
                                style={{
                                    background: isActive ? item.color : 'rgba(255,255,255,0.03)',
                                    color: isActive ? '#fff' : 'var(--text-secondary)',
                                    width: '42px',
                                    height: '42px',
                                    marginRight: isCollapsed ? '0' : '16px',
                                    marginLeft: isCollapsed ? '0' : '0',
                                    boxShadow: isActive ? `0 4px 14px ${item.color}44` : 'none'
                                }}
                            >
                                <item.icon size={22} strokeWidth={isActive ? 2.5 : 1.5} />
                            </div>
                            {!isCollapsed && (
                                <div className="d-flex flex-column overflow-hidden">
                                    <span
                                        className={cn("fw-bold font-inter")}
                                        style={{
                                            color: isActive ? item.color : 'var(--text-secondary)',
                                            fontSize: '0.95rem'
                                        }}
                                    >
                                        {item.label}
                                    </span>
                                    <span
                                        className="small opacity-50 fw-medium text-truncate"
                                        style={{ fontSize: '0.7rem', color: isActive ? item.color : 'var(--text-secondary)' }}
                                    >
                                        {item.description}
                                    </span>
                                </div>
                            )}
                        </Nav.Link>
                    );
                })}
            </Nav>

            {/* Footer / Theme Section */}
            <div className="mt-auto p-4 d-flex flex-column gap-4">
                <Button
                    variant="link"
                    className="p-2 border-0 shadow-none text-secondary hover:text-primary transition-all d-flex align-items-center gap-2 justify-content-center"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    style={{ background: 'var(--bg-dark)', borderRadius: '12px' }}
                >
                    {isCollapsed ? <ChevronRight size={20} /> : <><ChevronLeft size={20} /> <span className="small fw-bold uppercase tracking-wider">Collapse Menu</span></>}
                </Button>

                <div className={cn(
                    "glass rounded-2xl p-1.5",
                    isCollapsed ? "mx-auto" : ""
                )} style={{ borderColor: 'var(--border-color)', background: 'var(--bg-dark)' }}>
                    <div className={cn("d-flex gap-1", isCollapsed ? "flex-column" : "justify-content-between")}>
                        {[
                            { id: 'dark', icon: Moon, label: 'Ambience' },
                            { id: 'light', icon: Sun, label: 'Ivory' },
                            { id: 'custom', icon: Palette, label: 'Forest' }
                        ].map((t) => (
                            <Button
                                key={t.id}
                                variant="link"
                                size="sm"
                                className={cn(
                                    "p-2 rounded-xl transition-all border-0 position-relative group",
                                    theme === t.id ? "bg-primary text-white shadow-lg shadow-primary/20" : "opacity-40 hover:opacity-100"
                                )}
                                style={{ color: theme === t.id ? '#fff' : 'var(--text-secondary)' }}
                                onClick={() => setTheme(t.id as any)}
                                title={t.label}
                            >
                                <t.icon size={18} strokeWidth={2} />
                                {theme === t.id && !isCollapsed && (
                                    <motion.div
                                        layoutId="activeTheme"
                                        className="position-absolute bottom-0 start-50 translate-middle-x bg-white rounded-full"
                                        style={{ width: '4px', height: '4px', marginBottom: '-8px' }}
                                    />
                                )}
                            </Button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
