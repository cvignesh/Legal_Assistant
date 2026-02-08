import React, { useState } from 'react';
import { Card, Badge, Button, Collapse } from 'react-bootstrap';
import {
    Gavel,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    Copy,
    CheckCircle
} from 'lucide-react';

export interface GroupedSource {
    id: string;
    title: string;
    doc_url?: string;
    metadata: any;
    chunks: any[];
}

interface SourceCardProps {
    source: GroupedSource;
    onCopy: (text: string) => void;
}

const SourceCard: React.FC<SourceCardProps> = ({ source, onCopy }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const meta = source.metadata || {};

    const court = meta.court_name;
    const outcome = meta.outcome;
    const winningParty = meta.winning_party;

    let outcomeVariant = "secondary";
    if (outcome?.toLowerCase().includes("allowed") || outcome?.toLowerCase().includes("acquitted")) outcomeVariant = "success";
    else if (outcome?.toLowerCase().includes("dismissed") || outcome?.toLowerCase().includes("convicted")) outcomeVariant = "danger";
    else if (outcome?.toLowerCase().includes("disposed")) outcomeVariant = "warning";

    return (
        <Card className="glass rounded-xl shadow-xl transition-all hover:border-primary/20 group h-100 overflow-hidden font-inter" style={{ borderColor: 'var(--border-color)' }}>
            <Card.Body className="p-4">
                <div className="d-flex justify-content-between align-items-start mb-4 gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <div className="bg-primary bg-opacity-10 p-2 rounded-lg group-hover:bg-opacity-20 transition-all border border-primary border-opacity-10">
                            <Gavel size={18} className="text-primary" strokeWidth={2} />
                        </div>
                        <div className="overflow-hidden">
                            <h6 className="mb-0 fw-bold text-truncate font-inter" title={source.title} style={{ lineHeight: '1.4', color: 'var(--text-contrast)' }}>
                                {source.title}
                            </h6>
                            <p className="small mb-0 fw-medium opacity-70 text-truncate tracking-tight" style={{ color: 'var(--text-secondary)' }}>
                                {court || 'Official Records'} • {meta.year_of_judgment || 'N/A'}
                            </p>
                        </div>
                    </div>
                    {source.doc_url && (
                        <Button
                            variant="link"
                            size="sm"
                            className="p-2 text-primary hover:text-white transition-all rounded-lg bg-primary bg-opacity-0 hover:bg-opacity-10 d-flex align-items-center gap-2"
                            onClick={() => window.open(source.doc_url, '_blank')}
                        >
                            <span className="fw-bold" style={{ fontSize: '0.75rem' }}>PDF</span>
                            <ExternalLink size={14} strokeWidth={2.5} />
                        </Button>
                    )}
                </div>

                <div className="d-flex flex-wrap gap-2 mb-4">
                    {outcome && outcome !== "Unknown" && (
                        <Badge bg={outcomeVariant} className="bg-opacity-10 border fw-semibold py-1.5 px-2.5 rounded-pill font-inter" style={{ fontSize: '0.65rem', letterSpacing: '0.05em', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}>
                            {outcome.toUpperCase()}
                        </Badge>
                    )}
                    {winningParty && winningParty !== "None" && (
                        <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-5 fw-semibold py-1.5 px-2.5 rounded-pill font-inter d-flex align-items-center gap-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                            <CheckCircle size={10} strokeWidth={3} /> {winningParty.toUpperCase()}
                        </Badge>
                    )}
                </div>

                <Button
                    variant="link"
                    size="sm"
                    className="p-0 text-primary d-flex align-items-center gap-2 text-decoration-none fw-bold group-hover:gap-3 transition-all mb-3"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    <span style={{ fontSize: '0.8rem' }}>
                        {isExpanded ? "Hide analytical excerpts" : `Analyze ${source.chunks.length} extracted references`}
                    </span>
                    {isExpanded ? <ChevronUp size={14} strokeWidth={2.5} /> : <ChevronDown size={14} strokeWidth={2.5} />}
                </Button>

                <Collapse in={isExpanded}>
                    <div className="mt-3 d-flex flex-column gap-3">
                        {source.chunks.map((chunk, idx) => (
                            <div key={idx} className="rounded-xl p-3.5 border position-relative group/chunk hover:bg-opacity-50 transition-all shadow-inner" style={{ background: 'var(--bg-dark)', borderColor: 'var(--border-color)' }}>
                                <Button
                                    variant="link"
                                    className="position-absolute top-2 end-2 p-1.5 text-secondary hover:text-primary opacity-0 group-hover/chunk:opacity-100 transition-all rounded-lg"
                                    onClick={() => onCopy(chunk.text)}
                                >
                                    <Copy size={14} strokeWidth={2} />
                                </Button>
                                <p className="mb-2 italic-custom" style={{ fontSize: '0.8rem', lineHeight: '1.6', color: 'var(--text-main)' }}>
                                    "{chunk.text.includes("---") ? chunk.text.split("---").pop()?.trim() : chunk.text}"
                                </p>
                                <div className="d-flex align-items-center gap-1.5 fw-bold justify-content-end" style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>
                                    <span className="opacity-40">Confidence:</span>
                                    <span className="text-primary">{(chunk.score * 100).toFixed(0)}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </Collapse>
            </Card.Body>
        </Card>
    );
};

export default SourceCard;
