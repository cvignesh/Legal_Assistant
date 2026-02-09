import React, { useState } from 'react';
import { Card, Badge, Button, Collapse } from 'react-bootstrap';
import {
    Copy,
    ChevronDown,
    ChevronUp,
    FileText
} from 'lucide-react';

export interface Citation {
    chunk_id: string;
    score: number;
    text: string;
    source: string;
    metadata: any;
}

interface CitationCardProps {
    citation: Citation;
    onCopy: (text: string) => void;
}

const CitationCard: React.FC<CitationCardProps> = ({ citation, onCopy }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const meta = citation.metadata || {};

    const isJudgment = meta.case_title || meta.document_type === 'judgment';
    const isAct = meta.act_name || meta.document_type === 'act';

    const title = isJudgment
        ? `${meta.case_title}`
        : isAct
            ? `${meta.act_name}`
            : citation.source;

    const subtitle = isJudgment
        ? `${meta.court_name || 'In Judicial Records'} • ${meta.year_of_judgment || 'N/A'}`
        : isAct
            ? `Section ${meta.section_id || 'N/A'}`
            : '';

    const outcome = meta.outcome;
    const contentText = meta.supporting_quote || meta.original_context || citation.text;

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
                            <FileText size={18} className="text-primary" strokeWidth={2} />
                        </div>
                        <div className="overflow-hidden">
                            <h6 className="mb-0 fw-bold text-truncate font-inter" title={title} style={{ lineHeight: '1.4', color: 'var(--text-contrast)' }}>
                                {title}
                            </h6>
                            <p className="small mb-0 fw-medium opacity-70 text-truncate tracking-tight" style={{ color: 'var(--text-secondary)' }}>
                                {subtitle}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="link"
                        size="sm"
                        className="p-2 transition-all rounded-lg bg-white bg-opacity-0 hover:bg-opacity-10 d-flex shadow-inner"
                        style={{ color: 'var(--text-secondary)' }}
                        onClick={() => onCopy(contentText)}
                        title="Copy text"
                    >
                        <Copy size={16} strokeWidth={2.5} />
                    </Button>
                </div>

                <div className="d-flex flex-wrap gap-2 mb-4">
                    {outcome && outcome !== "Unknown" && (
                        <Badge bg={outcomeVariant} className="bg-opacity-10 border fw-semibold py-1.5 px-2.5 rounded-pill font-inter" style={{ fontSize: '0.65rem', letterSpacing: '0.05em', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}>
                            {outcome.toUpperCase()}
                        </Badge>
                    )}
                    {meta.party_role && meta.party_role !== "None" && (
                        <Badge className="bg-opacity-40 border fw-semibold py-1.5 px-2.5 rounded-pill font-inter" style={{ fontSize: '0.65rem', letterSpacing: '0.05em', background: 'var(--bg-soft)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                            {meta.party_role.toUpperCase()}
                        </Badge>
                    )}
                    <div className="ms-auto d-flex align-items-center gap-1.5 fw-bold" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        <span className="opacity-40">Match:</span>
                        <span className="text-primary">{(citation.score * 100).toFixed(0)}%</span>
                    </div>
                </div>

                <div className="bg-opacity-40 rounded-xl p-3.5 border-start border-primary border-3 mb-4 shadow-inner" style={{ background: 'var(--bg-dark)' }}>
                    <p className="mb-0 italic-custom" style={{ fontSize: '0.85rem', lineHeight: '1.6', color: 'var(--text-main)' }}>
                        "{citation.text.includes("---") ? citation.text.split("---").pop()?.trim() : citation.text}"
                    </p>
                </div>

                {meta.original_context && (
                    <div className="mt-3">
                        <Button
                            variant="link"
                            size="sm"
                            className="p-0 text-primary d-flex align-items-center gap-2 text-decoration-none fw-bold group-hover:gap-3 transition-all"
                            onClick={() => setIsExpanded(!isExpanded)}
                        >
                            <span style={{ fontSize: '0.8rem' }}>
                                {isExpanded ? "Collapse reference context" : "Explore full excerpt"}
                            </span>
                            {isExpanded ? <ChevronUp size={14} strokeWidth={2.5} /> : <ChevronDown size={14} strokeWidth={2.5} />}
                        </Button>

                        <Collapse in={isExpanded}>
                            <div className="mt-3 bg-opacity-60 p-4 rounded-xl border small font-inter shadow-inner" style={{ fontSize: '0.8rem', maxHeight: '200px', overflowY: 'auto', lineHeight: '1.6', background: 'var(--bg-dark)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                                {meta.original_context}
                            </div>
                        </Collapse>
                    </div>
                )}
            </Card.Body>
        </Card>
    );
};

export default CitationCard;
