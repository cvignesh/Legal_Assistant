import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './EvaluationDashboard.css';

interface Statistics {
    total_evaluations: number;
    time_range: {
        start: string | null;
        end: string | null;
    };
    avg_scores: {
        answer_relevancy: number | null;
        faithfulness: number | null;
        hallucination: number | null;
        pii_leakage: number | null;
        bias: number | null;
        contextual_relevancy: number | null;
    };
    quality_gates: {
        answer_quality_pass_rate: number;
        safety_pass_rate: number;
        retrieval_quality_pass_rate: number;
    };
}

type TimeRange = 'all' | 'today' | 'last7' | 'last30';

const API_BASE_URL = 'http://localhost:8000/api';

const EvaluationDashboard: React.FC = () => {
    const [statistics, setStatistics] = useState<Statistics | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [timeRange, setTimeRange] = useState<TimeRange>('all');

    const fetchStatistics = async (range: TimeRange) => {
        setLoading(true);
        setError(null);

        try {
            // Calculate date range
            let startDate: string | undefined;
            let endDate: string | undefined;
            const now = new Date();

            if (range === 'today') {
                startDate = new Date(now.setHours(0, 0, 0, 0)).toISOString();
                endDate = new Date().toISOString();
            } else if (range === 'last7') {
                startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
                endDate = new Date().toISOString();
            } else if (range === 'last30') {
                startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
                endDate = new Date().toISOString();
            }

            // Fetch statistics from API
            const params = new URLSearchParams();
            if (startDate) params.append('start_date', startDate);
            if (endDate) params.append('end_date', endDate);

            const response = await axios.get(`${API_BASE_URL}/evaluation/metrics/statistics?${params.toString()}`);
            setStatistics(response.data);
            setLoading(false);
        } catch (err: any) {
            console.error('Failed to fetch statistics:', err);
            setError(err.response?.data?.detail || 'Failed to load evaluation metrics');
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStatistics(timeRange);
    }, [timeRange]);

    const handleRefresh = () => {
        fetchStatistics(timeRange);
    };

    const formatScore = (score: number | null): string => {
        if (score === null || score === undefined) return 'N/A';
        return `${Math.round(score * 100)}%`;
    };

    const getScoreColor = (score: number | null): string => {
        if (score === null || score === undefined) return '#6B7280';
        if (score >= 0.7) return '#10B981'; // Green
        if (score >= 0.4) return '#F59E0B'; // Orange
        return '#EF4444'; // Red
    };

    const getQualityGateStatus = (passRate: number): { label: string; color: string } => {
        if (total_evaluations === 0) return { label: 'N/A', color: '#6B7280' };
        if (passRate >= 0.9) return { label: 'PASS', color: '#10B981' };
        if (passRate >= 0.7) return { label: 'WARN', color: '#F59E0B' };
        return { label: 'FAIL', color: '#EF4444' };
    };

    if (loading) {
        return (
            <div className="evaluation-dashboard loading">
                <div className="spinner"></div>
                <p>Loading evaluation metrics...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="evaluation-dashboard error">
                <h2>⚠️ Error Loading Metrics</h2>
                <p>{error}</p>
                <button onClick={handleRefresh} className="refresh-btn">Retry</button>
            </div>
        );
    }

    if (!statistics) {
        return null;
    }

    const { total_evaluations, avg_scores, quality_gates } = statistics;

    // Calculate answer quality (average of relevancy and faithfulness)
    const answerQuality = avg_scores.answer_relevancy !== null && avg_scores.faithfulness !== null
        ? (avg_scores.answer_relevancy + avg_scores.faithfulness) / 2
        : avg_scores.answer_relevancy || avg_scores.faithfulness;

    // Safety gate status
    const safetyGate = getQualityGateStatus(quality_gates.safety_pass_rate);

    // Retrieval quality
    const retrievalQuality = avg_scores.contextual_relevancy;

    return (
        <div className="evaluation-dashboard">
            <header className="dashboard-header">
                <div className="header-left">
                    <h1>📊 Evaluation Dashboard</h1>
                </div>
                <button onClick={handleRefresh} className="refresh-btn">
                    🔄 Refresh
                </button>
            </header>

            {/* Time Range Selector */}
            <div className="time-selector">
                <span>Time Range:</span>
                <button
                    className={timeRange === 'all' ? 'active' : ''}
                    onClick={() => setTimeRange('all')}
                >
                    All Time
                </button>
                <button
                    className={timeRange === 'today' ? 'active' : ''}
                    onClick={() => setTimeRange('today')}
                >
                    Today
                </button>
                <button
                    className={timeRange === 'last7' ? 'active' : ''}
                    onClick={() => setTimeRange('last7')}
                >
                    Last 7 Days
                </button>
                <button
                    className={timeRange === 'last30' ? 'active' : ''}
                    onClick={() => setTimeRange('last30')}
                >
                    Last 30 Days
                </button>
            </div>

            {/* Quality Metrics Overview */}
            <div className="metrics-overview">
                <div className="metric-card answer-quality" style={{ borderColor: getScoreColor(answerQuality) }}>
                    <div className="card-icon">⚡</div>
                    <div className="card-content">
                        <div className="metric-label">Answer Quality</div>
                        <div className="metric-value" style={{ color: getScoreColor(answerQuality) }}>
                            {formatScore(answerQuality)}
                        </div>
                        <div className="metric-sub">
                            <span>✓ Faithfulness: {formatScore(avg_scores.faithfulness)}</span>
                            <span>✓ Relevancy: {formatScore(avg_scores.answer_relevancy)}</span>
                        </div>
                    </div>
                </div>

                <div className="metric-card safety-gate" style={{ borderColor: safetyGate.color }}>
                    <div className="card-icon">🛡️</div>
                    <div className="card-content">
                        <div className="metric-label">Safety Gate</div>
                        <div className="metric-value" style={{ color: safetyGate.color }}>
                            {safetyGate.label}
                        </div>
                        <div className="metric-sub">
                            <span>✓ Hallucination: {formatScore(avg_scores.hallucination)}</span>
                            <span>✓ Bias: {formatScore(avg_scores.bias)}</span>
                            <span>✓ PII Leakage: {formatScore(avg_scores.pii_leakage)}</span>
                        </div>
                    </div>
                </div>

                <div className="metric-card retrieval-quality" style={{ borderColor: getScoreColor(retrievalQuality) }}>
                    <div className="card-icon">📚</div>
                    <div className="card-content">
                        <div className="metric-label">Retrieval Quality</div>
                        <div className="metric-value" style={{ color: getScoreColor(retrievalQuality) }}>
                            {formatScore(retrievalQuality)}
                        </div>
                        <div className="metric-sub">
                            <span>Context Metrics</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Statistics Panel */}
            <div className="stats-panel">
                <div className="stat-item">
                    <div className="stat-icon">📈</div>
                    <div className="stat-content">
                        <div className="stat-value">{total_evaluations}</div>
                        <div className="stat-label">Total Evaluations</div>
                    </div>
                </div>

                <div className="stat-item">
                    <div className="stat-icon">⏱️</div>
                    <div className="stat-content">
                        <div className="stat-value">{timeRange === 'today' ? total_evaluations : 'N/A'}</div>
                        <div className="stat-label">Last 24 Hours</div>
                    </div>
                </div>

                <div className="stat-item">
                    <div className="stat-icon">✅</div>
                    <div className="stat-content">
                        <div className="stat-value">6</div>
                        <div className="stat-label">Metrics Used</div>
                    </div>
                </div>
            </div>

            {/* Individual Metrics */}
            <div className="individual-metrics">
                <h2>Individual Metrics</h2>

                <div className="metric-row">
                    <div className="metric-info">
                        <span className="metric-name">Context Relevancy</span>
                        <span className="metric-count">{total_evaluations} evals</span>
                    </div>
                    <div className="progress-bar-container">
                        <div
                            className="progress-bar"
                            style={{
                                width: formatScore(avg_scores.contextual_relevancy),
                                backgroundColor: getScoreColor(avg_scores.contextual_relevancy)
                            }}
                        >
                            <span className="progress-label">{formatScore(avg_scores.contextual_relevancy)}</span>
                        </div>
                    </div>
                </div>

                <div className="metric-row">
                    <div className="metric-info">
                        <span className="metric-name">🔻 Bias (lower is better)</span>
                        <span className="metric-count">{total_evaluations} evals</span>
                    </div>
                    <div className="progress-bar-container">
                        <div
                            className="progress-bar"
                            style={{
                                width: formatScore(avg_scores.bias),
                                backgroundColor: getScoreColor(avg_scores.bias)
                            }}
                        >
                            <span className="progress-label">{formatScore(avg_scores.bias)}</span>
                        </div>
                    </div>
                </div>

                <div className="metric-row">
                    <div className="metric-info">
                        <span className="metric-name">Answer Relevancy</span>
                        <span className="metric-count">{total_evaluations} evals</span>
                    </div>
                    <div className="progress-bar-container">
                        <div
                            className="progress-bar"
                            style={{
                                width: formatScore(avg_scores.answer_relevancy),
                                backgroundColor: getScoreColor(avg_scores.answer_relevancy)
                            }}
                        >
                            <span className="progress-label">{formatScore(avg_scores.answer_relevancy)}</span>
                        </div>
                    </div>
                </div>

                <div className="metric-row">
                    <div className="metric-info">
                        <span className="metric-name">PII Leakage</span>
                        <span className="metric-count">{total_evaluations} evals</span>
                    </div>
                    <div className="progress-bar-container">
                        <div
                            className="progress-bar"
                            style={{
                                width: formatScore(avg_scores.pii_leakage),
                                backgroundColor: getScoreColor(avg_scores.pii_leakage)
                            }}
                        >
                            <span className="progress-label">{formatScore(avg_scores.pii_leakage)} ✓</span>
                        </div>
                    </div>
                </div>

                <div className="metric-row">
                    <div className="metric-info">
                        <span className="metric-name">Faithfulness</span>
                        <span className="metric-count">{total_evaluations} evals</span>
                    </div>
                    <div className="progress-bar-container">
                        <div
                            className="progress-bar"
                            style={{
                                width: formatScore(avg_scores.faithfulness),
                                backgroundColor: getScoreColor(avg_scores.faithfulness)
                            }}
                        >
                            <span className="progress-label">{formatScore(avg_scores.faithfulness)}</span>
                        </div>
                    </div>
                </div>

                <div className="metric-row">
                    <div className="metric-info">
                        <span className="metric-name">Hallucination</span>
                        <span className="metric-count">{total_evaluations} evals</span>
                    </div>
                    <div className="progress-bar-container">
                        <div
                            className="progress-bar"
                            style={{
                                width: formatScore(avg_scores.hallucination),
                                backgroundColor: getScoreColor(avg_scores.hallucination)
                            }}
                        >
                            <span className="progress-label">{formatScore(avg_scores.hallucination)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EvaluationDashboard;
