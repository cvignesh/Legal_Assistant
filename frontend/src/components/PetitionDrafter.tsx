import React, { useState, useEffect } from 'react';
import {
    Container,
    Row,
    Col,
    Form,
    Button,
    Card,
    Badge,
    Spinner,
    Accordion,
    ProgressBar
} from 'react-bootstrap';
import {
    Gavel,
    ShieldCheck,
    AlertTriangle,
    Zap,
    CheckCircle,
    Copy,
    Edit3,
    Info,
    Clock,
    Shield,
    FileText,
    Search,
    BookOpen,
    Scale
} from 'lucide-react';
import { draftingAPI } from '../api';
import { DraftingResponse, DocumentType } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
    { value: 'police_complaint', label: 'Police Complaint' },
    { value: 'magistrate_156_3', label: 'Magistrate Petition u/s 156(3)' },
    { value: 'private_complaint_200', label: 'Private Complaint u/s 200' },
    { value: 'legal_notice', label: 'Legal Notice' }
];

const LOADING_STAGES = [
    { icon: <Search size={24} />, text: 'Extracting facts from your story...', duration: 4000 },
    { icon: <Scale size={24} />, text: 'Identifying applicable legal sections...', duration: 4000 },
    { icon: <ShieldCheck size={24} />, text: 'Verifying statutes in database...', duration: 4000 },
    { icon: <BookOpen size={24} />, text: 'Searching relevant judgments...', duration: 8000 },
    { icon: <Zap size={24} />, text: 'Analyzing citation relevance...', duration: 8000 },
    { icon: <Edit3 size={24} />, text: 'Drafting your petition...', duration: 0 }
];

