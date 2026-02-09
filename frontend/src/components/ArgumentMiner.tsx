import React, { useState } from 'react';
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Card,
  Spinner,
  ProgressBar,
  Badge
} from 'react-bootstrap';
import {
  Search,
  Scale,
  ShieldCheck,
  ShieldAlert,
  Trophy,
  ExternalLink,
  Copy,
  Zap
} from 'lucide-react';
import { runArgumentMiner } from "../api";
import { ArgumentMinerResponse } from "../types";
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}


const ArgumentMiner: React.FC = () => {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"case" | "facts">("facts");
  const [result, setResult] = useState<ArgumentMinerResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const { theme } = useTheme();
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const payload =
        mode === "case"
          ? { mode, case_id: input }
          : { mode, facts: input };

      const data = await runArgumentMiner(payload);
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Argument mining failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = () => {
    if (result?.doc_url) {
      window.open(result.doc_url, '_blank');
    } else if (result) {
      const text = `Prosecution: ${result.prosecution_arguments.length} | Defense: ${result.defense_arguments.length} | Confidence: ${result.winning_argument.confidence}%`;
      navigator.clipboard.writeText(text);
    }
  };

  return (
    <Container fluid className="p-4 min-vh-100 font-inter" style={{ background: 'transparent' }}>
      <header className="mb-5 fade-in">
        <div className="d-flex align-items-center gap-3 mb-2">
          <div className="position-relative">
            <div className="bg-primary bg-opacity-10 p-3 rounded-xl border border-primary border-opacity-20 d-flex align-items-center justify-content-center position-relative z-10">
              <Zap size={32} className="text-primary" />
            </div>
            <div className="position-absolute w-100 h-100 top-0 start-0 opacity-40" style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)', filter: 'blur(12px)', zIndex: 0 }} />
          </div>
          <div>
            <h2 className="fw-bold mb-0 tracking-tight" style={{ color: 'var(--text-contrast)' }}>Legal Argument Miner</h2>
            <p className="mb-0 fw-medium" style={{ color: 'var(--text-secondary)' }}>Discover and analyze opposing legal arguments and strategies with AI precision.</p>
          </div>
        </div>
      </header>

      {error && (
        <div style={{
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          color: "#ef4444",
          padding: "15px",
          borderRadius: "12px",
          marginBottom: "20px",
          border: "1px solid rgba(239, 68, 68, 0.2)",
          fontWeight: "600"
        }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      <Row className="g-4">
        <Col lg={4}>
          <Card className="glass rounded-2xl shadow-2xl overflow-hidden sticky-top" style={{ top: '24px', borderColor: 'var(--border-color)' }}>
            <Card.Body className="p-4">
              <div className="d-flex gap-2.5 mb-4">
                <Button
                  variant={mode === 'facts' ? 'primary' : 'outline-secondary'}
                  size="sm"
                  className={cn("rounded-pill px-4 py-2 fw-semibold transition-all shadow-sm")}
                  style={{ color: mode === 'facts' ? '#fff' : 'var(--text-secondary)', borderColor: mode === 'facts' ? 'var(--primary)' : 'var(--border-color)' }}
                  onClick={() => setMode('facts')}
                >
                  Analyze Facts
                </Button>
                <Button
                  variant={mode === 'case' ? 'primary' : 'outline-secondary'}
                  size="sm"
                  className={cn("rounded-pill px-4 py-2 fw-semibold transition-all shadow-sm")}
                  style={{ color: mode === 'case' ? '#fff' : 'var(--text-secondary)', borderColor: mode === 'case' ? 'var(--primary)' : 'var(--border-color)' }}
                  onClick={() => setMode('case')}
                >
                  Case ID Mode
                </Button>
              </div>

              <Form.Group className="mb-4">
                <Form.Label className="small fw-semibold text-secondary text-uppercase tracking-wider mb-2">
                  {mode === 'case' ? 'Case Identifier' : 'Case Scenario / Fact Pattern'}
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={8}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={mode === 'case' ? "E.g., 2024-SC-1234" : "Detail the legal scenario or enter facts for argument extraction..."}
                  className="rounded-xl p-3.5 shadow-none resize-none focus-border-primary transition-all font-inter"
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
                className="w-100 py-3 rounded-xl fw-bold shadow-lg shadow-primary/20 d-flex align-items-center justify-content-center gap-2 transition-transform hover-translate-y-1"
                onClick={handleAnalyze}
                disabled={loading || !input.trim()}
              >
                {loading ? <Spinner animation="border" size="sm" /> : <Search size={20} strokeWidth={2.5} />}
                {loading ? 'Mining Arguments...' : 'Run Analysis Engine'}
              </Button>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={8}>
          <AnimatePresence mode="wait">
            {!result && !loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-100 d-flex flex-column align-items-center justify-content-center text-center p-5 rounded-2xl border border-dashed transition-all"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="p-4 rounded-circle mb-4" style={{ background: 'var(--bg-soft)', border: '1px solid var(--border-color)' }}>
                  <Scale size={48} className="text-secondary opacity-20" strokeWidth={1} />
                </div>
                <h4 className="fw-semibold mb-2" style={{ color: 'var(--text-contrast)' }}>No Arguments Extracted</h4>
                <p className="fw-medium mx-auto" style={{ maxWidth: 350, color: 'var(--text-secondary)' }}>
                  Analyze a case or facts to view detailed prosecution and defense arguments generated by our neural engine.
                </p>
              </motion.div>
            )}

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-100 d-flex flex-column align-items-center justify-content-center text-center p-5"
              >
                <Spinner animation="grow" variant="primary" className="mb-4 shadow-lg shadow-primary/30" />
                <h4 className="fw-semibold" style={{ color: 'var(--text-contrast)' }}>Deconstructing Legal Logic</h4>
                <p className="text-secondary fw-medium">Extracting multi-dimensional arguments from historical records and precedents...</p>
              </motion.div>
            )}

            {result && !loading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="d-flex flex-column gap-4"
              >
                <Row className="g-4">
                  <Col md={6}>
                    <Card className="glass h-100 rounded-2xl overflow-hidden shadow-xl" style={{ borderColor: 'var(--border-color)' }}>
                      <div className="bg-primary bg-opacity-10 px-4 py-3.5 d-flex align-items-center gap-2 border-bottom border-primary border-opacity-5 position-relative">
                        <div className="position-relative z-10 d-flex align-items-center gap-2">
                          <ShieldCheck size={20} className="text-primary" strokeWidth={2} />
                          <h6 className="mb-0 fw-bold text-primary text-uppercase tracking-wider" style={{ fontSize: '0.8rem' }}>Prosecution Strategy</h6>
                        </div>
                        <div className="position-absolute w-100 h-100 top-0 start-0 opacity-10" style={{ background: 'radial-gradient(circle at 10% 50%, var(--primary) 0%, transparent 80%)' }} />
                      </div>
                      <Card.Body className="p-4">
                        <ul className="list-unstyled mb-0 d-flex flex-column gap-4">
                          {result.prosecution_arguments.map((arg, i) => (
                            <li key={i} className="d-flex gap-3 small align-items-start">
                              <span className="fw-bold rounded-lg d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  fontSize: '11px',
                                  background: 'var(--pill-bg)',
                                  color: 'var(--primary)',
                                  border: '1px solid var(--border-color)'
                                }}>
                                0{i + 1}
                              </span>
                              <span className="fw-medium mt-1 l-height-relaxed" style={{ lineHeight: '1.6', color: 'var(--text-main)' }}>{arg}</span>
                            </li>
                          ))}
                        </ul>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={6}>
                    <Card className="glass h-100 rounded-2xl overflow-hidden shadow-xl" style={{ borderColor: 'var(--border-color)' }}>
                      <div className="bg-danger bg-opacity-10 px-4 py-3.5 d-flex align-items-center gap-2 border-bottom border-danger border-opacity-5 position-relative">
                        <div className="position-relative z-10 d-flex align-items-center gap-2">
                          <ShieldAlert size={20} className="text-danger" strokeWidth={2} />
                          <h6 className="mb-0 fw-bold text-danger text-uppercase tracking-wider" style={{ fontSize: '0.8rem' }}>Defense Strategy</h6>
                        </div>
                        <div className="position-absolute w-100 h-100 top-0 start-0 opacity-10" style={{ background: 'radial-gradient(circle at 10% 50%, #ef4444 0%, transparent 80%)' }} />
                      </div>
                      <Card.Body className="p-4">
                        <ul className="list-unstyled mb-0 d-flex flex-column gap-4">
                          {result.defense_arguments.map((arg, i) => (
                            <li key={i} className="d-flex gap-3 small align-items-start">
                              <span className="fw-bold rounded-lg d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  fontSize: '11px',
                                  background: 'var(--pill-bg)',
                                  color: '#ef4444',
                                  border: '1px solid var(--border-color)'
                                }}>
                                0{i + 1}
                              </span>
                              <span className="fw-medium mt-1 l-height-relaxed" style={{ lineHeight: '1.6', color: 'var(--text-main)' }}>{arg}</span>
                            </li>
                          ))}
                        </ul>
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>

                <Card className="glass rounded-2xl overflow-hidden shadow-3xl" style={{ borderColor: 'var(--border-color)' }}>
                  <Card.Body className="p-4 p-md-5">
                    <div className="d-flex align-items-start gap-4 mb-4">
                      <div className="bg-success bg-opacity-10 p-3 rounded-2xl border border-success border-opacity-20 d-flex align-items-center justify-content-center shadow-sm" style={{ width: '64px', height: '64px' }}>
                        <Trophy size={32} className="text-success" strokeWidth={2} />
                      </div>
                      <div className="pt-1">
                        <h5 className="fw-bold mb-1 tracking-tight" style={{ color: 'var(--text-contrast)', fontSize: '1.4rem' }}>Dominant Legal Assessment</h5>
                        <p className="small mb-0 fw-medium opacity-70" style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Neural prediction of the strongest judicial path</p>
                      </div>
                    </div>

                    <p className="mb-5 lh-lg font-inter" style={{ fontSize: '1.1rem', fontWeight: 500, color: 'var(--text-main)' }}>
                      {result.winning_argument.reasoning}
                    </p>

                    <div className="d-flex align-items-center gap-5 pt-4 border-top" style={{ borderColor: 'var(--border-color)' }}>
                      <div className="flex-grow-1" style={{ maxWidth: '400px' }}>
                        <div className="d-flex justify-content-between mb-2">
                          <span className="small fw-bold text-uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Confidence Index</span>
                          <span className="small fw-bold text-success">{result.winning_argument.confidence}%</span>
                        </div>
                        <ProgressBar
                          now={result.winning_argument.confidence}
                          variant="success"
                          className="rounded-pill bg-opacity-20"
                          style={{ background: 'var(--bg-soft)', height: '8px' }}
                        />
                      </div>
                      <div className="d-none d-md-block text-end">
                        <span className="small fw-bold text-uppercase tracking-widest d-block mb-2" style={{ color: 'var(--text-secondary)', fontSize: '10px' }}>Strategy Status</span>
                        <Badge className="text-success border border-success border-opacity-30 px-3 py-2 rounded-pill font-inter fw-bold shadow-sm" style={{ background: 'var(--pill-bg)' }}>
                          OPTIMIZED FOR COURT
                        </Badge>
                      </div>
                    </div>
                  </Card.Body>
                </Card>

                <div className="d-flex justify-content-between align-items-center p-4 glass rounded-2xl shadow-lg group" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="d-flex align-items-center gap-3">
                    <div className="p-2.5 rounded-xl transition-all" style={{ background: 'var(--bg-soft)', color: 'var(--text-secondary)' }}>
                      <ExternalLink size={22} strokeWidth={2} />
                    </div>
                    <div>
                      <p className="small fw-bold mb-0 text-uppercase tracking-widest" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Source Intelligence</p>
                      <p className="small mb-0 fw-semibold" style={{ color: 'var(--text-contrast)' }}>{mode === 'case' ? `Extracted from Case ID: ${input}` : 'Generated from Fact Scenario Analysis'}</p>
                    </div>
                  </div>
                  <Button
                    variant="outline-primary"
                    className="rounded-xl px-4 py-2.5 d-flex align-items-center gap-2 fw-bold transition-all"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-main)' }}
                    onClick={handleAction}
                  >
                    {result.doc_url ? <ExternalLink size={18} strokeWidth={2} /> : <Copy size={18} strokeWidth={2} />}
                    {result.doc_url ? 'View Case Records' : 'Copy Strategic Analysis'}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Col>
      </Row>
    </Container>
  );
};

export default ArgumentMiner;
