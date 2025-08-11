import React from 'react';
import DemoDataGenerator from '../components/DemoDataGenerator';

const HomePage: React.FC = () => {
  return (
    <div className="home-page">
      <header className="app-header">
        <h1>🐺 Byte Bark</h1>
        <p>AI-Powered Demo Data Generation</p>
      </header>
      
      <main>
        <DemoDataGenerator />
      </main>
      
      <footer className="app-footer">
        <p>Built with Azure OpenAI • Local Development Mode</p>
      </footer>
    </div>
  );
};

export default HomePage;