const PetitionDrafter: React.FC = () => {
    const [userStory, setUserStory] = useState('');
    const [documentType, setDocumentType] = useState<DocumentType>('police_complaint');
    const [loading, setLoading] = useState(false);
    const [loadingStage, setLoadingStage] = useState(0);
    const { theme } = useTheme();
    const [result, setResult] = useState<DraftingResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [fixValues, setFixValues] = useState<{ [key: string]: string }>({});
    const [resolvedItems, setResolvedItems] = useState<{ [key: string]: boolean }>({});
    const [editableDraft, setEditableDraft] = useState<string>('');
    const [isEditing, setIsEditing] = useState(false);

    const handleGenerate = async (overrideStory?: string, overrideType?: DocumentType) => {
        const storyToUse = overrideStory || userStory;
        const typeToUse = overrideType || documentType;

        if (!storyToUse.trim()) return;

        setLoading(true);
        setLoadingStage(0);
        setError(null);
        setResult(null);
        setCopied(false);

        let currentStage = 0;
        const stageInterval = setInterval(() => {
            currentStage = (currentStage + 1) % LOADING_STAGES.length;
            setLoadingStage(currentStage);
        }, 4000);

        try {
            const data = await draftingAPI.generateDraft(storyToUse, typeToUse);
            clearInterval(stageInterval);
            setResult(data);
        } catch (err: any) {
            clearInterval(stageInterval);
            setError(err.response?.data?.detail || "Failed to generate draft");
        } finally {
            setLoading(false);
            setLoadingStage(0);
        }
    };

    const handleFixIssue = (issueText: string) => {
        if ((issueText.includes("Statutory Bar") && issueText.includes("Negotiable Instruments")) ||
            (issueText.includes("Private Complaint") && issueText.includes("Section 200"))) {
            setDocumentType('private_complaint_200');
            setResolvedItems(prev => ({ ...prev, [issueText]: true }));
        } else if (issueText.includes("Affidavit")) {
            setUserStory(prev => prev + "\n\n[Procedural Compliance: I undertake to file a sworn affidavit in support of this petition as per Priyanka Srivastava guidelines.]");
            setResolvedItems(prev => ({ ...prev, [issueText]: true }));
        }
    };

    const handleApplyFix = (itemText: string) => {
        const value = fixValues[itemText];
        if (!value) return;
        let newStory = userStory;
        if (itemText.includes("Local Police")) {
            newStory += `\n\n[Procedural Fact: The complainant approached the local police station on ${value} to lodge a complaint, but no action was taken.]`;
        } else if (itemText.includes("SP") || itemText.includes("DCP") || itemText.includes("Superior Officer")) {
            newStory += `\n\n[Procedural Fact: The complainant sent a written representation to the Superintendent of Police (SP) on ${value} by registered post.]`;
        }
        setUserStory(newStory);
        setFixValues(prev => { const next = { ...prev }; delete next[itemText]; return next; });
        setResolvedItems(prev => ({ ...prev, [itemText]: true }));
    };

    useEffect(() => {
        if (result?.draft_text) {
            setEditableDraft(result.draft_text);
            setIsEditing(false);
        }
    }, [result]);

    const handleCopyDraft = () => {
        if (editableDraft) {
            navigator.clipboard.writeText(editableDraft);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const getRiskVariant = (risk: string) => {
        if (risk === 'CRITICAL' || risk === 'HIGH') return 'danger';
        if (risk === 'MEDIUM') return 'warning';
        return 'success';
    };

    return (
        <Container fluid className="p-4 min-vh-100 pb-5 font-inter" style={{ background: 'transparent' }}>
            <header className="mb-5 fade-in">
                <div className="d-flex align-items-center gap-3 mb-2">
                    <div className="bg-primary bg-opacity-10 p-3 rounded-xl border border-primary border-opacity-20 d-flex align-items-center justify-content-center">
                        <FileText size={32} className="text-primary" />
                    </div>
                    <div>
                        <h2 className="fw-bold mb-0 tracking-tight" style={{ color: 'var(--text-contrast)' }}>Legal Petition Drafter</h2>
                        <p className="mb-0 fw-medium" style={{ color: 'var(--text-secondary)' }}>Precision AI-powered drafting engine for court-ready judicial documents.</p>
                    </div>
                </div>
            </header>

            <Row className="g-4">
                <Col lg={4}>
                    <Card className="glass rounded-2xl shadow-2xl overflow-hidden sticky-top" style={{ top: '24px', borderColor: 'var(--border-color)' }}>
                        <Card.Body className="p-4">
                            <h5 className="fw-semibold mb-4 d-flex align-items-center gap-2" style={{ color: 'var(--text-contrast)' }}>
                                <Zap size={20} className="text-primary" strokeWidth={2} />
                                Drafting Parameters
                            </h5>

                            <Form.Group className="mb-4">
                                <Form.Label className="small fw-semibold text-secondary text-uppercase tracking-wider mb-2">Document Type</Form.Label>
                                <Form.Select
                                    value={documentType}
                                    onChange={(e) => setDocumentType(e.target.value as DocumentType)}
                                    className="rounded-xl py-2.5 px-3 shadow-none focus-border-primary transition-all cursor-pointer font-inter"
                                    style={{
                                        color: 'var(--text-main)',
                                        borderColor: 'var(--border-color)',
                                        background: theme === 'light' ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.2)'
                                    }}
                                >
                                    {DOCUMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </Form.Select>
                            </Form.Group>

                            <Form.Group className="mb-4">
                                <Form.Label className="small fw-semibold text-secondary text-uppercase tracking-wider mb-2">Case Narrative</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={10}
                                    value={userStory}
                                    onChange={(e) => setUserStory(e.target.value)}
                                    placeholder="Detail the sequence of events chronologically, including names, dates, and specific legal violations observed..."
                                    className="rounded-xl p-3 shadow-none resize-none focus-border-primary transition-all font-inter"
                                    style={{
                                        lineHeight: '1.6',
                                        color: 'var(--text-main)',
                                        borderColor: 'var(--border-color)',
                                        background: theme === 'light' ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.2)'
                                    }}
                                />
                                <div className="mt-2 d-flex justify-content-between">
                                    <span className="small fw-bold" style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{userStory.length} characters</span>
                                    <span className="small fw-bold" style={{ color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Ready for Analysis</span>
                                </div>
                            </Form.Group>

                            <Button
                                variant="primary"
                                className="w-100 py-3 rounded-xl fw-bold shadow-lg shadow-primary/20 d-flex align-items-center justify-content-center gap-2 transition-transform hover-translate-y-1"
                                onClick={() => handleGenerate()}
                                disabled={loading || !userStory.trim()}
                            >
                                {loading ? <Spinner animation="border" size="sm" /> : <Gavel size={20} strokeWidth={2.5} />}
                                {loading ? "Analyzing Legal Context..." : "Generate Petition Draft"}
                            </Button>

                            <AnimatePresence>
                                {loading && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="mt-4 p-4 rounded-2xl bg-opacity-5 border text-center"
                                        style={{ background: 'var(--bg-soft)', borderColor: 'var(--border-color)' }}
                                    >
                                        <div className="text-primary mb-3">
                                            {LOADING_STAGES[loadingStage].icon}
                                        </div>
                                        <p className="small fw-semibold mb-2" style={{ color: 'var(--text-main)' }}>
                                            {LOADING_STAGES[loadingStage].text}
                                        </p>
                                        <ProgressBar
                                            now={(loadingStage + 1) * 16.6}
                                            variant="primary"
                                            className="mt-3 bg-dark bg-opacity-50 rounded-pill"
                                            style={{ height: '6px' }}
                                        />
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="mt-4 p-3 rounded-xl bg-danger bg-opacity-20 border border-danger border-opacity-30 d-flex align-items-center gap-2 shadow-lg shadow-danger/10"
                                >
                                    <AlertTriangle size={18} className="text-danger flex-shrink-0" />
                                    <span className="fw-bold small" style={{ color: 'var(--text-main)', fontSize: '11px', letterSpacing: '0.3px' }}>Error: {error}</span>
                                </motion.div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>

                <Col lg={8}>
                    {!result && !loading && (
                        <div className="h-100 d-flex flex-column align-items-center justify-content-center text-center p-5 rounded-2xl border border-dashed transition-all" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="p-4 rounded-circle mb-4" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border-color)' }}>
                                <FileText size={48} className="text-secondary opacity-20" strokeWidth={1} />
                            </div>
                            <h4 className="fw-semibold mb-2" style={{ color: 'var(--text-contrast)' }}>Awaiting Case Input</h4>
                            <p className="fw-medium mx-auto" style={{ maxWidth: 350, color: 'var(--text-secondary)' }}>
                                Provide your case story and select a document type to start the AI-powered drafting process.
                            </p>
                        </div>
                    )}

                    {result && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="d-flex flex-column gap-4"
                        >
                            {result.procedural_analysis && (
                                <Card className={cn(
                                    "glass border-start border-4 rounded-2xl overflow-hidden",
                                    `border-${getRiskVariant(result.procedural_analysis.risk_level)}`
                                )} style={{ borderColor: 'var(--border-color)' }}>
                                    <Card.Body className="p-4">
                                        <div className="d-flex justify-content-between align-items-center mb-4">
                                            <div className="d-flex align-items-center gap-3">
                                                <div className={cn("p-2.5 rounded-xl bg-opacity-10", `bg-${getRiskVariant(result.procedural_analysis.risk_level)} text-${getRiskVariant(result.procedural_analysis.risk_level)}`)}>
                                                    <Shield size={24} strokeWidth={2} />
                                                </div>
                                                <div>
                                                    <h5 className="fw-bold mb-0" style={{ color: 'var(--text-contrast)' }}>Procedural Compliance Audit</h5>
                                                    <p className="small mb-0 fw-medium" style={{ color: 'var(--text-secondary)' }}>Automated validation of statutory pre-conditions.</p>
                                                </div>
                                            </div>
                                            <Badge className="px-3 py-2 rounded-pill font-inter fw-semibold border" style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)', background: 'var(--pill-bg)' }}>
                                                Risk Index: {result.procedural_analysis.risk_level} ({result.procedural_analysis.score}/100)
                                            </Badge>
                                        </div>

                                        <div className="d-flex flex-column gap-3">
                                            {result.procedural_analysis.issues.map((issue, i) => (
                                                <div key={i} className="rounded-xl p-3.5 transition-all" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border-color)' }}>
                                                    <div className="d-flex align-items-start gap-3">
                                                        <AlertTriangle size={18} className="text-danger flex-shrink-0 mt-1" />
                                                        <div className="flex-grow-1">
                                                            <p className="small fw-medium mb-2" style={{ color: 'var(--text-contrast)' }}>{issue}</p>
                                                            {resolvedItems[issue] ? (
                                                                <Badge className="text-success border border-success border-opacity-20 px-3 py-1.5 rounded-pill fw-semibold" style={{ background: 'var(--pill-bg)' }}>
                                                                    Requirement Met ✅
                                                                </Badge>
                                                            ) : (
                                                                <div className="d-flex gap-2">
                                                                    <Button size="sm" variant="outline-danger" onClick={() => handleFixIssue(issue)} className="rounded-pill px-3 py-1 fw-semibold transition-all">
                                                                        Apply Strategic Fix
                                                                    </Button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}

                                            {result.procedural_analysis.missing_mandatory_components.map((item, i) => (
                                                <div key={i} className="rounded-xl p-3.5" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border-color)' }}>
                                                    <div className="d-flex align-items-start gap-3">
                                                        <Clock size={18} className="text-warning flex-shrink-0 mt-1" />
                                                        <div className="flex-grow-1">
                                                            <p className="small fw-medium mb-2" style={{ color: 'var(--text-contrast)' }}>{item}</p>
                                                            {resolvedItems[item] ? (
                                                                <Badge className="text-success border border-success border-opacity-20 px-3 py-1.5 rounded-pill fw-semibold" style={{ background: 'var(--pill-bg)' }}>
                                                                    Information Captured ✅
                                                                </Badge>
                                                            ) : (
                                                                (item.includes("Local Police") || item.includes("SP") || item.includes("DCP") || item.includes("Superior Officer")) && (
                                                                    <div className="d-flex gap-2">
                                                                        <Form.Control
                                                                            size="sm"
                                                                            placeholder="Enter compliance date..."
                                                                            className="rounded-lg w-auto font-inter"
                                                                            style={{
                                                                                color: 'var(--text-main)',
                                                                                borderColor: 'var(--border-color)',
                                                                                background: theme === 'light' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.4)'
                                                                            }}
                                                                            value={fixValues[item] || ''}
                                                                            onChange={(e) => setFixValues(prev => ({ ...prev, [item]: e.target.value }))}
                                                                        />
                                                                        <Button size="sm" variant="warning" className="rounded-lg px-3 fw-bold shadow-sm" onClick={() => handleApplyFix(item)}>Update Case</Button>
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {Object.keys(resolvedItems).length > 0 && (
                                            <div className="mt-4 p-3 bg-success bg-opacity-5 border border-success border-opacity-10 rounded-xl d-flex align-items-center justify-content-between">
                                                <div className="d-flex align-items-center gap-2">
                                                    <CheckCircle size={20} className="text-success" />
                                                    <span className="fw-semibold small" style={{ color: 'var(--text-contrast)' }}>Procedural Gaps Addressed</span>
                                                </div>
                                                <Button variant="success" size="sm" onClick={() => handleGenerate()} className="rounded-pill px-4 fw-bold shadow-sm">
                                                    Sync & Re-draft
                                                </Button>
                                            </div>
                                        )}
                                    </Card.Body>
                                </Card>
                            )}

                            {/* Generated Draft - Central focus */}
                            <Card className="glass rounded-2xl overflow-hidden shadow-3xl" style={{ borderColor: 'var(--border-color)' }}>
                                <Card.Header className="border-bottom p-4 d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--border-color)', background: theme === 'light' ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.2)' }}>
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="bg-primary bg-opacity-10 p-2 rounded-lg">
                                            <FileText size={22} className="text-primary" strokeWidth={2} />
                                        </div>
                                        <div>
                                            <h5 className="fw-bold mb-0" style={{ color: 'var(--text-contrast)' }}>Judicial Petition Draft</h5>
                                            <span className="small fw-medium" style={{ color: 'var(--text-secondary)' }}>AI-Verified Legal Structure</span>
                                        </div>
                                    </div>
                                    <div className="d-flex gap-3">
                                        <Button
                                            variant={isEditing ? "primary" : "outline-secondary"}
                                            size="sm"
                                            className="rounded-xl px-3 py-2 d-flex align-items-center gap-2 fw-semibold transition-all"
                                            onClick={() => setIsEditing(!isEditing)}
                                        >
                                            {isEditing ? <CheckCircle size={16} /> : <Edit3 size={16} />}
                                            {isEditing ? "Finalize" : "Refine Draft"}
                                        </Button>
                                        <Button
                                            variant={copied ? "success" : "outline-primary"}
                                            size="sm"
                                            className="rounded-xl px-3 py-2 d-flex align-items-center gap-2 fw-semibold transition-all shadow-sm"
                                            onClick={handleCopyDraft}
                                        >
                                            {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
                                            {copied ? "Copied" : "Copy to Clipboard"}
                                        </Button>
                                    </div>
                                </Card.Header>
                                <Card.Body className="p-0">
                                    <Form.Control
                                        as="textarea"
                                        readOnly={!isEditing}
                                        value={editableDraft}
                                        onChange={(e) => setEditableDraft(e.target.value)}
                                        className={cn(
                                            "border-0 shadow-none p-5 rounded-0 font-inter transition-all duration-300",
                                            isEditing ? (theme === 'light' ? "bg-white" : "bg-dark bg-opacity-80") : (theme === 'light' ? "bg-white bg-opacity-40" : "bg-dark bg-opacity-20 text-opacity-90")
                                        )}
                                        style={{
                                            lineHeight: '1.9',
                                            fontSize: '1rem',
                                            minHeight: '700px',
                                            letterSpacing: '0.01em',
                                            color: 'var(--text-main)'
                                        }}
                                    />
                                </Card.Body>
                            </Card>

                            <Accordion className="rounded-2xl overflow-hidden shadow-sm" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border-color)' }}>
                                <Accordion.Item eventKey="0" className="bg-transparent border-0 border-bottom" style={{ borderColor: 'var(--border-color)' }}>
                                    <Accordion.Header className="bg-transparent">
                                        <div className="d-flex align-items-center gap-3 py-1">
                                            <Info size={18} className="text-primary" />
                                            <span className="fw-semibold font-inter" style={{ color: 'var(--text-contrast)' }}>Verified Chronology & Extracted Facts</span>
                                        </div>
                                    </Accordion.Header>
                                    <Accordion.Body className="p-4" style={{ background: 'var(--bg-dark)' }}>
                                        <div className="d-flex flex-column gap-4">
                                            <div>
                                                <h6 className="fw-bold text-primary mb-3 small tracking-widest text-uppercase">Timeline Analysis</h6>
                                                <div className="d-flex flex-column gap-3 ps-3 border-start" style={{ borderColor: 'var(--border-color)' }}>
                                                    {result.facts.chronology.map((event, idx) => (
                                                        <div key={idx} className="d-flex gap-3 align-items-start position-relative">
                                                            <div className="rounded-lg d-flex align-items-center justify-content-center flex-shrink-0 text-primary fw-bold"
                                                                style={{
                                                                    width: '28px',
                                                                    height: '28px',
                                                                    fontSize: '11px',
                                                                    background: 'var(--accent-bg)',
                                                                    border: '1px solid var(--border-color)'
                                                                }}>
                                                                {idx + 1}
                                                            </div>
                                                            <p className="mb-0 small fw-medium mt-1" style={{ color: 'var(--text-main)' }}>{event}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <Row className="g-4 border-top pt-4 mt-2" style={{ borderColor: 'var(--border-color)' }}>
                                                <Col md={6}>
                                                    <div className="mb-4">
                                                        <h6 className="fw-bold text-primary mb-2 small tracking-widest text-uppercase opacity-80">Parties Involved</h6>
                                                        <p className="small fw-medium mb-1 opacity-75" style={{ color: 'var(--text-main)' }}>Complainant: {result.facts.complainant_details}</p>
                                                        <p className="small fw-medium opacity-75" style={{ color: 'var(--text-main)' }}>Accused: {result.facts.accused_details}</p>
                                                    </div>
                                                </Col>
                                                <Col md={6}>
                                                    <div className="mb-4">
                                                        <h6 className="fw-bold text-primary mb-2 small tracking-widest text-uppercase opacity-80">Incident Metadata</h6>
                                                        <p className="small fw-medium mb-1 opacity-75" style={{ color: 'var(--text-main)' }}>Location: {result.facts.place_of_occurence}</p>
                                                        <p className="small fw-medium opacity-75" style={{ color: 'var(--text-main)' }}>Date/Time: {result.facts.date_of_occurence}</p>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </div>
                                    </Accordion.Body>
                                </Accordion.Item>
                            </Accordion>
                        </motion.div>
                    )}
                </Col>
            </Row>
        </Container>
    );
};

export default PetitionDrafter;
