import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import WelcomeScreen from '../components/WelcomeScreen';

export default function MainPage() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:'#0f0f14' }}>
      <Sidebar isMobile={isMobile} onChatOpen={()=>isMobile&&setSidebarOpen(false)} />
      <Routes>
        <Route path="/" element={<WelcomeScreen />} />
        <Route path="/chat/:chatId" element={<ChatWindow isMobile={isMobile} onBack={()=>setSidebarOpen(true)} />} />
      </Routes>
    </div>
  );
}
