import React, { useState, useEffect, useRef } from 'react';
import { Button, Form, Spinner, Badge } from 'react-bootstrap';
import {
    MessageCircle,
    X,
    Send,
    RotateCcw,
    Shield,
    Bot
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="position-fixed"
                        style={{ bottom: '32px', right: '32px', zIndex: 1000 }}
                    >
                        <Button
                            variant="primary"
                            className="rounded-circle shadow-2xl p-0 d-flex align-items-center justify-content-center border-0"
                            style={{ width: '64px', height: '64px', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
                            onClick={() => setIsOpen(true)}
                        >
                            <MessageCircle size={28} strokeWidth={2.5} className="text-white" />
                        </Button>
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
                        className="position-fixed glass shadow-3xl overflow-hidden d-flex flex-column border border-white border-opacity-10"
                        style={{
                            bottom: '32px',
                            right: '32px',
                            width: '420px',
                            height: '650px',
                            zIndex: 1001,
                            borderRadius: '28px'
                        }}
                    >
                        {/* Header */}
                        <div className="px-4 py-3.5 d-flex align-items-center justify-content-between border-bottom border-white border-opacity-5" style={{ background: 'rgba(59, 130, 246, 0.1)' }}>
                            <div className="d-flex align-items-center gap-3">
                                <div className="bg-primary bg-opacity-20 p-2 rounded-xl border border-primary border-opacity-20">
                                    <Bot size={20} className="text-primary" strokeWidth={2.5} />
                                </div>
                                <div>
                                    <h6 className="mb-0 fw-bold text-white tracking-tight">Legal Assistant AI</h6>
                                    <div className="d-flex align-items-center gap-1.5">
                                        <span className="bg-success rounded-circle" style={{ width: 6, height: 6 }}></span>
                                        <span className="small text-secondary fw-semibold uppercase" style={{ fontSize: '10px', letterSpacing: '0.05em' }}>Operational</span>
                                    </div>
                                </div>
                            </div>
                            <div className="d-flex gap-2">
                                <Button variant="link" size="sm" className="text-secondary hover:text-white transition-all p-1.5 rounded-lg bg-white bg-opacity-0 hover:bg-opacity-5" onClick={handleClear} title="Reset">
                                    <RotateCcw size={16} strokeWidth={2} />
                                </Button>
                                <Button variant="link" size="sm" className="text-secondary hover:text-white transition-all p-1.5 rounded-lg bg-white bg-opacity-0 hover:bg-opacity-5" onClick={() => setIsOpen(false)}>
                                    <X size={20} strokeWidth={2} />
                                </Button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-grow-1 overflow-auto p-4 d-flex flex-column gap-4 scroll-smooth custom-scrollbar">
                            {messages.length === 0 && (
                                <div className="text-center my-auto transition-all fade-in px-4">
                                    <div className="bg-primary bg-opacity-5 p-4 rounded-circle d-inline-flex mb-4">
                                        <Bot size={48} className="text-primary opacity-30" strokeWidth={1} />
                                    </div>
                                    <h5 className="fw-bold text-white mb-2">How can I help you?</h5>
                                    <p className="small text-secondary fw-medium px-2">Ask about statutes, case laws, or procedural protocols for immediate assistance.</p>
                                </div>
                            )}

                            {messages.map((msg, idx) => (
                                <div key={idx} className={cn(
                                    "d-flex flex-column",
                                    msg.role === 'user' ? "align-items-end" : "align-items-start"
                                )}>
                                    <div className={cn(
                                        "p-3.5 rounded-2xl shadow-sm font-inter",
                                        msg.role === 'user'
                                            ? "bg-primary text-white rounded-tr-none border border-primary border-opacity-10 fw-medium"
                                            : "glass text-slate-200 border border-white border-opacity-5 rounded-tl-none fw-medium"
                                    )} style={{ maxWidth: '90%', fontSize: '0.95rem', lineHeight: '1.5' }}>
                                        {formatMessage(msg.content)}

                                        {msg.guardrail_actions && msg.guardrail_actions.length > 0 && (
                                            <div className="mt-3 pt-2 border-top border-white border-opacity-10 d-flex flex-wrap gap-2">
                                                {msg.guardrail_actions.map((action, aidx) => (
                                                    <Badge key={aidx} bg="dark" className="bg-opacity-40 text-secondary border border-white border-opacity-5 fw-bold rounded-pill" style={{ fontSize: '10px', letterSpacing: '0.02em' }}>
                                                        {action.toUpperCase()}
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
                        <div className="p-4 pt-2 border-top border-white border-opacity-5 shadow-inner" style={{ background: 'rgba(15, 23, 42, 0.4)' }}>
                            <div className="glass rounded-pill p-1.5 d-flex gap-2 border border-white border-opacity-10 shadow-lg focus-within-border-primary transition-all">
                                <Form.Control
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                    placeholder="Enter case query..."
                                    className="bg-transparent border-0 text-white shadow-none ps-4 font-inter"
                                    style={{ fontSize: '0.95rem' }}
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
