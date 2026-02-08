import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Button, Form, Badge, Spinner } from 'react-bootstrap';
import {
    Send,
    Trash2,
    Plus,
    ShieldCheck,
    AlertTriangle,
    Shield,
    BookOpen,
    User,
    Bot,
    Scale,
    Gavel
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTheme } from '../context/ThemeContext';
import CitationCard from './ChatBot/CitationCard';
import SourceCard, { GroupedSource } from './ChatBot/SourceCard';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface Citation {
    chunk_id: string;
    score: number;
    text: string;
    source: string;
    metadata: any;
}

interface Message {
    role: 'user' | 'assistant';
    content: string;
    citations?: Citation[];
    sources?: GroupedSource[];
    guardrail_actions?: string[];
    timestamp: Date;
}

const formatMessage = (text: string) => {
    if (!text) return text;
    // Highlight citations like "Section 117(O)" or "Act of 19XX"
    const citationRegex = /(\b(?:Section|Act|Article|Art|Order|Rule|Schedule)\b(?:\s+[0-9A-Z\(\)]+)+(?:\s+of\s+the\s+[^.,;]+)?)/g;
    const parts = text.split(/(\*\*[^\*]+\*\*)/g);

    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} style={{ color: '#FFFFFF' }}>{part.slice(2, -2)}</strong>;
        }

        const subParts = part.split(citationRegex);
        return subParts.map((subPart, si) => {
            if (citationRegex.test(subPart)) {
                return <span key={`${i}-${si}`} className="citation-highlight">{subPart}</span>;
            }
            return <span key={`${i}-${si}`}>{subPart}</span>;
        });
    });
};

