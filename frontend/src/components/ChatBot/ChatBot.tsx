import React, { useState, useEffect, useRef } from 'react';
import { Button, Form, Spinner, Badge } from 'react-bootstrap';
import {
    X,
    Send,
    RotateCcw,
    Shield,
    Bot,
    Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { GroupedSource } from './SourceCard';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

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
    const parts = text.split(/(\*\*[^\*]+\*\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        return <span key={i}>{part}</span>;
    });
};

const ChatBot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { theme } = useTheme();
    const [sessionId, setSessionId] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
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
        } catch (error) {
            console.error('Chat error:', error);
            const errorMessage: Message = {
                role: 'assistant',
                content: 'Sorry, I encountered an error.',
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMessage]);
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

    return (
        <>
            {/* Floating Toggle */}
            <AnimatePresence>
                {!isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8, y: 20 }}
                        whileHover={{ scale: 1.08, y: -5 }}
                        whileTap={{ scale: 0.92 }}
                        className="position-fixed"
                        style={{ bottom: '40px', right: '40px', zIndex: 1000 }}
                    >
                        <div className="position-relative">
                            {/* Outer Breathing Rings */}
                            <motion.div
                                animate={{
                                    scale: [1, 1.4, 1],
                                    opacity: [0.3, 0, 0.3],
                                }}
                                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                                className="position-absolute rounded-circle"
                                style={{
                                    inset: '-12px',
                                    border: '2px solid var(--primary)',
                                    opacity: 0.2
                                }}
                            />
                            <motion.div
                                animate={{
                                    scale: [1, 1.6, 1],
                                    opacity: [0.2, 0, 0.2],
                                }}
                                transition={{ duration: 3, repeat: Infinity, delay: 1, ease: "easeInOut" }}
                                className="position-absolute rounded-circle"
                                style={{
                                    inset: '-12px',
                                    border: '1px solid #8B5CF6',
                                    opacity: 0.1
                                }}
                            />

                            <Button
                                variant="primary"
                                className="rounded-circle p-0 d-flex align-items-center justify-content-center border-0 position-relative overflow-hidden"
                                style={{
                                    width: '72px',
                                    height: '72px',
                                    background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                                    boxShadow: '0 10px 40px rgba(99, 102, 241, 0.4), 0 0 20px rgba(139, 92, 246, 0.2)',
                                    zIndex: 10
                                }}
                                onClick={() => setIsOpen(true)}
                            >
                                <div className="position-relative z-10">
                                    <Bot size={32} strokeWidth={2.2} className="text-white" />
                                    <motion.div
                                        animate={{
                                            scale: [1, 1.2, 1],
                                            opacity: [1, 0.7, 1]
                                        }}
                                        transition={{ duration: 2, repeat: Infinity }}
                                        className="position-absolute"
                                        style={{ top: '-4px', right: '-8px' }}
                                    >
                                        <Sparkles size={16} fill="white" className="text-white" />
                                    </motion.div>
                                </div>

                                {/* Animated Glint/Shine */}
                                <motion.div
                                    animate={{
                                        x: ['-200%', '200%'],
                                        rotate: [25, 25]
                                    }}
                                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", repeatDelay: 1 }}
                                    className="position-absolute w-50 h-200"
                                    style={{
                                        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                                        top: '-50%',
                                        left: '25%'
                                    }}
                                />

                                {/* Inner Ambient Glow */}
                                <motion.div
                                    animate={{
                                        scale: [1, 1.1, 1],
                                        opacity: [0.4, 0.6, 0.4],
                                    }}
                                    transition={{ duration: 3, repeat: Infinity }}
                                    className="position-absolute w-100 h-100"
                                    style={{ background: 'radial-gradient(circle, white 0%, transparent 70%)', opacity: 0.3 }}
                                />
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Chat Window */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 40, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 40, scale: 0.95 }}
                        className="position-fixed glass shadow-3xl overflow-hidden d-flex flex-column border"
                        style={{
                            bottom: '32px',
                            right: '32px',
                            width: '420px',
                            height: '650px',
                            zIndex: 1001,
                            borderRadius: '28px',
                            borderColor: 'var(--border-color)',
                            background: theme === 'light' ? 'var(--bg-soft)' : 'var(--glass-bg)'
                        }}
                    >
                        {/* Header */}
                        <div className="px-4 py-3.5 d-flex align-items-center justify-content-between" style={{ background: theme === 'light' ? 'rgba(59, 130, 246, 0.05)' : 'rgba(59, 130, 246, 0.08)' }}>
                            <div className="d-flex align-items-center gap-3">
                                <div className="position-relative">
                                    <div className="bg-primary bg-opacity-10 p-2 rounded-xl border border-primary border-opacity-20 position-relative z-10">
                                        <Bot size={20} className="text-primary" strokeWidth={2.5} />
                                    </div>
                                    <div className="position-absolute w-100 h-100 top-0 start-0" style={{
                                        background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)',
                                        filter: 'blur(8px)',
                                        opacity: theme === 'light' ? 0.2 : 0.5
                                    }} />
                                </div>
                                <div>
                                    <h6 className="mb-0 fw-bold tracking-tight" style={{ color: 'var(--text-contrast)' }}>Legal Assistant AI</h6>
                                    <div className="d-flex align-items-center gap-1.5">
                                        <span className="bg-success rounded-circle" style={{ width: 6, height: 6 }}></span>
                                        <span className="small fw-semibold uppercase" style={{ fontSize: '10px', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Operational</span>
                                    </div>
                                </div>
                            </div>
                            <div className="d-flex gap-2">
                                <Button variant="link" size="sm" className="text-secondary hover:text-primary transition-all p-1.5 rounded-lg bg-white bg-opacity-0 hover:bg-opacity-5" onClick={handleClear} title="Reset">
                                    <RotateCcw size={16} strokeWidth={2} />
                                </Button>
                                <Button variant="link" size="sm" className="text-secondary hover:text-primary transition-all p-1.5 rounded-lg bg-white bg-opacity-0 hover:bg-opacity-5" onClick={() => setIsOpen(false)}>
                                    <X size={20} strokeWidth={2} />
                                </Button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-grow-1 overflow-auto p-4 d-flex flex-column gap-4 scroll-smooth custom-scrollbar">
                            {messages.length === 0 && (
                                <div className="text-center my-auto transition-all fade-in px-4">
                                    <div className="position-relative d-inline-flex mb-4">
                                        <motion.div
                                            animate={{
                                                scale: [1, 1.1, 1],
                                                rotate: [0, 5, -5, 0]
                                            }}
                                            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                                            className="bg-primary bg-opacity-10 p-4 rounded-circle d-flex align-items-center justify-content-center position-relative z-10 border border-primary border-opacity-10"
                                        >
                                            <Bot size={48} className="text-primary opacity-60" strokeWidth={1.5} />
                                        </motion.div>
                                        <div className="position-absolute w-150 h-150 top-1/2 start-1/2 translate-middle" style={{
                                            background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)',
                                            filter: 'blur(25px)',
                                            width: '120px',
                                            height: '120px',
                                            opacity: theme === 'light' ? 0.15 : 0.3
                                        }} />
                                    </div>
                                    <h5 className="fw-bold mb-2" style={{ color: 'var(--text-contrast)' }}>How can I help you?</h5>
                                    <p className="small fw-medium px-2" style={{ color: 'var(--text-secondary)' }}>Ask about statutes, case laws, or procedural protocols for immediate assistance.</p>
                                </div>
                            )}

                            {messages.map((msg, idx) => (
                                <div key={idx} className={cn(
                                    "d-flex flex-column",
                                    msg.role === 'user' ? "align-items-end" : "align-items-start"
                                )}>
                                    <div className={cn(
                                        "p-2 font-inter fw-medium"
                                    )} style={{
                                        maxWidth: '90%',
                                        fontSize: '0.95rem',
                                        lineHeight: '1.5',
                                        color: 'var(--text-main)'
                                    }}>
                                        {formatMessage(msg.content)}

                                        {msg.guardrail_actions && msg.guardrail_actions.length > 0 && (
                                            <div className="mt-3 pt-2 border-top border-white border-opacity-10 d-flex flex-wrap gap-2">
                                                {msg.guardrail_actions.map((action, aidx) => (
                                                    <Badge key={aidx} className="text-secondary border border-white border-opacity-5 fw-bold rounded-pill" style={{ fontSize: '10px', letterSpacing: '0.02em', background: 'var(--pill-bg)' }}>
                                                        {action}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {msg.role === 'assistant' && (msg.sources?.length || msg.citations?.length) ? (
                                        <div className="mt-2 ms-2 small text-primary fw-bold d-flex align-items-center gap-1.5 opacity-80" style={{ fontSize: '0.7rem' }}>
                                            <Shield size={12} strokeWidth={2.5} />
                                            COGNITIVE GROUNDING: {msg.sources?.length || msg.citations?.length} SOURCES
                                        </div>
                                    ) : null}
                                </div>
                            ))}

                            {isLoading && (
                                <div className="d-flex align-items-center gap-3 ms-1 py-1">
                                    <Spinner animation="grow" size="sm" variant="primary" className="opacity-70" />
                                    <span className="small text-secondary fw-bold uppercase tracking-widest" style={{ fontSize: '10px' }}>Analyzing...</span>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-4 pt-2 border-top shadow-inner" style={{ background: theme === 'light' ? 'rgba(248, 250, 252, 0.8)' : 'rgba(15, 23, 42, 0.4)', borderColor: 'var(--border-color)' }}>
                            <div className="glass rounded-pill p-1.5 d-flex gap-2 border shadow-lg focus-within-border-primary transition-all" style={{ borderColor: 'var(--border-color)', background: theme === 'light' ? '#fff' : 'rgba(255,255,255,0.05)' }}>
                                <Form.Control
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                    placeholder="Enter case query..."
                                    className="bg-transparent border-0 shadow-none ps-4 font-inter"
                                    style={{ fontSize: '0.95rem', color: 'var(--text-main)' }}
                                    disabled={isLoading}
                                />
                                <Button
                                    variant="primary"
                                    className="rounded-circle p-0 d-flex align-items-center justify-content-center shadow-lg shadow-primary/20 transition-transform active-scale-90"
                                    style={{ width: '40px', height: '40px', flexShrink: 0 }}
                                    onClick={handleSend}
                                    disabled={!input.trim() || isLoading}
                                >
                                    <Send size={18} strokeWidth={2.5} className="text-white" />
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default ChatBot;
