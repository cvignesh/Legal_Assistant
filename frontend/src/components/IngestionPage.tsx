import { useState, useEffect, useCallback, useRef } from 'react';
import { Container, Row, Col, Card, Nav, Button, Badge, Spinner } from 'react-bootstrap';
import {
    CloudUpload,
    FileText,
    CheckCircle,
    AlertCircle,
    History,
    Database,
    Activity,
    Cpu,
    Search,
    Scale
} from 'lucide-react';
import { UploadJob, JobStatus } from '../types';
import { actsAPI, judgmentsAPI } from '../api';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const IngestionPage = () => {
    const [activeTab, setActiveTab] = useState<'acts' | 'judgments'>('judgments');
    const [jobs, setJobs] = useState<UploadJob[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
    const [isUploadMode, setIsUploadMode] = useState(false);
    const { theme } = useTheme();
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Simplified UI Stages
    const ui_stages = [
        { key: 'queued', label: 'Queued', icon: History, color: '#F59E0B' }, // Amber
        { key: 'parsing', label: 'Analyzing', icon: Search, color: '#6366F1' }, // Indigo
        { key: 'indexing', label: 'Indexing', icon: Database, color: '#8B5CF6' }, // Purple
        { key: 'completed', label: 'Ready', icon: CheckCircle, color: '#10B981' } // Emerald
    ];

    const stages_order: JobStatus[] = ['queued', 'parsing', 'preview_ready', 'indexing', 'completed'];

    useEffect(() => {
        const activeJobs = jobs.filter(j =>
            ['queued', 'parsing', 'indexing'].includes(j.status)
        );

        if (activeJobs.length === 0) return;

        const pollInterval = setInterval(() => {
            activeJobs.forEach(async (job) => {
                try {
                    const api = job.type === 'act' ? actsAPI : judgmentsAPI;
                    const status = await api.getStatus(job.jobId);

                    setJobs(prev => prev.map(j =>
                        j.jobId === job.jobId
                            ? { ...j, status: status.status, error: status.error, summary: status.summary }
                            : j
                    ));
                } catch (error) {
                    console.error('Failed to fetch status:', error);
                }
            });
        }, 3000);

        return () => clearInterval(pollInterval);
    }, [jobs]);

    const handleFileSelect = async (files: FileList) => {
        const fileArray = Array.from(files);
        try {
            const api = activeTab === 'acts' ? actsAPI : judgmentsAPI;
            const response = await api.upload(fileArray);
            const newJobs: UploadJob[] = response.jobs.map(job => ({
                jobId: job.job_id,
                filename: job.filename,
                type: activeTab === 'acts' ? 'act' : 'judgment',
                status: job.status,
                createdAt: new Date().toISOString(),
            }));
            setJobs(prev => [...newJobs, ...prev]);
            setIsUploadMode(false);
        } catch (error: any) {
            console.error('Upload failed:', error);
        }
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files) {
            handleFileSelect(e.dataTransfer.files);
        }
    }, [activeTab]);

    const getStageInfo = (status: JobStatus) => {
        const stages = {
            queued: { label: 'Queued', variant: 'secondary', icon: <History size={14} />, color: 'var(--text-secondary)' },
            parsing: { label: 'Analyzing', variant: 'primary', icon: <Cpu size={14} className="animate-spin" />, color: 'var(--primary)' },
            preview_ready: { label: 'Extracted', variant: 'info', icon: <FileText size={14} />, color: 'var(--primary)' },
            indexing: { label: 'Indexing', variant: 'warning', icon: <Database size={14} className="animate-pulse" />, color: 'var(--primary)' },
            completed: { label: 'Completed', variant: 'success', icon: <CheckCircle size={14} />, color: 'var(--primary)' },
            failed: { label: 'Failed', variant: 'danger', icon: <AlertCircle size={14} />, color: '#ef4444' },
        };
        return stages[status] || stages.queued;
    };

    const getProgress = (status: JobStatus) => {
        const index = stages_order.indexOf(status);
        if (status === 'completed') return 100;
        if (status === 'failed') return 0;
        return ((index + 1) / stages_order.length) * 100;
    };

    const HighlightLegalText = (text: string) => {
        if (!text) return null;
        const parts = text.split(/(Section\s+\d+|Act\s+\d+|Article\s+\d+|Sections\s+\d+)/gi);
        return parts.map((part, i) => {
            if (/Section\s+\d+|Act\s+\d+|Article\s+\d+|Sections\s+\d+/i.test(part)) {
                return <span key={i} style={{ color: '#FDE047', fontWeight: 'bold' }}>{part}</span>;
            }
            return part;
        });
    };

    const currentTabJobs = jobs.filter(j =>
        j.type === (activeTab === 'acts' ? 'act' : 'judgment')
    );

    const activeJob = isUploadMode
        ? null
        : selectedJobId
            ? jobs.find(j => j.jobId === selectedJobId)
            : currentTabJobs[0];

    return (
        <Container fluid className="p-4 min-vh-100 d-flex flex-column" style={{ background: 'transparent' }}>
            <header className="mb-5 fade-in">
                <div className="d-flex align-items-center gap-3 mb-2">
                    <div className="position-relative">
                        <div className="p-3 rounded-2xl d-flex align-items-center justify-content-center position-relative z-10 shadow-lg"
                            style={{
                                background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                                border: '1px solid rgba(255, 255, 255, 0.1)'
                            }}>
                            <CloudUpload size={32} style={{ color: '#FFFFFF' }} />
                        </div>
                        <div className="position-absolute w-100 h-100 top-0 start-0 opacity-40" style={{ background: 'radial-gradient(circle, #6366F1 0%, transparent 70%)', filter: 'blur(12px)', zIndex: 0 }} />
                    </div>
                    <div>
                        <h2 className="fw-bold mb-0" style={{ color: theme === 'light' ? 'var(--text-main)' : '#FFFFFF' }}>Cloud Ingestion</h2>
                        <p className="mb-0 fw-medium opacity-80" style={{ color: 'var(--text-secondary)' }}>Neural processing pipeline for legal documentation.</p>
                    </div>
                </div>
            </header>

            <Row className="g-4 flex-grow-1 align-items-stretch">
                <Col lg={4} className="d-flex">
                    <Card className="glass rounded-xl shadow-2xl flex-grow-1 overflow-hidden transition-all duration-300" style={{ borderColor: 'var(--border-color)' }}>
                        <Card.Body className="p-4 d-flex flex-column h-100">
                            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2" style={{ color: 'var(--text-contrast)' }}>
                                <FileText size={20} className="text-primary" />
                                Source Upload
                            </h5>

                            <Nav variant="pills" className="p-1.5 rounded-pill mb-4 gap-1 border w-fit mx-auto" style={{ background: 'var(--bg-soft)', borderColor: 'var(--border-color)' }}>
                                <Nav.Item>
                                    <Nav.Link
                                        active={activeTab === 'judgments'}
                                        onClick={() => { setActiveTab('judgments'); setSelectedJobId(null); setIsUploadMode(false); }}
                                        className="rounded-pill py-2 px-4 border-0 transition-all duration-200 fw-semibold"
                                    >
                                        Judgments
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link
                                        active={activeTab === 'acts'}
                                        onClick={() => { setActiveTab('acts'); setSelectedJobId(null); setIsUploadMode(false); }}
                                        className="rounded-pill py-2 px-4 border-0 transition-all duration-200 fw-semibold"
                                    >
                                        Acts
                                    </Nav.Link>
                                </Nav.Item>
                            </Nav>

                            <AnimatePresence mode="wait">
                                {!activeJob ? (
                                    <motion.div
                                        key="dropzone"
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 1.05 }}
                                        className={`upload-zone rounded-3xl d-flex flex-column align-items-center justify-content-center p-5 text-center flex-grow-1 transition-all duration-500 position-relative overflow-hidden ${isDragging ? 'shadow-2xl' : ''}`}
                                        style={{
                                            border: isDragging ? '2px solid var(--primary)' : '2px dashed var(--border-color)',
                                            cursor: 'pointer',
                                            minHeight: '340px',
                                            background: isDragging
                                                ? (theme === 'light' ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%)' : 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.1) 100%)')
                                                : (theme === 'light' ? 'rgba(255, 255, 255, 0.5)' : 'linear-gradient(135deg, rgba(15, 23, 42, 0.6) 0%, rgba(30, 41, 59, 0.4) 100%)'),
                                            backdropFilter: 'blur(10px)'
                                        }}
                                        onDrop={handleDrop}
                                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        {/* Animated Background Effect */}
                                        {isDragging && (
                                            <motion.div
                                                className="position-absolute w-100 h-100"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                style={{
                                                    background: 'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.2) 0%, transparent 70%)',
                                                    pointerEvents: 'none'
                                                }}
                                            />
                                        )}

                                        {/* Context-Aware Icon Display */}
                                        <motion.div
                                            animate={isDragging ? { scale: 1.15, y: -15 } : { scale: 1, y: 0 }}
                                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                            className="position-relative mb-4"
                                        >
                                            <div
                                                className="p-5 rounded-circle d-flex align-items-center justify-content-center position-relative"
                                                style={{
                                                    background: activeTab === 'judgments'
                                                        ? 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)'
                                                        : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                                                    boxShadow: activeTab === 'judgments'
                                                        ? '0 20px 60px rgba(99, 102, 241, 0.4)'
                                                        : '0 20px 60px rgba(16, 185, 129, 0.4)',
                                                    width: '120px',
                                                    height: '120px'
                                                }}
                                            >
                                                {activeTab === 'judgments' ? (
                                                    <Scale size={56} className="text-white" strokeWidth={1.8} />
                                                ) : (
                                                    <FileText size={56} className="text-white" strokeWidth={1.8} />
                                                )}

                                                {/* Pulsing Ring Effect */}
                                                {isDragging && (
                                                    <motion.div
                                                        className="position-absolute rounded-circle"
                                                        initial={{ scale: 1, opacity: 0.6 }}
                                                        animate={{ scale: 1.5, opacity: 0 }}
                                                        transition={{ repeat: Infinity, duration: 1.5, ease: "easeOut" }}
                                                        style={{
                                                            width: '120px',
                                                            height: '120px',
                                                            border: `3px solid ${activeTab === 'judgments' ? '#6366F1' : '#10B981'}`
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        </motion.div>

                                        {/* Title & Description */}
                                        <motion.div
                                            animate={isDragging ? { y: -5 } : { y: 0 }}
                                        >
                                            <h4 className="fw-bold mb-2 tracking-tight" style={{
                                                color: 'var(--text-contrast)',
                                                fontSize: '1.4rem'
                                            }}>
                                                {activeTab === 'judgments' ? 'Upload Judicial Precedents' : 'Upload Statutory Acts'}
                                            </h4>
                                            <p className="small mb-4 mx-auto fw-medium" style={{
                                                maxWidth: '380px',
                                                color: 'var(--text-secondary)',
                                                lineHeight: '1.6'
                                            }}>
                                                {activeTab === 'judgments'
                                                    ? 'Drag court judgments (PDF/DOCX) to begin neural indexing and citation mapping.'
                                                    : 'Drag statutory acts and legal codes (PDF/DOCX) to extract sections and provisions.'}
                                            </p>
                                        </motion.div>

                                        {/* Upload Button */}
                                        <Button
                                            variant="primary"
                                            className="rounded-xl px-6 py-3 fw-bold d-flex align-items-center gap-2 border-0 transition-all"
                                            style={{
                                                background: activeTab === 'judgments'
                                                    ? 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)'
                                                    : 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                                                boxShadow: activeTab === 'judgments'
                                                    ? '0 8px 24px rgba(99, 102, 241, 0.35)'
                                                    : '0 8px 24px rgba(16, 185, 129, 0.35)',
                                                fontSize: '14px',
                                                letterSpacing: '0.3px'
                                            }}
                                        >
                                            <CloudUpload size={18} strokeWidth={2.5} />
                                            Browse Files
                                        </Button>

                                        {/* Format Info */}
                                        <div className="mt-4 d-flex gap-3 align-items-center">
                                            <Badge
                                                className="px-3 py-2 fw-semibold rounded-pill border-0"
                                                style={{
                                                    background: 'var(--pill-bg)',
                                                    color: 'var(--text-main)',
                                                    fontSize: '10px',
                                                    letterSpacing: '0.5px'
                                                }}
                                            >
                                                PDF
                                            </Badge>
                                            <Badge
                                                className="px-3 py-2 fw-semibold rounded-pill border-0"
                                                style={{
                                                    background: 'var(--pill-bg)',
                                                    color: 'var(--text-main)',
                                                    fontSize: '10px',
                                                    letterSpacing: '0.5px'
                                                }}
                                            >
                                                DOCX
                                            </Badge>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="preview"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -20 }}
                                        className="rounded-3xl overflow-hidden flex-grow-1 d-flex flex-column shadow-3xl"
                                        style={{ background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', border: '1px solid var(--border-color)' }}
                                    >
                                        {/* Premium Document Banner */}
                                        <div
                                            className="px-4 py-4 d-flex align-items-center gap-3 position-relative overflow-hidden"
                                            style={{
                                                background: theme === 'light' ? 'linear-gradient(90deg, #F1F5F9 0%, #E2E8F0 100%)' : 'linear-gradient(90deg, #1E293B 0%, #0F172A 100%)',
                                                borderBottom: theme === 'light' ? '2px solid var(--primary)' : '2px solid #6366F1'
                                            }}
                                        >
                                            <div className="bg-primary bg-opacity-10 p-2.5 rounded-xl border border-primary border-opacity-10">
                                                <Scale className="text-primary" size={24} strokeWidth={2.5} />
                                            </div>
                                            <div className="flex-grow-1 overflow-hidden">
                                                <div className="d-flex align-items-center gap-2 mb-0.5">
                                                    <h6 className="mb-0 fw-bold text-truncate font-inter" style={{ fontSize: '1.05rem', letterSpacing: '-0.01em', color: theme === 'light' ? 'var(--text-main)' : 'white' }}>
                                                        {activeJob.summary?.case_title || activeJob.filename}
                                                    </h6>
                                                    {activeJob.status === 'completed' && (
                                                        <Badge bg="success" className="rounded-pill px-2 py-1 small fw-bold shadow-lg shadow-success/20" style={{ fontSize: '8px', letterSpacing: '0.5px' }}>
                                                            VALIDATED
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="small mb-0 fw-bold" style={{ color: '#94A3B8', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                                    {activeJob.type === 'act' ? 'Statutory Code' : 'Judicial Precedent'} • {new Date(activeJob.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Content Preview / Summary */}
                                        <div className="p-4 flex-grow-1 overflow-auto custom-scrollbar">
                                            <div className="mb-4">
                                                <span className="small fw-bold text-uppercase tracking-widest mb-3 d-block" style={{ color: 'var(--text-secondary)', fontSize: '10px' }}>Neural Process Log</span>
                                                <div className="p-4 rounded-2xl border mb-3" style={{ background: 'var(--bg-soft)', borderColor: 'var(--border-color)', minHeight: '160px' }}>
                                                    <div className="d-flex flex-column gap-3">
                                                        {/* History Log Items */}
                                                        {[
                                                            { stage: 'queued', label: 'Document uploaded to secure vault', time: '00:00' },
                                                            { stage: 'parsing', label: 'Analyzing document structure & layout', time: '00:02' },
                                                            { stage: 'indexing', label: 'Vectorizing segments & citations', time: '00:05' },
                                                            { stage: 'completed', label: 'Indexing complete. Ready for retrieval.', time: '00:08' }
                                                        ].filter(step => {
                                                            const stepIndex = stages_order.indexOf(step.stage as JobStatus);
                                                            const currentIndex = stages_order.indexOf(activeJob.status === 'preview_ready' ? 'parsing' : activeJob.status);
                                                            return stepIndex <= currentIndex || (activeJob.status === 'completed');
                                                        }).map((step, i) => (
                                                            <div key={i} className="d-flex gap-3">
                                                                <div className="d-flex flex-column align-items-center">
                                                                    <div className={`rounded-circle d-flex align-items-center justify-content-center ${activeJob.status === step.stage || (step.stage === 'completed' && activeJob.status === 'completed') ? 'pulse-ring' : ''}`}
                                                                        style={{
                                                                            width: '18px',
                                                                            height: '18px',
                                                                            background: activeJob.status === step.stage ? 'var(--primary)' : 'rgba(148, 163, 184, 0.2)',
                                                                            flexShrink: 0
                                                                        }}>
                                                                        {activeJob.status === step.stage && <div className="bg-white rounded-circle" style={{ width: '6px', height: '6px' }} />}
                                                                        {stages_order.indexOf(activeJob.status) > stages_order.indexOf(step.stage as JobStatus) && <CheckCircle size={10} className="text-success" />}
                                                                    </div>
                                                                    {i !== 3 && <div className="flex-grow-1 my-1" style={{ width: '2px', background: 'var(--border-color)', minHeight: '12px' }} />}
                                                                </div>
                                                                <div className={`d-flex flex-column ${activeJob.status === step.stage ? 'opacity-100' : 'opacity-60'}`}>
                                                                    <span className="fw-bold" style={{ fontSize: '11px', color: 'var(--text-main)' }}>{step.label}</span>
                                                                    <span className="small font-monospace" style={{ fontSize: '9px', color: 'var(--text-secondary)' }}>T+{step.time}s • {step.stage.toUpperCase()}</span>
                                                                </div>
                                                            </div>
                                                        ))}

                                                        {/* Final Abstract if Ready */}
                                                        {activeJob.status === 'completed' && (
                                                            <motion.div
                                                                initial={{ opacity: 0, y: 10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                className="mt-2 pt-3 border-top border-dashed"
                                                                style={{ borderColor: 'var(--border-color)' }}
                                                            >
                                                                <div className="d-flex gap-2 mb-2">
                                                                    <FileText size={12} className="text-primary mt-0.5" />
                                                                    <span className="fw-bold text-uppercase" style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Extracted Abstract</span>
                                                                </div>
                                                                <p className="mb-0 fst-italic" style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: '1.6' }}>
                                                                    "{HighlightLegalText(activeJob.summary?.abstract || `Extracted judicial content from ${activeJob.filename}.`)}"
                                                                </p>
                                                            </motion.div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="d-flex flex-column gap-2.5">
                                                {[
                                                    { label: 'Origin', value: activeJob.summary?.court || 'Central Administration' },
                                                    { label: 'Complexity', value: 'High Accuracy Neural Map' },
                                                    { label: 'File Type', value: activeJob.filename.split('.').pop()?.toUpperCase() }
                                                ].map((meta, i) => (
                                                    <div key={i} className="d-flex justify-content-between align-items-center border-bottom border-white border-opacity-5 pb-2">
                                                        <span className="small fw-semibold" style={{ color: 'var(--text-secondary)' }}>{meta.label}</span>
                                                        <span className="small fw-bold" style={{ color: 'var(--text-contrast)', opacity: 0.8 }}>{meta.value}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                className="w-100 mt-4 rounded-xl py-2 fw-bold d-flex align-items-center justify-content-center gap-2 border-opacity-20"
                                                onClick={() => { setIsUploadMode(true); setSelectedJobId(null); }}
                                            >
                                                <CloudUpload size={14} /> Upload More Sources
                                            </Button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                accept=".pdf,.docx"
                                className="d-none"
                                onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
                            />
                        </Card.Body>
                    </Card>
                </Col>

                <Col lg={8} className="d-flex flex-column">
                    {jobs.length > 0 && (
                        <div className="d-flex align-items-center justify-content-between mb-4">
                            <h5 className="fw-bold mb-0 d-flex align-items-center gap-2" style={{ color: 'var(--text-contrast)' }}>
                                <Activity size={22} className="text-primary" />
                                Processing Pipeline
                            </h5>
                            <Badge className="px-3.5 py-2 rounded-pill fw-bold tracking-wider border" style={{ fontSize: '10px', background: 'var(--pill-bg)', color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}>
                                {jobs.length} ACTIVE THREADS
                            </Badge>
                        </div>
                    )}

                    <div className="d-flex flex-column gap-3 overflow-auto pe-2 flex-grow-1 custom-scrollbar" style={{ maxHeight: 'calc(100vh - 280px)' }}>
                        <AnimatePresence mode="popLayout">
                            {jobs.length === 0 ? (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="p-5 rounded-3xl my-auto d-flex flex-column gap-4"
                                    style={{ background: 'var(--bg-soft)' }}
                                >
                                    {/* Header */}
                                    <div className="text-center mb-3">
                                        <div className="d-inline-flex align-items-center justify-content-center mb-3 p-4 rounded-circle" style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)', boxShadow: theme === 'light' ? '0 8px 32px rgba(99, 102, 241, 0.15)' : '0 8px 32px rgba(99, 102, 241, 0.3)' }}>
                                            <Scale size={40} className="text-white" strokeWidth={2} />
                                        </div>
                                        <h4 className="fw-bold mb-2" style={{ color: 'var(--text-contrast)' }}>Legal Intelligence Hub</h4>
                                        <p className="small fw-medium mb-0" style={{ color: 'var(--text-secondary)' }}>Upload documents to activate the neural processing pipeline</p>
                                    </div>

                                    {/* Key Indian Legal Codes */}
                                    <Row className="g-3">
                                        <Col md={6}>
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{
                                                background: 'var(--pill-bg)',
                                                border: '1px solid var(--border-color)'
                                            }}>
                                                <div className="d-flex align-items-start gap-3">
                                                    <div className="bg-primary bg-opacity-10 p-2 rounded-lg flex-shrink-0">
                                                        <Scale size={24} className="text-primary" strokeWidth={2} />
                                                    </div>
                                                    <div>
                                                        <h6 className="fw-bold mb-1" style={{ color: 'var(--text-contrast)', fontSize: '13px' }}>Indian Penal Code (IPC)</h6>
                                                        <p className="small mb-0" style={{ color: 'var(--text-secondary)', fontSize: '11px', lineHeight: '1.5' }}>Enacted 1860 • 511 Sections covering criminal offenses and punishments</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{
                                                background: 'var(--pill-bg)',
                                                border: '1px solid var(--border-color)'
                                            }}>
                                                <div className="d-flex align-items-start gap-3">
                                                    <div className="p-2 rounded-lg flex-shrink-0" style={{ background: 'rgba(139, 92, 246, 0.1)' }}>
                                                        <FileText size={24} style={{ color: '#8B5CF6' }} strokeWidth={2} />
                                                    </div>
                                                    <div>
                                                        <h6 className="fw-bold mb-1" style={{ color: 'var(--text-contrast)', fontSize: '13px' }}>Code of Criminal Procedure (CrPC)</h6>
                                                        <p className="small mb-0" style={{ color: 'var(--text-secondary)', fontSize: '11px', lineHeight: '1.5' }}>1973 Act • 484 Sections managing criminal prosecution procedures</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{
                                                background: 'var(--pill-bg)',
                                                border: '1px solid var(--border-color)'
                                            }}>
                                                <div className="d-flex align-items-start gap-3">
                                                    <div className="bg-success bg-opacity-10 p-2 rounded-lg flex-shrink-0">
                                                        <Database size={24} className="text-success" strokeWidth={2} />
                                                    </div>
                                                    <div>
                                                        <h6 className="fw-bold mb-1" style={{ color: 'var(--text-contrast)', fontSize: '13px' }}>Indian Evidence Act</h6>
                                                        <p className="small mb-0" style={{ color: 'var(--text-secondary)', fontSize: '11px', lineHeight: '1.5' }}>1872 • 167 Sections governing admissibility and proof in courts</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                        <Col md={6}>
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{
                                                background: 'var(--pill-bg)',
                                                border: '1px solid var(--border-color)'
                                            }}>
                                                <div className="d-flex align-items-start gap-3">
                                                    <div className="p-2 rounded-lg flex-shrink-0" style={{ background: 'rgba(245, 158, 11, 0.1)' }}>
                                                        <Cpu size={24} style={{ color: '#F59E0B' }} strokeWidth={2} />
                                                    </div>
                                                    <div>
                                                        <h6 className="fw-bold mb-1" style={{ color: 'var(--text-contrast)', fontSize: '13px' }}>Constitution of India</h6>
                                                        <p className="small mb-0" style={{ color: 'var(--text-secondary)', fontSize: '11px', lineHeight: '1.5' }}>1950 • 470 Articles defining fundamental rights and state structure</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>

                                    {/* Key Features */}
                                    <div className="mt-3 p-4 rounded-2xl" style={{ background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.1)' }}>
                                        <h6 className="fw-bold mb-3 text-uppercase tracking-wider" style={{ color: 'var(--text-contrast)', fontSize: '12px', letterSpacing: '1.5px' }}>
                                            <Search size={16} className="me-2" style={{ color: 'var(--primary)' }} />
                                            Supported Document Types
                                        </h6>
                                        <div className="d-flex flex-wrap gap-2">
                                            {['Supreme Court Judgments', 'High Court Orders', 'Indian Penal Code', 'CrPC', 'CPC', 'Evidence Act', 'Contracts Act'].map((type, i) => (
                                                <Badge key={i} className="px-3 py-2 fw-semibold rounded-pill" style={{
                                                    background: 'var(--pill-bg)',
                                                    color: 'var(--text-main)',
                                                    border: '1px solid var(--border-color)',
                                                    fontSize: '11px'
                                                }}>
                                                    {type}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                jobs.map((job) => {
                                    const info = getStageInfo(job.status);
                                    const progress = getProgress(job.status);

                                    return (
                                        <motion.div
                                            key={job.jobId}
                                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.9 }}
                                            layout
                                            onClick={() => { setSelectedJobId(job.jobId); setIsUploadMode(false); }}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            <Card className="glass rounded-3xl overflow-hidden shadow-2xl transition-all duration-300 border-opacity-50" style={{ borderColor: 'var(--border-color)' }}>
                                                <Card.Body className="p-4">
                                                    <div className="d-flex align-items-center gap-4 mb-4">
                                                        <div className="position-relative">
                                                            <div
                                                                className="p-3 rounded-2xl d-flex align-items-center justify-content-center shadow-lg position-relative z-10"
                                                                style={{ background: `${info.color}15`, color: info.color, border: `1px solid ${info.color}20` }}
                                                            >
                                                                {info.icon}
                                                            </div>
                                                            <div className="position-absolute w-100 h-100 top-0 start-0 opacity-30" style={{ background: `radial-gradient(circle, ${info.color} 0%, transparent 70%)`, filter: 'blur(8px)', zIndex: 0 }} />
                                                        </div>
                                                        <div className="flex-grow-1 overflow-hidden">
                                                            <div className="d-flex align-items-center justify-content-between mb-1">
                                                                <h6 className="mb-0 fw-bold text-truncate" style={{ color: 'var(--text-contrast)', fontSize: '1rem' }} title={job.filename}>{job.filename}</h6>
                                                                <span className="fw-bold tracking-tighter" style={{ fontSize: '1.2rem', color: info.color }}>{progress}%</span>
                                                            </div>
                                                            <div className="d-flex gap-2 align-items-center">
                                                                <Badge className="rounded-pill px-2 py-0.5" style={{
                                                                    background: theme === 'light' ? `${info.color}15` : `${info.color}25`,
                                                                    color: info.color,
                                                                    fontSize: '9px',
                                                                    textTransform: 'uppercase',
                                                                    border: `1px solid ${info.color}30`
                                                                }}>
                                                                    {job.type}
                                                                </Badge>
                                                                <div className="bg-secondary bg-opacity-20 flex-grow-1 rounded-pill overflow-hidden" style={{ height: '4px' }}>
                                                                    <motion.div
                                                                        initial={{ width: 0 }}
                                                                        animate={{ width: `${progress}%` }}
                                                                        className="h-100 rounded-pill"
                                                                        style={{
                                                                            background: `linear-gradient(90deg, ${info.color}, ${info.color}88)`,
                                                                            boxShadow: `0 0 10px ${info.color}44`
                                                                        }}
                                                                    />
                                                                </div>
                                                                <span className="small fw-bold" style={{ fontSize: '0.65rem', color: info.color }}>
                                                                    {info.label.toUpperCase()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>


                                                    {/* Attractive Stage Indicators */}
                                                    <div className="position-relative mb-5 px-3">
                                                        <div className="d-flex justify-content-between align-items-start position-relative z-10">
                                                            {ui_stages.map((stage) => {
                                                                const isPast = stages_order.indexOf(job.status as any) >= stages_order.indexOf(stage.key as any) || job.status === 'completed';
                                                                const isCurrent = (stage.key === 'parsing' && job.status === 'preview_ready') || (stage.key === job.status);

                                                                return (
                                                                    <div key={stage.key} className="d-flex flex-column align-items-center position-relative" style={{ width: '90px' }}>
                                                                        <motion.div
                                                                            initial={false}
                                                                            animate={{
                                                                                scale: isCurrent ? 1.1 : 1,
                                                                                backgroundColor: isCurrent ? stage.color : isPast ? `${stage.color}15` : 'var(--bg-soft)',
                                                                                borderColor: isCurrent || isPast ? stage.color : 'var(--border-color)',
                                                                                boxShadow: isCurrent ? (theme === 'light' ? `0 0 25px ${stage.color}66` : `0 0 35px ${stage.color}99`) : 'none'
                                                                            }}
                                                                            className="rounded-circle d-flex align-items-center justify-content-center transition-all duration-500 border-2"
                                                                            style={{
                                                                                width: '64px',
                                                                                height: '64px',
                                                                                color: isCurrent ? '#fff' : isPast ? stage.color : 'var(--text-secondary)',
                                                                                zIndex: 2
                                                                            }}
                                                                        >
                                                                            {(isCurrent && stage.key !== 'completed') ? <Spinner animation="border" style={{ width: '32px', height: '32px', color: '#fff', borderWidth: '3px' }} /> : <stage.icon size={28} strokeWidth={2.5} />}
                                                                            {isCurrent && (
                                                                                <motion.div
                                                                                    className="position-absolute rounded-circle"
                                                                                    initial={{ scale: 0.8, opacity: 0.5 }}
                                                                                    animate={{ scale: 1.6, opacity: 0 }}
                                                                                    transition={{ repeat: Infinity, duration: 1.5 }}
                                                                                    style={{ width: '64px', height: '64px', border: `3px solid ${stage.color}`, zIndex: 1 }}
                                                                                />
                                                                            )}
                                                                        </motion.div>
                                                                        <span className="mt-3 fw-bold tracking-tighter text-center" style={{ fontSize: '11px', color: isCurrent ? stage.color : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px', opacity: isCurrent || isPast ? 1 : 0.6 }}>
                                                                            {stage.label}
                                                                        </span>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                        {/* Connecting Line */}
                                                        <div className="position-absolute start-0 w-100 translate-middle-y px-5" style={{ top: '32px', height: '3px', background: 'var(--border-color)', zIndex: 1 }}>
                                                            <motion.div
                                                                className="h-100"
                                                                initial={{ width: 0 }}
                                                                animate={{ width: `${progress}%` }}
                                                                style={{ background: 'var(--primary)' }}
                                                            />
                                                        </div>
                                                    </div>

                                                    {job.error && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            className="mt-4 p-3 rounded-2xl border d-flex align-items-center gap-2 shadow-inner"
                                                            style={{
                                                                background: theme === 'light' ? '#FEF2F2' : 'rgba(239, 68, 68, 0.1)',
                                                                borderColor: theme === 'light' ? '#FCA5A5' : 'rgba(239, 68, 68, 0.2)',
                                                                color: theme === 'light' ? '#B91C1C' : '#FCA5A5'
                                                            }}
                                                        >
                                                            <AlertCircle size={16} strokeWidth={2.5} />
                                                            <span className="fw-bold text-uppercase tracking-tight" style={{ fontSize: '11px' }}>Error: {job.error}</span>
                                                        </motion.div>
                                                    )}

                                                    {job.status === 'completed' && job.summary && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            className="mt-4 p-3 rounded-2xl border d-flex align-items-center gap-2 shadow-inner"
                                                            style={{
                                                                background: theme === 'light' ? '#ECFDF5' : 'rgba(16, 185, 129, 0.1)',
                                                                borderColor: theme === 'light' ? '#6EE7B7' : 'rgba(16, 185, 129, 0.2)',
                                                                color: theme === 'light' ? '#047857' : '#6EE7B7'
                                                            }}
                                                        >
                                                            <CheckCircle size={16} strokeWidth={2.5} />
                                                            <span className="fw-bold text-uppercase tracking-tight" style={{ fontSize: '11px' }}>Vectorized: {job.summary.total_chunks} sectors mapped.</span>
                                                        </motion.div>
                                                    )}
                                                </Card.Body>
                                            </Card>
                                        </motion.div>
                                    );
                                })
                            )}
                        </AnimatePresence>
                    </div>
                </Col>
            </Row>
        </Container>
    );
};

export default IngestionPage;