const ChatAssistantPage: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const { theme } = useTheme();
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (messages.length > 0) {
            scrollToBottom();
        }
    }, [messages, isLoading]);

    useEffect(() => {
        const createSession = async () => {
            try {
                const response = await fetch('http://localhost:8000/api/chat/session');
                const data = await response.json();
                setSessionId(data.session_id);
            } catch (error) {
                console.error('Failed to create session:', error);
            }
        };
        createSession();
    }, []);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'inherit';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [input]);

    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3');
        audioRef.current.load();
        audioRef.current.volume = 0.3;
    }, []);

    const playSystemSound = () => {
        if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(err => {
                console.debug('Audio play blocked/skipped:', err);
                const unlockAudio = () => {
                    audioRef.current?.play();
                    window.removeEventListener('click', unlockAudio);
                };
                window.addEventListener('click', unlockAudio);
            });
        }
    };

    const handleSend = async () => {
        if (!input.trim() || !sessionId || isLoading) return;

        const userMessage: Message = {
            role: 'user',
            content: input.trim(),
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await fetch('http://localhost:8000/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: sessionId,
                    message: userMessage.content,
                }),
            });

            const data = await response.json();
            const assistantMessage: Message = {
                role: 'assistant',
                content: data.answer,
                citations: data.citations,
                sources: data.sources,
                guardrail_actions: data.guardrail_actions,
                timestamp: new Date(),
            };

            setMessages(prev => [...prev, assistantMessage]);
            playSystemSound();
        } catch (error) {
            console.error('Chat error:', error);
            const errorMessage: Message = {
                role: 'assistant',
                content: 'Sorry, I encountered an error. Please try again.',
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMessage]);
            playSystemSound();
        } finally {
            setIsLoading(false);
        }
    };

    const handleClear = async () => {
        if (!sessionId) return;
        try {
            await fetch(`http://localhost:8000/api/chat/session/${sessionId}`, {
                method: 'DELETE',
            });
            setMessages([]);
        } catch (error) {
            console.error('Failed to clear session:', error);
        }
    };

    const handleNewChat = async () => {
        try {
            if (sessionId) {
                await fetch(`http://localhost:8000/api/chat/session/${sessionId}`, {
                    method: 'DELETE',
                });
            }
            const response = await fetch('http://localhost:8000/api/chat/session');
            const data = await response.json();
            setSessionId(data.session_id);
            setMessages([]);
        } catch (error) {
            console.error('Failed to start new chat:', error);
        }
    };

    const copyCitation = (text: string) => {
        navigator.clipboard.writeText(text);
    };

    return (
        <div className="d-flex flex-column vh-100 position-relative font-inter" style={{
            background: theme === 'light'
                ? 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)'
                : 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.9) 50%, rgba(15, 23, 42, 0.95) 100%)',
            backdropFilter: 'blur(20px)'
        }}>
            {/* Premium Header with Gradient */}
            <motion.header
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="glass-header px-5 py-4 d-flex align-items-center justify-content-between sticky-top z-50 position-relative overflow-hidden"
                style={{
                    background: theme === 'light'
                        ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(241, 245, 249, 0.8) 100%)'
                        : 'linear-gradient(135deg, #1E293B 0%, #0B0F1A 100%)', // Mesh Gradient Base
                    backdropFilter: 'blur(20px)',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.4)',
                    paddingRight: '320px',
                    paddingLeft: '50px' // Clear sidebar alignment
                }}
            >
                {/* Animated Background Shimmer */}
                <motion.div
                    className="position-absolute w-100 h-100"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
                    style={{
                        background: 'linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.1), transparent)',
                        pointerEvents: 'none'
                    }}
                />

                <div className="d-flex align-items-center gap-4 position-relative">
                    <motion.div
                        animate={{
                            scale: [1, 1.05, 1],
                        }}
                        transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: "easeInOut"
                        }}
                        className="p-3 rounded-2xl d-flex align-items-center justify-content-center position-relative shadow-2xl"
                        style={{
                            background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                            border: '1px solid rgba(255, 255, 255, 0.1)'
                        }}
                    >
                        <Scale size={24} strokeWidth={2.5} style={{ color: '#FFFFFF' }} className="position-relative z-10" />
                        <div
                            className="position-absolute w-100 h-100 rounded-2xl"
                            style={{
                                background: 'inherit',
                                filter: 'blur(15px)',
                                opacity: 0.5,
                                zIndex: 0
                            }}
                        />
                    </motion.div>
                    <div className="d-flex flex-column">
                        <div className="d-flex align-items-center gap-2">
                            <h2 className="fw-bold mb-0 m-0" style={{ color: theme === 'light' ? 'var(--text-main)' : '#FFFFFF', letterSpacing: '0.5px' }}>
                                Chat Assistant
                            </h2>
                            <div className="rounded-circle" style={{ width: '4px', height: '4px', background: theme === 'light' ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.3)' }} />
                            <span className="small fw-bold text-uppercase tracking-widest text-primary" style={{ fontSize: '10px' }}>
                                Neural Engine Active
                            </span>
                            <span className="text-secondary opacity-50 mx-1">•</span>
                            <span className="small opacity-70" style={{ color: theme === 'light' ? 'var(--text-secondary)' : '#94a3b8', fontSize: '11px' }}>Session {sessionId?.slice(0, 8)}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2 mt-1">
                            <div className="rounded-circle" style={{ width: '6px', height: '6px', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
                            <span className="small opacity-60 fw-medium" style={{ fontSize: '11px', color: theme === 'light' ? 'var(--text-secondary)' : 'rgba(255, 255, 255, 0.6)' }}>JUDICIAL PROTOCOL OPERATIONAL</span>
                        </div>
                    </div>
                </div>

                <div className="d-flex align-items-center gap-3 position-relative" style={{ marginLeft: '-150px' }}>
                    <Button
                        variant="link"
                        size="sm"
                        onClick={handleClear}
                        className="d-flex align-items-center gap-2 rounded-xl px-4 py-2.5 transition-all fw-bold text-decoration-none border"
                        style={{
                            background: 'transparent',
                            color: theme === 'light' ? 'var(--text-secondary)' : 'rgba(255,255,255,0.6)',
                            borderColor: theme === 'light' ? 'var(--border-color)' : 'rgba(255,255,255,0.1)',
                            transition: 'all 0.3s ease'
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.color = '#F43F5E';
                            e.currentTarget.style.borderColor = 'rgba(244, 63, 94, 0.4)';
                            e.currentTarget.style.background = 'rgba(244, 63, 94, 0.05)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.color = theme === 'light' ? 'var(--text-secondary)' : 'rgba(255,255,255,0.6)';
                            e.currentTarget.style.borderColor = theme === 'light' ? 'var(--border-color)' : 'rgba(255,255,255,0.1)';
                            e.currentTarget.style.background = 'transparent';
                        }}
                    >
                        <Trash2 size={16} strokeWidth={2.5} />
                        <span>Clear Session</span>
                    </Button>
                    <Button
                        variant={theme === 'light' ? 'outline-primary' : 'primary'}
                        size="sm"
                        onClick={handleNewChat}
                        className="rounded-xl px-4 py-2.5 d-flex align-items-center gap-2 fw-bold shadow-lg shadow-primary/20 transition-all hover-translate-y-1"
                        style={{
                            background: theme === 'light' ? 'rgba(99, 102, 241, 0.1)' : undefined,
                            borderColor: theme === 'light' ? 'var(--primary)' : 'transparent',
                            color: theme === 'light' ? 'var(--primary)' : '#FFFFFF'
                        }}
                    >
                        <Plus size={18} strokeWidth={2.5} />
                        New Inquiry
                    </Button>
                </div>
            </motion.header>

            {/* Chat Area */}
            <main className="flex-grow-1 overflow-auto p-4 p-md-5 d-flex flex-column gap-5 scroll-smooth custom-scrollbar">
                {messages.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className="my-auto text-center fade-in max-w-3xl mx-auto px-4"
                    >
                        <div className="position-relative d-inline-block mb-5">
                            <motion.div
                                animate={{
                                    scale: [1, 1.05, 1],
                                    rotate: [0, 5, -5, 0]
                                }}
                                transition={{
                                    duration: 4,
                                    repeat: Infinity,
                                    ease: "easeInOut"
                                }}
                                className="p-6 rounded-circle d-inline-flex position-relative"
                                style={{
                                    background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                                    boxShadow: theme === 'light'
                                        ? '0 10px 40px rgba(99, 102, 241, 0.2)'
                                        : '0 20px 60px rgba(99, 102, 241, 0.5), 0 0 80px rgba(139, 92, 246, 0.3)'
                                }}
                            >
                                <Scale size={72} className="text-white" strokeWidth={1.8} />
                                <motion.div
                                    className="position-absolute rounded-circle"
                                    initial={{ scale: 1, opacity: 0.4 }}
                                    animate={{ scale: 1.6, opacity: 0 }}
                                    transition={{ repeat: Infinity, duration: 2, ease: "easeOut" }}
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        border: `3px solid ${theme === 'light' ? 'rgba(99, 102, 241, 0.15)' : '#6366F1'}`,
                                        top: 0,
                                        left: 0
                                    }}
                                />
                            </motion.div>
                        </div>

                        <h1 className="display-5 fw-bold mb-4 tracking-tighter position-relative d-inline-block">
                            <span style={{
                                color: theme === 'light' ? 'var(--text-contrast)' : 'transparent',
                                background: theme === 'light'
                                    ? 'none'
                                    : 'linear-gradient(135deg, #F1F5F9 0%, #CBD5E1 100%)',
                                WebkitBackgroundClip: theme === 'light' ? 'none' : 'text',
                                WebkitTextFillColor: theme === 'light' ? 'var(--text-contrast)' : 'transparent',
                                backgroundClip: theme === 'light' ? 'none' : 'text'
                            }}>
                                Legal Research Intelligence
                            </span>
                        </h1>

                        <p className="h4 fw-medium mb-5 px-4" style={{
                            lineHeight: '1.7',
                            color: 'var(--text-secondary)',
                            maxWidth: '700px',
                            margin: '0 auto 2rem'
                        }}>
                            Advanced neural search across <span className="text-primary fw-bold">10,000+</span> judicial records.
                            Ask about statutes, case law, or procedural protocols for instant insights.
                        </p>

                        <div className="d-flex flex-wrap justify-content-center gap-3 mb-5">
                            {[
                                { label: 'Supreme Court', icon: <Scale size={14} />, color: 'var(--primary)' },
                                { label: 'High Courts', icon: <Gavel size={14} />, color: 'var(--primary)' },
                                { label: 'Acts & Statutes', icon: <BookOpen size={14} />, color: 'var(--primary)' },
                                { label: 'Guardrails Active', icon: <ShieldCheck size={14} />, color: 'var(--primary)' }
                            ].map((item, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.1 * (i + 1), duration: 0.4 }}
                                >
                                    <Badge
                                        className="px-4 py-2.5 fw-semibold rounded-pill d-flex align-items-center gap-2 border"
                                        style={{
                                            background: 'var(--pill-bg)',
                                            color: 'var(--text-main)',
                                            fontSize: '13px',
                                            letterSpacing: '0.3px',
                                            borderColor: 'var(--border-color)',
                                            backdropFilter: 'blur(4px)'
                                        }}
                                    >
                                        <span style={{ color: item.color }}>{item.icon}</span>
                                        {item.label}
                                    </Badge>
                                </motion.div>
                            ))}
                        </div>

                        <div className="mt-5">
                            <p className="small fw-bold text-uppercase tracking-widest mb-4" style={{
                                color: 'var(--text-secondary)',
                                fontSize: '12px',
                                letterSpacing: '2px'
                            }}>
                                Popular Queries
                            </p>
                            <div className="d-flex flex-wrap justify-content-center gap-3">
                                {[
                                    { text: "SC Judgments on Adverse Possession", icon: <Scale size={16} /> },
                                    { text: "Analyze PMLA Section 45 Conditions", icon: <Shield size={16} /> },
                                    { text: "Procedures for 482 Quashing", icon: <Gavel size={16} /> }
                                ].map((prompt, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: 0.2 + (i * 0.1), duration: 0.4 }}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.98 }}
                                    >
                                        <Button
                                            variant="outline-secondary"
                                            className="rounded-2xl px-5 py-3.5 transition-all fw-semibold d-flex align-items-center gap-3 shadow-sm"
                                            style={{
                                                background: 'var(--bg-card)',
                                                color: 'var(--text-main)',
                                                border: '1px solid var(--border-color)',
                                                fontSize: '14px'
                                            }}
                                            onClick={() => setInput(prompt.text)}
                                        >
                                            <div className="p-2 rounded-lg" style={{ background: 'var(--accent-bg)', color: 'var(--primary)' }}>
                                                {prompt.icon}
                                            </div>
                                            {prompt.text}
                                        </Button>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}

                <AnimatePresence initial={false}>
                    {messages.map((msg, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.4, ease: "easeOut" }}
                            className={cn(
                                "d-flex flex-column",
                                msg.role === 'user' ? "align-items-end" : "align-items-start"
                            )}
                        >
                            <div
                                className={cn(
                                    "p-4.5 rounded-2xl position-relative",
                                    msg.role === 'user'
                                        ? "text-white max-w-3xl rounded-tr-none shadow-2xl"
                                        : "max-w-4xl rounded-tl-none border shadow-xl"
                                )}
                                style={{
                                    background: msg.role === 'user'
                                        ? 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' // Indigo to Violet
                                        : 'rgba(30, 41, 59, 0.6)', // Dark glass
                                    backdropFilter: msg.role === 'assistant' ? 'blur(12px)' : 'none',
                                    borderColor: msg.role === 'assistant' ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                                    color: '#F1F5F9'
                                }}
                            >
                                <div className={cn(
                                    "d-flex align-items-center gap-2 mb-3 small fw-bold text-uppercase tracking-widest",
                                    msg.role === 'user' ? "text-white text-opacity-70" : "text-primary opacity-80"
                                )}>
                                    {msg.role === 'user' ? <User size={13} strokeWidth={2.5} /> : <Bot size={13} strokeWidth={2.5} />}
                                    {msg.role === 'user' ? 'Senior Counsel' : 'Agent Intel'}
                                </div>
                                <div className={cn(
                                    "message-content",
                                    msg.role === 'user' ? "fw-medium" : "fw-medium"
                                )} style={{ whiteSpace: 'pre-wrap', fontSize: '1.05rem', lineHeight: '1.7', color: 'inherit' }}>
                                    {formatMessage(msg.content)}
                                </div>

                                {msg.guardrail_actions && msg.guardrail_actions.length > 0 && (
                                    <div className="mt-4 pt-3 border-top d-flex flex-wrap gap-2" style={{ borderColor: 'var(--border-color)' }}>
                                        {msg.guardrail_actions.map((action, aidx) => {
                                            const isError = /Blocked|Violation|Safety|Injection/.test(action);
                                            const isSuccess = /Verified|Citation/.test(action);
                                            const isWarning = /Redacted/.test(action);

                                            return (
                                                <Badge
                                                    key={aidx}
                                                    bg={isError ? "danger" : isSuccess ? "success" : isWarning ? "warning" : "secondary"}
                                                    className="d-flex align-items-center gap-1.5 rounded-pill fw-semibold px-2.5 py-1.5 bg-opacity-10 border shadow-sm"
                                                    style={{ fontSize: '11px', borderColor: 'var(--border-color)', color: 'var(--text-main)', background: 'var(--accent-bg)' }}
                                                >
                                                    {isError ? <AlertTriangle size={12} strokeWidth={2.5} /> : isSuccess ? <ShieldCheck size={12} strokeWidth={2.5} /> : <Shield size={12} strokeWidth={2.5} />}
                                                    {action.toUpperCase()}
                                                </Badge>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {msg.role === 'assistant' && ((msg.sources && msg.sources.length > 0) || (msg.citations && msg.citations.length > 0)) && (
                                <div className="mt-4 ms-2 w-100 ps-4 border-start" style={{ maxWidth: '90%', borderColor: 'var(--border-color)' }}>
                                    <div className="d-flex align-items-center gap-2 mb-3 small fw-bold text-uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
                                        <div className="p-1.5 rounded-lg border d-flex align-items-center justify-content-center" style={{ background: 'var(--accent-bg)', borderColor: 'var(--border-color)' }}>
                                            <BookOpen size={14} className="text-primary" />
                                        </div>
                                        Cognitive Grounding: {msg.sources?.length || msg.citations?.length} Primary References
                                    </div>
                                    <Row className="g-4">
                                        {msg.sources?.map((source, sidx) => (
                                            <Col key={sidx} xs={12} lg={6}>
                                                <SourceCard source={source} onCopy={copyCitation} />
                                            </Col>
                                        ))}
                                        {(!msg.sources || msg.sources.length === 0) && msg.citations?.map((citation, cidx) => (
                                            <Col key={cidx} xs={12} lg={6}>
                                                <CitationCard citation={citation} onCopy={copyCitation} />
                                            </Col>
                                        ))}
                                    </Row>
                                </div>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>

                {isLoading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="d-flex align-items-center gap-3 ms-2 mb-4"
                    >
                        <div className="glass p-3.5 rounded-2xl border shadow-lg d-flex align-items-center gap-3" style={{ borderColor: 'rgba(255, 255, 255, 0.1)', background: 'rgba(30, 41, 59, 0.4)', backdropFilter: 'blur(12px)' }}>
                            <Spinner animation="grow" size="sm" variant="primary" />
                            <span className="small fw-semibold tracking-wide" style={{ color: '#F1F5F9' }}>Orchestrating Knowledge Retrieval...</span>
                        </div>
                    </motion.div>
                )}

                <div ref={messagesEndRef} className="pb-5" />
            </main>

            <footer className="p-4 p-md-5 pt-0 mt-auto position-sticky bottom-0 z-50">
                <div className="max-w-5xl mx-auto position-relative">
                    <div className="glass rounded-2xl p-2.5 d-flex align-items-end gap-3 shadow-3xl border transition-all active-input-glow" style={{ borderColor: 'rgba(255, 255, 255, 0.1)', background: 'rgba(30, 41, 59, 0.7)', backdropFilter: 'blur(16px)' }}>
                        <div className="flex-grow-1 position-relative">
                            <Form.Control
                                as="textarea"
                                ref={textareaRef}
                                rows={1}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSend();
                                    }
                                }}
                                placeholder="Describe case facts or cite sections for intelligence extraction..."
                                className="bg-transparent border-0 shadow-none py-3 px-4 resize-none font-inter"
                                style={{ minHeight: '52px', maxHeight: '250px', fontSize: '1.05rem', lineHeight: '1.6', color: 'var(--text-contrast)' }}
                                disabled={isLoading}
                            />
                        </div>
                        <Button
                            variant="primary"
                            disabled={!input.trim() || isLoading}
                            onClick={handleSend}
                            className="rounded-xl p-0 d-flex align-items-center justify-content-center shadow-lg shadow-primary/20 transition-all hover-scale-110 active-scale-95"
                            style={{ width: '48px', height: '48px', flexShrink: 0 }}
                        >
                            {isLoading ? <Spinner animation="border" size="sm" /> : <Send size={22} strokeWidth={2.5} />}
                        </Button>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default ChatAssistantPage;
