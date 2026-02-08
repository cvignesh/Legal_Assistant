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
    Zap,
    Scale
} from 'lucide-react';
import { UploadJob, JobStatus } from '../types';
import { actsAPI, judgmentsAPI } from '../api';
import { motion, AnimatePresence } from 'framer-motion';

const IngestionPage = () => {
    const [activeTab, setActiveTab] = useState<'acts' | 'judgments'>('judgments');
    const [jobs, setJobs] = useState<UploadJob[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Simplified UI Stages
    const ui_stages = [
        { key: 'queued', label: 'Queued', icon: History, color: '#94a3b8' },
        { key: 'parsing', label: 'Analyzing', icon: Search, color: '#3b82f6' },
        { key: 'indexing', label: 'Indexing', icon: Database, color: '#8b5cf6' },
        { key: 'completed', label: 'Ready', icon: Zap, color: '#10b981' }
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
            queued: { label: 'Queued', variant: 'secondary', icon: <History size={14} />, color: '#94a3b8' },
            parsing: { label: 'Analyzing', variant: 'primary', icon: <Cpu size={14} className="animate-spin" />, color: '#3b82f6' },
            preview_ready: { label: 'Extracted', variant: 'info', icon: <FileText size={14} />, color: '#06b6d4' },
            indexing: { label: 'Indexing', variant: 'warning', icon: <Database size={14} className="animate-pulse" />, color: '#f59e0b' },
            completed: { label: 'Completed', variant: 'success', icon: <CheckCircle size={14} />, color: '#10b981' },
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

    const activeJob = selectedJobId
        ? jobs.find(j => j.jobId === selectedJobId)
        : currentTabJobs[0];

    return (
        <Container fluid className="p-4 min-vh-100 d-flex flex-column" style={{ background: 'transparent' }}>
            <header className="mb-5 fade-in">
                <div className="d-flex align-items-center gap-3 mb-2">
                    <div className="bg-primary bg-opacity-10 p-3 rounded-4 border border-primary border-opacity-20 d-flex align-items-center justify-content-center">
                        <CloudUpload size={32} className="text-primary" />
                    </div>
                    <div>
                        <h2 className="fw-bold mb-0" style={{ color: 'var(--text-contrast)' }}>Cloud Ingestion</h2>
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
                                        onClick={() => { setActiveTab('judgments'); setSelectedJobId(null); }}
                                        className="rounded-pill py-2 px-4 border-0 transition-all duration-200 fw-semibold"
                                    >
                                        Judgments
                                    </Nav.Link>
                                </Nav.Item>
                                <Nav.Item>
                                    <Nav.Link
                                        active={activeTab === 'acts'}
                                        onClick={() => { setActiveTab('acts'); setSelectedJobId(null); }}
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
                                        className={`upload-zone rounded-3xl d-flex flex-column align-items-center justify-content-center p-5 text-center flex-grow-1 transition-all duration-500 ${isDragging ? 'bg-primary bg-opacity-10 border-primary shadow-2xl shadow-primary/20' : 'hover:bg-opacity-10 hover:border-primary/30'}`}
                                        style={{ border: '2px dashed', cursor: 'pointer', minHeight: '340px', background: 'var(--bg-dark)', borderColor: 'var(--border-color)' }}
                                        onDrop={handleDrop}
                                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <motion.div
                                            animate={isDragging ? { scale: 1.1, y: -10 } : { scale: 1, y: 0 }}
                                            className="bg-primary bg-opacity-10 p-5 rounded-circle mb-4 text-primary transition-transform duration-300 shadow-xl"
                                        >
                                            <CloudUpload size={52} strokeWidth={1.5} />
                                        </motion.div>
                                        <h4 className="fw-bold mb-2" style={{ color: 'var(--text-contrast)' }}>Stream Legal Files</h4>
                                        <p className="text-secondary small mb-4 max-w-xs mx-auto fw-medium">Drag PDF or DOCX files to begin neural indexing.</p>
                                        <Button variant="primary" className="rounded-xl px-5 py-2.5 fw-bold shadow-lg shadow-primary/20 transition-all hover:scale-105">
                                            Browse Files
                                        </Button>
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
                                                background: 'linear-gradient(90deg, #1E293B 0%, #0F172A 100%)',
                                                borderBottom: '2px solid #6366F1'
                                            }}
                                        >
                                            <div className="bg-white bg-opacity-10 p-2.5 rounded-xl border border-white border-opacity-10">
                                                <Scale className="text-white" size={24} strokeWidth={2.5} />
                                            </div>
                                            <div className="flex-grow-1 overflow-hidden">
                                                <div className="d-flex align-items-center gap-2 mb-0.5">
                                                    <h6 className="mb-0 fw-bold text-white text-truncate font-inter" style={{ fontSize: '1.05rem', letterSpacing: '-0.01em' }}>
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
                                                <span className="small fw-bold text-uppercase tracking-widest mb-2 d-block" style={{ color: '#94A3B8', fontSize: '10px' }}>Neural Summary</span>
                                                <div className="p-3.5 rounded-2xl bg-dark bg-opacity-20 border border-white border-opacity-5 mb-3" style={{ lineHeight: '1.7', color: '#E2E8F0', fontStyle: 'italic', fontSize: '0.95rem' }}>
                                                    {HighlightLegalText(activeJob.summary?.abstract || `Extracted segments from ${activeJob.filename}. The neural engine is currently mapping Section protocols and statutory dependencies for research retrieval.`)}
                                                </div>
                                            </div>

                                            <div className="d-flex flex-column gap-2.5">
                                                {[
                                                    { label: 'Origin', value: activeJob.summary?.court || 'Central Administration' },
                                                    { label: 'Complexity', value: 'High Accuracy Neural Map' },
                                                    { label: 'File Type', value: activeJob.filename.split('.').pop()?.toUpperCase() }
                                                ].map((meta, i) => (
                                                    <div key={i} className="d-flex justify-content-between align-items-center border-bottom border-white border-opacity-5 pb-2">
                                                        <span className="small fw-semibold" style={{ color: '#94A3B8' }}>{meta.label}</span>
                                                        <span className="small fw-bold text-white opacity-80">{meta.value}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                className="w-100 mt-4 rounded-xl py-2 fw-bold d-flex align-items-center justify-content-center gap-2 border-opacity-20"
                                                onClick={() => setSelectedJobId(null)}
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
                            <Badge className="bg-opacity-40 px-3.5 py-2 rounded-pill fw-bold tracking-wider" style={{ fontSize: '10px', background: 'var(--bg-soft)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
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
                                        <div className="d-inline-flex align-items-center justify-content-center mb-3 p-4 rounded-circle" style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)', boxShadow: '0 8px 32px rgba(99, 102, 241, 0.3)' }}>
                                            <Scale size={40} className="text-white" strokeWidth={2} />
                                        </div>
                                        <h4 className="fw-bold mb-2" style={{ color: 'var(--text-contrast)' }}>Legal Intelligence Hub</h4>
                                        <p className="small fw-medium mb-0" style={{ color: 'var(--text-secondary)' }}>Upload documents to activate the neural processing pipeline</p>
                                    </div>

                                    {/* Key Indian Legal Codes */}
                                    <Row className="g-3">
                                        <Col md={6}>
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(99, 102, 241, 0.05) 100%)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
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
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{ background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(168, 85, 247, 0.05) 100%)', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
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
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.05) 100%)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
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
                                            <div className="p-4 rounded-2xl transition-all hover:scale-102" style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(251, 146, 60, 0.05) 100%)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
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
                                                <Badge key={i} className="px-3 py-2 fw-semibold rounded-pill" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--text-main)', border: '1px solid rgba(99, 102, 241, 0.25)', fontSize: '11px' }}>
                                                    {type}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Call to Action */}
                                    <div className="text-center mt-2">
                                        <p className="small fw-bold text-uppercase tracking-widest mb-0" style={{ color: 'var(--text-secondary)', fontSize: '10px', opacity: 0.6 }}>
                                            Drag files or click browse to begin
                                        </p>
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
                                            onClick={() => setSelectedJobId(job.jobId)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            <Card className="glass rounded-3xl overflow-hidden shadow-2xl transition-all duration-300 border-opacity-50" style={{ borderColor: 'var(--border-color)' }}>
                                                <Card.Body className="p-4">
                                                    <div className="d-flex align-items-center gap-4 mb-4">
                                                        <div
                                                            className="p-3 rounded-2xl d-flex align-items-center justify-content-center shadow-lg"
                                                            style={{ background: `${info.color}15`, color: info.color }}
                                                        >
                                                            {info.icon}
                                                        </div>
                                                        <div className="flex-grow-1 overflow-hidden">
                                                            <div className="d-flex align-items-center justify-content-between mb-1">
                                                                <h6 className="mb-0 fw-bold text-truncate" style={{ color: 'var(--text-contrast)', fontSize: '1rem' }} title={job.filename}>{job.filename}</h6>
                                                                <span className="fw-bold tracking-tighter" style={{ fontSize: '1.2rem', color: info.color }}>{progress}%</span>
                                                            </div>
                                                            <div className="d-flex gap-2 align-items-center">
                                                                <Badge className="rounded-pill px-2 py-0.5" style={{ background: `${info.color}20`, color: info.color, fontSize: '9px', textTransform: 'uppercase' }}>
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
                                                                <span className="small fw-bold" style={{ fontSize: '0.65rem', color: '#fff' }}>
                                                                    {info.label.toUpperCase()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Attractive Stage Indicators */}
                                                    <div className="position-relative mb-5 px-3">
                                                        <div className="d-flex justify-content-between align-items-center position-relative z-10">
                                                            {ui_stages.map((stage) => {
                                                                const isPast = stages_order.indexOf(job.status as any) >= stages_order.indexOf(stage.key as any) || job.status === 'completed';
                                                                const isCurrent = (stage.key === 'parsing' && job.status === 'preview_ready') || (stage.key === job.status);

                                                                return (
                                                                    <div key={stage.key} className="d-flex flex-column align-items-center position-relative" style={{ width: '60px' }}>
                                                                        <motion.div
                                                                            initial={false}
                                                                            animate={{
                                                                                scale: isCurrent ? 1.2 : 1,
                                                                                backgroundColor: isCurrent ? stage.color : isPast ? `${stage.color}33` : 'var(--bg-soft)',
                                                                                borderColor: isCurrent || isPast ? stage.color : 'var(--border-color)',
                                                                                boxShadow: isCurrent ? `0 0 25px ${stage.color}88` : 'none'
                                                                            }}
                                                                            className="rounded-circle d-flex align-items-center justify-content-center transition-all duration-500 border-2"
                                                                            style={{
                                                                                width: '40px',
                                                                                height: '40px',
                                                                                color: isCurrent ? '#fff' : isPast ? stage.color : 'var(--text-secondary)',
                                                                                zIndex: 2
                                                                            }}
                                                                        >
                                                                            {isCurrent ? <Spinner animation="border" size="sm" style={{ width: '18px', height: '18px', color: '#fff' }} /> : <stage.icon size={16} strokeWidth={2.5} />}
                                                                            {isCurrent && (
                                                                                <motion.div
                                                                                    className="position-absolute rounded-circle"
                                                                                    initial={{ scale: 0.8, opacity: 0.5 }}
                                                                                    animate={{ scale: 2, opacity: 0 }}
                                                                                    transition={{ repeat: Infinity, duration: 1.5 }}
                                                                                    style={{ width: '40px', height: '40px', border: `2px solid ${stage.color}`, zIndex: 1 }}
                                                                                />
                                                                            )}
                                                                        </motion.div>
                                                                        <span className="mt-3 fw-bold tracking-tighter text-center" style={{ fontSize: '10px', color: isCurrent ? stage.color : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px', opacity: isCurrent || isPast ? 1 : 0.4 }}>
                                                                            {stage.label}
                                                                        </span>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                        {/* Connecting Line */}
                                                        <div className="position-absolute top-50 start-0 w-100 translate-middle-y px-5" style={{ height: '2px', background: 'var(--border-color)', zIndex: 1 }}>
                                                            <motion.div
                                                                className="h-100"
                                                                initial={{ width: 0 }}
                                                                animate={{ width: `${progress}%` }}
                                                                style={{ background: `linear-gradient(90deg, transparent, var(--primary))` }}
                                                            />
                                                        </div>
                                                    </div>

                                                    {job.error && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            className="mt-4 p-3 bg-danger bg-opacity-5 text-danger small rounded-2xl border border-danger border-opacity-10 d-flex align-items-center gap-2 shadow-inner"
                                                        >
                                                            <AlertCircle size={16} strokeWidth={2.5} />
                                                            <span className="fw-bold text-uppercase tracking-tight" style={{ fontSize: '11px', color: '#fff' }}>Error: {job.error}</span>
                                                        </motion.div>
                                                    )}

                                                    {job.status === 'completed' && job.summary && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            className="mt-4 p-3 bg-success bg-opacity-5 text-success small rounded-2xl border border-success border-opacity-10 d-flex align-items-center gap-2 shadow-inner"
                                                        >
                                                            <CheckCircle size={16} strokeWidth={2.5} />
                                                            <span className="fw-bold text-uppercase tracking-tight" style={{ fontSize: '11px', color: '#fff' }}>Vectorized: {job.summary.total_chunks} sectors mapped.</span>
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
