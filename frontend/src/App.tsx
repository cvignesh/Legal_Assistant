import { useState } from 'react';
import IngestionPage from './components/IngestionPage';
import ChatBot from './components/ChatBot';
import ViabilityPredictor from './components/ViabilityPredictor';
import ArgumentMiner from "./components/ArgumentMiner";
import ChatAssistantPage from './components/ChatAssistantPage';
import PetitionDrafter from './components/PetitionDrafter';
import Sidebar from './components/Sidebar';
import { Container } from 'react-bootstrap';
import { ThemeProvider } from './context/ThemeContext';
import { User } from 'lucide-react';

function AppLayout() {
    const [activeTab, setActiveTab] = useState(1); // Default to Chat Assistant
    const [isCollapsed, setIsCollapsed] = useState(false);

    const renderContent = () => {
        switch (activeTab) {
            case 0: return <IngestionPage />;
            case 1: return <ChatAssistantPage />;
            case 2: return <ViabilityPredictor />;
            case 3: return <ArgumentMiner />;
            case 4: return <PetitionDrafter />;
            default: return <ChatAssistantPage />;
        }
    };

    return (
        <div className="d-flex w-100">
            <Sidebar
                activeTab={activeTab}
                onTabChange={setActiveTab}
                isCollapsed={isCollapsed}
                setIsCollapsed={setIsCollapsed}
            />

            <main className="flex-grow-1 overflow-hidden d-flex flex-column vh-100 position-relative" style={{ background: 'var(--bg-dark)' }}>
                {/* Global Static Header Profile */}
                <div className="position-fixed top-0 end-0 p-4" style={{ zIndex: 1100 }}>
                    <div className="position-relative">
                        <div className="rounded-circle d-flex align-items-center justify-content-center shadow-xl" style={{
                            width: '48px',
                            height: '48px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border-color)',
                            backdropFilter: 'blur(10px)',
                            transition: 'none'
                        }}>
                            <User size={22} className="text-primary" strokeWidth={2} />
                        </div>
                        <div className="position-absolute" style={{ bottom: '-2px', right: '-2px', fontSize: '20px', pointerEvents: 'none' }}>
                            🇮🇳
                        </div>
                    </div>
                </div>

                <Container fluid className="p-0 flex-grow-1 overflow-auto">
                    {renderContent()}
                </Container>

                {/* Global Judicial Footer */}
                <footer className="py-3 px-4 border-top" style={{ background: 'var(--bg-dark-90)', borderColor: 'var(--border-color)', backdropFilter: 'blur(10px)' }}>
                    <div className="d-flex flex-column align-items-center">
                        <p className="small mb-1 fw-bold tracking-tight text-center" style={{ color: 'var(--text-main)', fontSize: '11px', letterSpacing: '0.05em' }}>
                            Academic AI Legal Research Assistant • Sourced from Official Judicial Databases • AI Capstone Research Project • Not a Substitute for Professional Legal Counsel
                        </p>
                        <p className="small mb-0 opacity-40 text-center fw-medium" style={{ color: 'var(--text-secondary)', fontSize: '9px', letterSpacing: '0.1em' }}>
                            MODULAR NEURAL ENGINE • POWERED BY LLAMA 3.3 • END-TO-END ENCRYPTED WORKSPACE
                        </p>
                    </div>
                </footer>
            </main>

            {/* Global Floating ChatBot - Hidden on dedicated Chat Assistant page to avoid overlapping */}
            {activeTab !== 1 && <ChatBot />}
        </div>
    );
}

function App() {
    return (
        <ThemeProvider>
            <AppLayout />
        </ThemeProvider>
    );
}

export default App;
