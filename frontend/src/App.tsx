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

function App() {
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
        <ThemeProvider>
            <div className="d-flex w-100">
                <Sidebar
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    isCollapsed={isCollapsed}
                    setIsCollapsed={setIsCollapsed}
                />

                <main className="flex-grow-1 overflow-hidden d-flex flex-column h-100vh" style={{ background: 'var(--bg-dark)' }}>
                    <Container fluid className="p-0 flex-grow-1">
                        {renderContent()}
                    </Container>
                </main>

                {/* Global Floating ChatBot - Keep it if needed, or integrate it into UI */}
                <ChatBot />
            </div>
        </ThemeProvider>
    );
}

export default App;
