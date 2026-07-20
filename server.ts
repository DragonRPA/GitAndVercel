import express from 'express';
import cors from 'cors';
import { getStatus, commitAndPush, listLocalRepos } from './src/git/gitService.js'; // relative to root when run via node

const app = express();
app.use(cors());
app.use(express.json());

// API to run git status
app.post('/api/git/status', async (req, res) => {
  const { path } = req.body;
  try {
    const status = await getStatus(path);
    res.json({ success: true, status });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || String(error) });
  }
});

// API to run git commit & push
app.post('/api/git/commit-push', async (req, res) => {
  const { path, message } = req.body;
  try {
    await commitAndPush(path, message);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || String(error) });
  }
});

// API to run git pull
app.post('/api/git/pull', async (req, res) => {
  const { path } = req.body;
  try {
    const { getGit } = await import('./src/git/gitService.js');
    const git = getGit(path);
    await git.pull();
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || String(error) });
  }
});

// API to run git clone
app.post('/api/git/clone', async (req, res) => {
  const { parentDir, url } = req.body;
  try {
    const { getGit } = await import('./src/git/gitService.js');
    const git = getGit(parentDir);
    await git.clone(url);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || String(error) });
  }
});

const PORT = 5174;
app.listen(PORT, () => {
  console.log(`Backend Git proxy server running on http://localhost:${PORT}`);
});
