import { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Badge, Spinner } from 'react-bootstrap';
import {
    TrendingUp,
    FileText,
    Scale,
    AlertCircle,
    BarChart3
} from 'lucide-react';
import { viabilityAPI } from '../api';
import { PredictionResult } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const ViabilityPredictor = () => {
    const [facts, setFacts] = useState('');
    const [loading, setLoading] = useState(false);
    const { theme } = useTheme();
    const [result, setResult] = useState<PredictionResult | null>(null);

    const handlePredict = async () => {
        if (!facts.trim()) return;
        setLoading(true);
        try {
            const data = await viabilityAPI.predict({ facts });
            setResult(data);
        } catch (error) {
            console.error('Prediction failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const getScoreColor = (score: number) => {
        if (score >= 70) return '#10b981';
        if (score >= 40) return '#f59e0b';
        return '#ef4444';
    };

    return (
        <Container fluid className="p-4 min-vh-100 font-inter" style={{ background: 'transparent' }}>
            <header className="mb-5 fade-in">
                <div className="d-flex align-items-center gap-3 mb-2">
                    <div className="bg-primary bg-opacity-10 p-3 rounded-xl border border-primary border-opacity-20 d-flex align-items-center justify-content-center">
                        <TrendingUp size={32} className="text-primary" />
                    </div>
                    <div>
                        <h2 className="fw-bold mb-0 tracking-tight" style={{ color: 'var(--text-contrast)' }}>Case Viability Predictor</h2>
                        <p className="mb-0 fw-medium" style={{ color: 'var(--text-secondary)' }}>AI-powered probability analysis based on legal precedents and judicial trends.</p>
                    </div>
                </div>
            </header>

            <Row className="g-4">
                <Col lg={4}>
                    <Card className="glass rounded-2xl shadow-2xl overflow-hidden sticky-top" style={{ top: '24px', borderColor: 'var(--border-color)' }}>
                        <Card.Body className="p-4">
                            <h5 className="fw-semibold mb-4 d-flex align-items-center gap-2" style={{ color: 'var(--text-contrast)' }}>
                                <FileText size={20} className="text-primary" strokeWidth={2} />
                                Case Parameters
                            </h5>
                            <Form>
                                <Form.Group className="mb-4">
                                    <Form.Label className="small fw-semibold text-secondary text-uppercase tracking-wider mb-2">Statement of Facts</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={8}
                                        value={facts}
                                        onChange={(e) => setFacts(e.target.value)}
                                        placeholder="Detailed case narrative including key legal points..."
                                        className="rounded-xl p-3 shadow-none focus-border-primary transition-all font-inter"
                                        style={{
                                            lineHeight: '1.6',
                                            color: 'var(--text-main)',
                                            borderColor: 'var(--border-color)',
                                            background: theme === 'light' ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.2)'
                                        }}
                                    />
                                </Form.Group>

                                <Button
                                    variant="primary"
                                    className="w-100 py-3 rounded-xl fw-bold d-flex align-items-center justify-content-center gap-2 shadow-lg shadow-primary/20 transition-all hover-scale-105"
                                    onClick={handlePredict}
                                    disabled={loading || !facts.trim()}
                                >
                                    {loading ? (
                                        <>
                                            <Spinner animation="border" size="sm" />
                                            <span>Analyzing Precedents...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Scale size={20} />
                                            <span>Run Viability Analysis</span>
                                        </>
                                    )}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>

                <Col lg={8}>
                    <AnimatePresence mode="wait">
                        {!result && !loading && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="h-100 d-flex flex-column align-items-center justify-content-center text-center p-5 rounded-3xl border border-dashed"
                                style={{ background: 'var(--bg-soft)', borderColor: 'var(--border-color)', minHeight: '500px' }}
                            >
                                <div className="bg-primary bg-opacity-5 p-4 rounded-circle mb-4">
                                    <BarChart3 size={48} className="text-primary opacity-20" />
                                </div>
                                <h4 className="fw-bold" style={{ color: 'var(--text-contrast)' }}>Ready for Prediction</h4>
                                <p className="text-secondary max-w-sm mx-auto fw-medium">Input case details to generate neural insights and outcome probabilities based on judicial history.</p>
                            </motion.div>
                        )}

                        {loading && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="h-100 d-flex flex-column align-items-center justify-content-center text-center p-5 rounded-3xl"
                                style={{ background: 'var(--bg-soft)', minHeight: '500px' }}
                            >
                                <Spinner animation="grow" variant="primary" className="mb-4" />
                                <h4 className="fw-bold" style={{ color: 'var(--text-contrast)' }}>Neural Engine Processing</h4>
                                <p className="text-secondary fw-medium">Scanning millions of past judgments for relevant patterns...</p>
                            </motion.div>
                        )}

                        {result && !loading && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="d-flex flex-column gap-4"
                            >
                                <Card className="glass rounded-3xl shadow-2xl border-0 overflow-hidden" style={{ borderColor: 'var(--border-color)' }}>
                                    <Card.Body className="p-5">
                                        <Row className="align-items-center">
                                            <Col md={7}>
                                                <h3 className="fw-bold mb-4" style={{ color: 'var(--text-contrast)' }}>Probability Assessment</h3>
                                                <div className="d-flex align-items-baseline gap-2 mb-2">
                                                    <span className="display-3 fw-bold tracking-tighter" style={{ color: getScoreColor(result.viability_score) }}>
                                                        {result.viability_score}%
                                                    </span>
                                                    <span className="h4 fw-bold text-secondary text-uppercase tracking-widest" style={{ fontSize: '1rem' }}>Viability Index</span>
                                                </div>
                                                <p className="h5 fw-medium mb-0 opacity-80" style={{ color: 'var(--text-main)', lineHeight: '1.6' }}>
                                                    {result.viability_label} • Analysis based on {result.total_analyzed} historic cases.
                                                </p>
                                            </Col>
                                            <Col md={5} className="d-flex justify-content-center">
                                                <div className="position-relative" style={{ width: '200px', height: '200px' }}>
                                                    <svg viewBox="0 0 36 36" className="w-100 h-100">
                                                        <path
                                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                                            fill="none"
                                                            stroke="var(--border-color)"
                                                            strokeWidth="3"
                                                        />
                                                        <motion.path
                                                            initial={{ strokeDasharray: "0, 100" }}
                                                            animate={{ strokeDasharray: `${result.viability_score}, 100` }}
                                                            transition={{ duration: 1.5, ease: "easeOut" }}
                                                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                                            fill="none"
                                                            stroke={getScoreColor(result.viability_score)}
                                                            strokeWidth="3"
                                                        />
                                                    </svg>
                                                    <div className="position-absolute top-50 start-50 translate-middle text-center">
                                                        <span className="h1 fw-bold mb-0" style={{ color: getScoreColor(result.viability_score) }}>
                                                            {result.viability_score}%
                                                        </span>
                                                    </div>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Card.Body>
                                </Card>

                                <Row className="g-4">
                                    <Col md={12}>
                                        <Card className="glass rounded-3xl shadow-xl overflow-hidden border-0" style={{ borderColor: 'var(--border-color)' }}>
                                            <Card.Body className="p-4">
                                                <h5 className="fw-bold mb-4 d-flex align-items-center gap-2" style={{ color: 'var(--text-contrast)' }}>
                                                    <AlertCircle size={20} className="text-primary" />
                                                    Strategic Guidance
                                                </h5>
                                                <p className="fw-medium px-2" style={{ color: 'var(--text-main)', fontSize: '1.05rem', lineHeight: '1.7' }}>
                                                    {result.strategic_advice}
                                                </p>
                                            </Card.Body>
                                        </Card>
                                    </Col>

                                    <Col md={12}>
                                        <div className="d-flex align-items-center gap-3 mb-4">
                                            <h5 className="fw-bold mb-0" style={{ color: 'var(--text-contrast)' }}>Top Relevant Precedents</h5>
                                            <Badge className="px-3 py-2 rounded-pill fw-bold border" style={{
                                                background: 'var(--pill-bg)',
                                                color: 'var(--primary)',
                                                borderColor: 'var(--border-color)'
                                            }}>
                                                {result.top_precedents.length} MATCHES
                                            </Badge>
                                        </div>
                                        <div className="d-flex flex-column gap-3">
                                            {result.top_precedents.map((caseMatch, idx) => (
                                                <Card key={idx} className="glass rounded-2xl shadow-lg border-opacity-40 transition-all hover:translate-x-1" style={{ borderColor: 'var(--border-color)' }}>
                                                    <Card.Body className="p-4">
                                                        <div className="d-flex justify-content-between align-items-start mb-3">
                                                            <div>
                                                                <h6 className="fw-bold mb-1" style={{ color: 'var(--text-contrast)', fontSize: '1.1rem' }}>{caseMatch.case_title}</h6>
                                                                <div className="d-flex align-items-center gap-2 small fw-bold text-uppercase tracking-wider opacity-60" style={{ color: 'var(--text-secondary)' }}>
                                                                    <span>{caseMatch.court}</span>
                                                                    <span>•</span>
                                                                    <span>Match Score: {(caseMatch.score * 100).toFixed(0)}%</span>
                                                                </div>
                                                            </div>
                                                            <Badge className="text-uppercase px-3 py-2 rounded-pill border fw-bold" style={{
                                                                fontSize: '0.65rem',
                                                                borderColor: 'var(--border-color)',
                                                                color: 'var(--text-contrast)',
                                                                background: 'var(--pill-bg)'
                                                            }}>
                                                                {caseMatch.outcome}
                                                            </Badge>
                                                        </div>
                                                        <p className="small mb-0 opacity-80" style={{ color: 'var(--text-main)', lineHeight: '1.5' }}>
                                                            {caseMatch.snippet}
                                                        </p>
                                                    </Card.Body>
                                                </Card>
                                            ))}
                                        </div>
                                    </Col>
                                </Row>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </Col>
            </Row>
        </Container>
    );
};

export default ViabilityPredictor;
