import React from 'react';
import { Dashboard } from './components/Dashboard';

function App() {
  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo-area">
          <svg className="logo-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{width: 20, height: 20, color: '#63b3ed'}}>
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <div>
            <h1>통합 개발 대시보드</h1>
            <p className="subtitle">Git • Vercel • Supabase 원스톱 관리 시스템</p>
          </div>
        </div>
        <div style={{fontSize: '9pt', color: '#cbd5e1'}}>상태: 실시간 모니터링 중</div>
      </header>
      <Dashboard />
    </div>
  );
}

export default App;
