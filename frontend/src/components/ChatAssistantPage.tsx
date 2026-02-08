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
    const parts = text.split(/(\*\*[^\*]+\*\*)/g);
    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} style={{ color: 'var(--text-contrast)' }}>{part.slice(2, -2)}</strong>;
        }
        return <span key={i}>{part}</span>;
    });
};

const ChatAssistantPage: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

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

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'inherit';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [input]);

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
                content: 'Sorry, I encountered an error. Please try again.',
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
        <div className="d-flex flex-column h-100vh position-relative font-inter" style={{ background: 'rgba(30, 41, 59, 0.4)', backdropFilter: 'blur(20px)' }}>
            {/* Header - Glassmorphism */}
            <header className="glass-header px-4 py-3.5 d-flex align-items-center justify-content-between sticky-top z-50 border-bottom" style={{ borderColor: 'var(--border-color)' }}>
                <div className="d-flex align-items-center gap-3">
                    <div className="bg-primary bg-opacity-15 p-2.5 rounded-xl border border-primary border-opacity-20 d-flex align-items-center justify-content-center">
                        <Scale className="text-primary" size={22} strokeWidth={2} />
                    </div>
                    <div>
                        <h5 className="mb-0 fw-bold tracking-tight" style={{ color: 'var(--text-contrast)' }}>Legal Research Intelligence</h5>
                        <p className="small mb-0 d-flex align-items-center gap-2 fw-medium" style={{ color: 'var(--text-secondary)' }}>
                            <span className="relative d-flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                            </span>
                            Active Deployment • Session {sessionId?.slice(0, 8)}
                        </p>
                    </div>
                </div>
                <div className="d-flex gap-2.5">
                    <Button variant="outline-secondary" size="sm" onClick={handleClear} className="d-flex align-items-center gap-2 rounded-xl px-3.5 py-2 transition-all" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                        <Trash2 size={15} /> <span className="fw-semibold">Archive Session</span>
                    </Button>
                    <Button variant="primary" size="sm" onClick={handleNewChat} className="d-flex align-items-center gap-2 rounded-xl px-4 py-2 fw-semibold shadow-lg shadow-primary/20">
                        <Plus size={16} strokeWidth={2.5} /> New Inquiry
                    </Button>
                </div>
            </header>

            {/* Chat Area */}
            <main className="flex-grow-1 overflow-auto p-4 p-md-5 d-flex flex-column gap-5 scroll-smooth custom-scrollbar">
                {messages.length === 0 && (
                    <div className="my-auto text-center fade-in max-w-2xl mx-auto">
                        <div className="p-5 rounded-circle d-inline-flex mb-5 border shadow-2xl" style={{ background: 'var(--bg-soft)', borderColor: 'var(--border-color)' }}>
                            <Bot size={64} className="text-primary" strokeWidth={1.5} />
                        </div>
                        <h1 className="display-6 fw-bold mb-3 tracking-tighter" style={{ color: 'var(--text-contrast)' }}>Accelerate Legal Research</h1>
                        <p className="h5 fw-medium mb-5 px-3 opacity-80" style={{ lineHeight: '1.6', color: 'var(--text-secondary)' }}>
                            Advanced neural search across 5M+ judicial records. Ask about statutes, case law parallels, or procedural protocols.
                        </p>
                        <div className="d-flex flex-wrap justify-content-center gap-3 mt-4">
                            {[
                                { text: "SC Judgments on Adverse Possession", icon: <Scale size={14} /> },
                                { text: "Analyze PMLA Section 45 Conditions", icon: <Shield size={14} /> },
                                { text: "Procedures for 482 Quashing", icon: <Gavel size={14} /> }
                            ].map((prompt, i) => (
                                <Button
                                    key={i}
                                    variant="outline-secondary"
                                    size="sm"
                                    className="rounded-2xl px-4 py-3 transition-all fw-medium d-flex align-items-center gap-2"
                                    style={{ background: 'var(--bg-soft)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                    onClick={() => setInput(prompt.text)}
                                >
                                    {prompt.icon}
                                    {prompt.text}
                                </Button>
                            ))}
                        </div>
                    </div>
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
                                    "p-4.5 rounded-2xl shadow-2xl position-relative",
                                    msg.role === 'user'
                                        ? "text-white max-w-3xl rounded-tr-none"
                                        : "max-w-4xl rounded-tl-none"
                                )}
                                style={{
                                    background: msg.role === 'user' ? '#6366F1' : 'rgba(255, 255, 255, 0.05)',
                                    color: msg.role === 'user' ? '#FFFFFF' : '#F1F5F9',
                                    border: msg.role === 'assistant' ? '1px solid rgba(255,255,255,0.1)' : 'none'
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
                                                    style={{ fontSize: '11px', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                                                >
                                                    {isError ? <AlertTriangle size={12} strokeWidth={2.5} /> : isSuccess ? <ShieldCheck size={12} strokeWidth={2.5} /> : <Shield size={12} strokeWidth={2.5} />}
                                                    {action.toUpperCase()}
                                                </Badge>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Sources Section - Refined layout */}
                            {msg.role === 'assistant' && ((msg.sources && msg.sources.length > 0) || (msg.citations && msg.citations.length > 0)) && (
                                <div className="mt-4 ms-2 w-100 ps-4 border-start" style={{ maxWidth: '90%', borderColor: 'var(--border-color)' }}>
                                    <div className="d-flex align-items-center gap-2 mb-3 small fw-bold text-uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
                                        <div className="bg-primary bg-opacity-10 p-1.5 rounded-lg border border-primary border-opacity-20 d-flex align-items-center justify-content-center">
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
                        <div className="glass p-3.5 rounded-2xl border shadow-lg d-flex align-items-center gap-3" style={{ borderColor: 'var(--border-color)' }}>
                            <Spinner animation="grow" size="sm" variant="primary" className="shadow-lg shadow-primary/20" />
                            <span className="small fw-semibold tracking-wide" style={{ color: 'var(--text-secondary)' }}>Orchestrating Knowledge Retrieval...</span>
                        </div>
                    </motion.div>
                )}

                <div ref={messagesEndRef} className="pb-5" />
            </main>

            {/* Input Area - Integrated Glassmorphism */}
            <footer className="p-4 p-md-5 pt-0 mt-auto position-sticky bottom-0 z-50">
                <div className="max-w-5xl mx-auto position-relative">
                    <div className="glass rounded-2xl p-2.5 d-flex align-items-end gap-3 shadow-3xl border transition-all" style={{ borderColor: 'var(--border-color)' }}>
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
                    <div className="d-flex justify-content-center mt-3">
                        <p className="small mb-0 opacity-40 px-2 text-center fw-medium letter-spacing-1" style={{ color: 'var(--text-secondary)' }}>
                            Llama 3.3 Versatile Neural Bridge • DeepMind Optimized • End-to-End Encrypted
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default ChatAssistantPage;
