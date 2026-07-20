import React, { useEffect, useState } from 'react';
import { listLocalRepos, getStatus, commitAndPush, listRemoteRepos } from '../git/gitService';
import { initSupabase } from '../supabase/client';
import { getSecret, saveSecret } from '../auth/secureStore';
import { listVercelProjects, listVercelDeployments, triggerVercelDeployment, VercelProject, VercelDeployment } from '../vercel/vercelService';

export const Dashboard = () => {
  // Credentials & Tokens
  const [gitToken, setGitToken] = useState(
    getSecret('gitToken') || 
    (window as any).GIT_TOKEN || 
    ''
  );
  const [vercelToken, setVercelToken] = useState(
    getSecret('vercelToken') || 
    (window as any).VERCEL_TOKEN || 
    ''
  );
  const [supabaseUrl, setSupabaseUrl] = useState(getSecret('supabaseUrl') || '');
  const [supabaseKey, setSupabaseKey] = useState(getSecret('supabaseKey') || '');

  // Git / Local Repos
  const [localRepos, setLocalRepos] = useState<string[]>([]);
  const [selectedLocalRepo, setSelectedLocalRepo] = useState<string>('');
  const [gitStatus, setGitStatus] = useState<string>('로컬 저장소를 선택하세요.');
  const [cloneUrl, setCloneUrl] = useState<string>('');
  const [commitMessage, setCommitMessage] = useState<string>('업데이트');

  // GitHub Remote Repos
  const [githubUser, setGithubUser] = useState<string>('DragonRPA');
  const [githubRepos, setGithubRepos] = useState<Array<{ name: string; url: string }>>([]);

  // Vercel Projects & Deployments
  const [vercelProjects, setVercelProjects] = useState<VercelProject[]>([]);
  const [vercelDeployments, setVercelDeployments] = useState<VercelDeployment[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Supabase Status
  const [supabaseStatus, setSupabaseStatus] = useState<'DISCONNECTED' | 'CONNECTED' | 'ERROR'>('DISCONNECTED');
  const [supabaseMsg, setSupabaseMsg] = useState<string>('연결되지 않음');

  const [customPathInput, setCustomPathInput] = useState<string>('');

  // Load Initial Local Data
  useEffect(() => {
    const savedPaths = localStorage.getItem('local_git_paths');
    if (savedPaths) {
      const parsed = (JSON.parse(savedPaths) as string[]).sort((a, b) => a.localeCompare(b));
      setLocalRepos(parsed);
      if (parsed.length > 0) {
        setSelectedLocalRepo(parsed[0]);
      }
    } else {
      (async () => {
        try {
          const repos = await listLocalRepos();
          if (repos && repos.length > 0) {
            const sorted = repos.sort((a, b) => a.localeCompare(b));
            setLocalRepos(sorted);
            setSelectedLocalRepo(sorted[0]);
            localStorage.setItem('local_git_paths', JSON.stringify(sorted));
          }
        } catch (e) {
          console.warn('Auto scan failed, waiting for user input', e);
        }
      })();
    }
  }, []);

  const handleAddLocalPath = () => {
    if (!customPathInput.trim()) return alert('추가할 폴더 경로를 입력해 주세요.');
    const normalized = customPathInput.trim();
    if (localRepos.includes(normalized)) return alert('이미 목록에 존재하는 경로입니다.');
    const updated = [...localRepos, normalized];
    setLocalRepos(updated);
    setSelectedLocalRepo(normalized);
    localStorage.setItem('local_git_paths', JSON.stringify(updated));
    setCustomPathInput('');
    alert('✅ 로컬 경로가 추가되었습니다.');
  };

  const handleRemoveLocalPath = (pathToRemove: string) => {
    const updated = localRepos.filter(p => p !== pathToRemove);
    setLocalRepos(updated);
    localStorage.setItem('local_git_paths', JSON.stringify(updated));
    if (selectedLocalRepo === pathToRemove) {
      setSelectedLocalRepo(updated[0] || '');
    }
    alert('❌ 선택한 경로가 해제되었습니다.');
  };

  // Update Status when local repo changes
  useEffect(() => {
    if (selectedLocalRepo) {
      (async () => {
        try {
          const res = await fetch('http://localhost:5174/api/git/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: selectedLocalRepo })
          });
          const data = await res.json();
          if (data.success) {
            setGitStatus(data.status);
          } else {
            setGitStatus('상태 로드 실패: ' + data.error);
          }
        } catch (e) {
          setGitStatus('백엔드 프록시 서버가 실행 중인지 확인하세요: ' + String(e));
        }
      })();
    }
  }, [selectedLocalRepo]);

  // Load Vercel & GitHub lists if tokens exist
  useEffect(() => {
    if (gitToken && githubUser) {
      handleListGitHub();
    }
  }, [gitToken]);

  useEffect(() => {
    if (vercelToken) {
      handleLoadVercel();
    }
  }, [vercelToken]);

  // Token Save Helper
  const handleSaveToken = (key: 'gitToken' | 'vercelToken' | 'supabaseUrl' | 'supabaseKey', val: string) => {
    saveSecret(key, val);
    if (key === 'gitToken') setGitToken(val);
    if (key === 'vercelToken') setVercelToken(val);
    if (key === 'supabaseUrl') setSupabaseUrl(val);
    if (key === 'supabaseKey') setSupabaseKey(val);
  };

  // Git Actions
  const handlePull = async () => {
    if (!selectedLocalRepo) return alert('로컬 리포를 선택해 주세요.');
    try {
      const res = await fetch('http://localhost:5174/api/git/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedLocalRepo })
      });
      const data = await res.json();
      if (data.success) {
        alert('📥 Pull 완료!');
        // Refresh status
        setSelectedLocalRepo(prev => prev);
      } else {
        alert('Pull 실패: ' + data.error);
      }
    } catch (e) {
      alert('오류: ' + String(e));
    }
  };

  const handleCommitPush = async () => {
    if (!selectedLocalRepo) return alert('로컬 리포를 선택해 주세요.');
    const check = window.confirm(`[${commitMessage}] 메시지로 커밋 및 푸시를 실행하시겠습니까?`);
    if (!check) return;
    try {
      const res = await fetch('http://localhost:5174/api/git/commit-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedLocalRepo, message: commitMessage })
      });
      const data = await res.json();
      if (data.success) {
        alert('✅ 커밋 및 푸시 완료!');
        // Refresh status
        setSelectedLocalRepo(prev => prev);
      } else {
        alert('커밋&푸시 실패: ' + data.error);
      }
    } catch (e) {
      alert('오류 발생: ' + String(e));
    }
  };

  const handleClone = async () => {
    if (!cloneUrl) return alert('클론할 Git URL을 입력해 주세요.');
    const parentDir = window.prompt('클론을 수행할 부모 폴더 경로를 입력하세요:', 'D:\\GoogleDrive\\RPA 개발\\01.AntiGravity');
    if (!parentDir) return;
    try {
      const res = await fetch('http://localhost:5174/api/git/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentDir, url: cloneUrl })
      });
      const data = await res.json();
      if (data.success) {
        alert('📦 클론 성공!');
        // Add cloned path to local storage
        const folderName = cloneUrl.split('/').pop()?.replace('.git', '') || '';
        const fullPath = `${parentDir}\\${folderName}`;
        const updated = [...localRepos, fullPath].sort((a, b) => a.localeCompare(b));
        setLocalRepos(updated);
        setSelectedLocalRepo(fullPath);
        localStorage.setItem('local_git_paths', JSON.stringify(updated));
      } else {
        alert('클론 실패: ' + data.error);
      }
    } catch (e) {
      alert('오류: ' + String(e));
    }
  };

  // GitHub Actions
  const handleListGitHub = async () => {
    if (!gitToken) return alert('GitHub 토큰을 입력하고 저장해 주세요.');
    const user = githubUser;
    if (!user) return;
    try {
      const repos = await listRemoteRepos(gitToken, user);
      setGithubRepos(repos);
    } catch (e) {
      alert('GitHub 리포지터리 로드 실패');
    }
  };

  // Vercel Actions
  const handleLoadVercel = async () => {
    if (!vercelToken) return;
    const projects = await listVercelProjects(vercelToken);
    setVercelProjects(projects);
    const deployments = await listVercelDeployments(vercelToken);
    setVercelDeployments(deployments);
  };

  const handleDeployTrigger = async () => {
    if (!vercelToken || !selectedProjectId) return alert('Vercel 토큰과 프로젝트를 확인해 주세요.');
    const ok = await triggerVercelDeployment(vercelToken, selectedProjectId);
    if (ok) {
      alert('🚀 Vercel 배포 트리거 성공!');
      handleLoadVercel();
    } else {
      alert('배포 트리거 실패');
    }
  };

  // Supabase Actions
  const handleSupabasePing = async () => {
    if (!supabaseUrl || !supabaseKey) return alert('Supabase URL과 Key를 설정해 주세요.');
    setSupabaseStatus('DISCONNECTED');
    setSupabaseMsg('연결 중...');
    try {
      const config = { storage: 'keytar' } as any;
      const supabase = await initSupabase(config);
      const { data, error } = await supabase.from('test').select('*').limit(1);
      if (error) throw error;
      setSupabaseStatus('CONNECTED');
      setSupabaseMsg('연결 완료 (Ping 성공)');
    } catch (e: any) {
      setSupabaseStatus('ERROR');
      setSupabaseMsg(`실패: ${e.message || String(e)}`);
    }
  };

  return (
    <main className="app-content">
      {/* 1. 좌측 칼럼: 로컬 프로젝트 및 Git 관리 */}
      <section className="dashboard-card accent-git">
        <h2 className="card-title">📁 로컬 Git 워크스페이스</h2>
        
        <div style={{display: 'flex', flexDirection: 'column', gap: '0.4rem'}}>
          <label style={{fontWeight: 'bold', fontSize: '9pt'}}>현재 작업 저장소 선택</label>
          <div style={{display: 'flex', gap: '0.25rem'}}>
            <select style={{flex: 1}} value={selectedLocalRepo} onChange={(e) => setSelectedLocalRepo(e.target.value)}>
              {localRepos.length === 0 ? (
                <option value="">-- 등록된 저장소 없음 --</option>
              ) : (
                localRepos.map(p => (
                  <option key={p} value={p}>{p.split('\\').pop() || p}</option>
                ))
              )}
            </select>
            {selectedLocalRepo && (
              <button 
                className="btn btn-outline" 
                style={{padding: '0.2rem 0.4rem', fontSize: '8pt', color: 'var(--danger-color)'}} 
                onClick={() => handleRemoveLocalPath(selectedLocalRepo)}
                title="목록에서 삭제"
              >
                삭제
              </button>
            )}
          </div>
          <div style={{fontSize: '8.5pt', color: '#64748b', wordBreak: 'break-all'}}>경로: {selectedLocalRepo || '없음'}</div>
        </div>

        <div style={{display: 'flex', flexDirection: 'column', gap: '0.3rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.4rem', marginTop: '0.2rem'}}>
          <label style={{fontWeight: 'bold', fontSize: '9pt'}}>로컬 저장소 폴더 선택</label>
          <div style={{display: 'flex', gap: '0.25rem'}}>
            <input 
              type="file" 
              // @ts-ignore
              webkitdirectory="" 
              directory="" 
              style={{display: 'none'}}
              id="folder-selector"
              onChange={(e) => {
                const files = e.target.files;
                if (files && files.length > 0) {
                  // In browser environments, we extract the root folder name or relative path
                  // and construct the local path mapping context.
                  const file = files[0];
                  // Since webkitRelativePath contains "FolderName/filename", we extract "FolderName"
                  const relativePath = file.webkitRelativePath || '';
                  const folderName = relativePath.split('/')[0] || file.name;
                  
                  // Ask user to confirm or prepend the base D:\GoogleDrive path for convenience
                  const defaultPrefix = "D:\\GoogleDrive\\RPA 개발\\01.AntiGravity\\";
                  const fullPath = window.prompt(
                    `탐색기에서 [ ${folderName} ] 폴더를 선택했습니다.\n최종 로컬 절대 경로를 확인해 주세요:`, 
                    defaultPrefix + folderName
                  );
                  if (fullPath) {
                    const normalized = fullPath.trim();
                    if (localRepos.includes(normalized)) {
                      alert('이미 목록에 존재하는 경로입니다.');
                      return;
                    }
                    const updated = [...localRepos, normalized].sort((a, b) => a.localeCompare(b));
                    setLocalRepos(updated);
                    setSelectedLocalRepo(normalized);
                    localStorage.setItem('local_git_paths', JSON.stringify(updated));
                    alert('✅ 로컬 경로가 추가되었습니다.');
                  }
                }
              }}
            />
            <button 
              className="btn btn-primary" 
              style={{width: '100%', padding: '0.35rem'}} 
              onClick={() => document.getElementById('folder-selector')?.click()}
            >
              📂 폴더 찾기 (탐색기 열기)
            </button>
          </div>
        </div>

        <div style={{display: 'flex', gap: '0.25rem', marginTop: '0.2rem'}}>
          <button className="btn btn-outline" style={{flex: 1}} onClick={handlePull}>📥 Pull</button>
          <button className="btn btn-git" style={{flex: 2}} onClick={handleCommitPush}>📤 Commit & Push</button>
        </div>

        <div style={{display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.3rem'}}>
          <input 
            type="text" 
            placeholder="커밋 메시지 입력..." 
            value={commitMessage} 
            onChange={(e) => setCommitMessage(e.target.value)} 
          />
        </div>

        <div style={{display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.5rem'}}>
          <label style={{fontWeight: 'bold', fontSize: '9pt'}}>원격 저장소 클론 (Clone)</label>
          <div style={{display: 'flex', gap: '0.25rem'}}>
            <input 
              type="text" 
              placeholder="Git Clone URL..." 
              value={cloneUrl} 
              onChange={(e) => setCloneUrl(e.target.value)} 
            />
            <button className="btn btn-outline" onClick={handleClone}>클론</button>
          </div>
        </div>

        <div style={{flex: 1, display: 'flex', flexDirection: 'column', minHeight: '120px', marginTop: '0.5rem'}}>
          <label style={{fontWeight: 'bold', fontSize: '9pt', marginBottom: '0.2rem'}}>Git 상태 콘솔</label>
          <pre style={{
            flex: 1, 
            background: '#1e293b', 
            color: '#38bdf8', 
            padding: '0.5rem', 
            borderRadius: '4px', 
            fontSize: '8.5pt', 
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            fontFamily: 'monospace'
          }}>
            {gitStatus}
          </pre>
        </div>
      </section>

      {/* 2. 중앙 칼럼: GitHub & Vercel 배포 */}
      <section className="dashboard-card accent-vercel">
        <h2 className="card-title">🚀 Vercel & GitHub 동기화</h2>

        {/* GitHub repos list */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1, maxHeight: '200px'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <label style={{fontWeight: 'bold', fontSize: '9pt'}}>GitHub 원격 리포지터리 목록</label>
            <button className="btn btn-outline" style={{padding: '0.15rem 0.4rem', fontSize: '8.5pt'}} onClick={handleListGitHub}>새로고침</button>
          </div>
          <input 
            type="text" 
            placeholder="GitHub 조직명" 
            value={githubUser} 
            readOnly
            style={{fontSize: '9pt', backgroundColor: '#e2e8f0', color: '#64748b', cursor: 'not-allowed'}}
          />
          <ul className="compact-list">
            {githubRepos.length === 0 ? (
              <li className="compact-list-item" style={{color: '#94a3b8'}}>리포지터리가 없습니다.</li>
            ) : (
              githubRepos.map(repo => (
                <li key={repo.url} className="compact-list-item" onClick={() => setCloneUrl(repo.url)}>
                  <span>{repo.name}</span>
                  <a href={repo.url} target="_blank" rel="noreferrer" style={{fontSize: '8pt', textDecoration: 'none', color: '#2c5e93'}}>🔗 이동</a>
                </li>
              ))
            )}
          </ul>
        </div>

        {/* Vercel project deployment status */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1, borderTop: '1px solid #e2e8f0', paddingTop: '0.5rem'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <label style={{fontWeight: 'bold', fontSize: '9pt'}}>Vercel 배포 프로젝트</label>
            <button className="btn btn-vercel" style={{padding: '0.2rem 0.5rem', fontSize: '8.5pt'}} onClick={handleDeployTrigger}>배포 트리거</button>
          </div>
          <select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)}>
            <option value="">-- 프로젝트 선택 --</option>
            {vercelProjects.map(p => (
              <option key={p.id} value={p.name}>{p.name}</option>
            ))}
          </select>

          <label style={{fontWeight: 'bold', fontSize: '8.5pt', marginTop: '0.2rem'}}>최근 배포 이력 (Deployments)</label>
          <ul className="compact-list">
            {vercelDeployments.length === 0 ? (
              <li className="compact-list-item" style={{color: '#94a3b8'}}>이력이 없습니다.</li>
            ) : (
              vercelDeployments.map(d => (
                <li key={d.uid} className="compact-list-item">
                  <div>
                    <div style={{fontWeight: 'bold'}}>{d.name}</div>
                    <a href={`https://${d.url}`} target="_blank" rel="noreferrer" style={{color: '#64748b', textDecoration: 'none'}}>{d.url}</a>
                  </div>
                  <span className={`status-badge ${d.state === 'READY' ? 'status-success' : d.state === 'BUILDING' ? 'status-warning' : 'status-danger'}`}>
                    {d.state}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </section>

      {/* 3. 우측 칼럼: Supabase 데이터베이스 및 통합 연결 맵 */}
      <section className="dashboard-card accent-supabase">
        <h2 className="card-title">🟢 Supabase DB & 서비스 연결 지도</h2>

        {/* Supabase status block */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '0.4rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.6rem'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <label style={{fontWeight: 'bold', fontSize: '9pt'}}>Supabase 데이터베이스</label>
            <button className="btn btn-supabase" style={{padding: '0.2rem 0.5rem', fontSize: '8.5pt'}} onClick={handleSupabasePing}>Ping 테스트</button>
          </div>
          <div style={{
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between', 
            background: '#f8fafc', 
            padding: '0.4rem 0.6rem', 
            borderRadius: '4px',
            border: '1px solid #e2e8f0'
          }}>
            <span style={{fontSize: '9.5pt', color: '#475569'}}>{supabaseMsg}</span>
            <span className={`status-badge ${supabaseStatus === 'CONNECTED' ? 'status-success' : supabaseStatus === 'ERROR' ? 'status-danger' : 'status-info'}`}>
              {supabaseStatus}
            </span>
          </div>
        </div>

        {/* Credentials Wizard (Compact) */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '0.35rem', margin: '0.2rem 0'}}>
          <label style={{fontWeight: 'bold', fontSize: '9pt', color: 'var(--primary-color)'}}>🔑 API 자격 증명 (비공개 토큰 설정)</label>
          
          <div>
            <span style={{fontSize: '8pt', color: '#64748b'}}>GitHub Token</span>
            <input 
              type="password" 
              placeholder="ghp_..." 
              value={gitToken} 
              onChange={(e) => handleSaveToken('gitToken', e.target.value)} 
            />
          </div>

          <div>
            <span style={{fontSize: '8pt', color: '#64748b'}}>Vercel Token</span>
            <input 
              type="password" 
              placeholder="vercel_..." 
              value={vercelToken} 
              onChange={(e) => handleSaveToken('vercelToken', e.target.value)} 
            />
          </div>

          <div>
            <span style={{fontSize: '8pt', color: '#64748b'}}>Supabase URL</span>
            <input 
              type="text" 
              placeholder="https://xxx.supabase.co" 
              value={supabaseUrl} 
              onChange={(e) => handleSaveToken('supabaseUrl', e.target.value)} 
            />
          </div>

          <div>
            <span style={{fontSize: '8pt', color: '#64748b'}}>Supabase Key</span>
            <input 
              type="password" 
              placeholder="eyJhbG..." 
              value={supabaseKey} 
              onChange={(e) => handleSaveToken('supabaseKey', e.target.value)} 
            />
          </div>
        </div>

        {/* Visual Map Diagram */}
        <div style={{flex: 1, background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '6px', padding: '0.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '140px'}}>
          <div style={{textAlign: 'center', fontWeight: 'bold', fontSize: '8.5pt', color: '#64748b', marginBottom: '0.4rem'}}>🔗 프로젝트 유기적 연결 맵</div>
          <div style={{display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '8.5pt'}}>
            
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', padding: '0.3rem', borderRadius: '4px', border: '1px solid #e2e8f0'}}>
              <span style={{color: '#f05032', fontWeight: 'bold'}}>LOCAL Git</span>
              <span style={{color: '#94a3b8'}}>──────▶</span>
              <span style={{color: '#2c5e93', fontWeight: 'bold'}}>GitHub Remote</span>
            </div>

            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', padding: '0.3rem', borderRadius: '4px', border: '1px solid #e2e8f0'}}>
              <span style={{color: '#2c5e93', fontWeight: 'bold'}}>GitHub</span>
              <span style={{color: '#94a3b8'}}>──────▶</span>
              <span style={{color: '#000000', fontWeight: 'bold'}}>Vercel 배포</span>
            </div>

            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', padding: '0.3rem', borderRadius: '4px', border: '1px solid #e2e8f0'}}>
              <span style={{color: '#f05032', fontWeight: 'bold'}}>LOCAL App</span>
              <span style={{color: '#94a3b8'}}>◀─────▶</span>
              <span style={{color: '#3ecf8e', fontWeight: 'bold'}}>Supabase DB</span>
            </div>

          </div>
        </div>
      </section>
    </main>
  );
};
