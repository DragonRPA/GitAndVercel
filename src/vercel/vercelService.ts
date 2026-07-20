export interface VercelDeployment {
  uid: string;
  name: string;
  url: string;
  state: 'BUILDING' | 'READY' | 'ERROR' | 'CANCELED';
  created: number;
}

export interface VercelProject {
  id: string;
  name: string;
  targets?: {
    production?: {
      id: string;
      url: string;
    }
  };
}

/**
 * Vercel REST API helper functions
 */

export async function listVercelProjects(token: string): Promise<VercelProject[]> {
  try {
    const res = await fetch('https://api.vercel.com/v9/projects', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    if (!res.ok) throw new Error('Vercel API error');
    const data = await res.json();
    return data.projects || [];
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function listVercelDeployments(token: string, projectId?: string): Promise<VercelDeployment[]> {
  try {
    const url = projectId 
      ? `https://api.vercel.com/v6/deployments?projectId=${projectId}&limit=10`
      : 'https://api.vercel.com/v6/deployments?limit=10';
      
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    if (!res.ok) throw new Error('Vercel API error');
    const data = await res.json();
    return (data.deployments || []).map((d: any) => ({
      uid: d.uid,
      name: d.name,
      url: d.url,
      state: d.state,
      created: d.created
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function triggerVercelDeployment(token: string, projectId: string): Promise<boolean> {
  try {
    const res = await fetch(`https://api.vercel.com/v13/deployments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: projectId, // Vercel uses project name or ID under some configurations
        gitSource: {
          type: 'github'
          // Optional parameters can be supplied if linked
        }
      })
    });
    return res.ok;
  } catch (e) {
    console.error(e);
    return false;
  }
}
