import simpleGit from 'simple-git';
import type { SimpleGit } from 'simple-git';
import { graphql } from '@octokit/graphql';
import path from 'path';
import fs from 'fs';

export interface RepoInfo {
  name: string;
  url: string;
  description?: string;
}

/**
 * Obtain a SimpleGit instance for a given repository path.
 * Defaults to the current working directory.
 */
export function getGit(repoPath: string = process.cwd()): SimpleGit {
  return simpleGit(repoPath);
}

/**
 * Scan a parent directory for immediate sub‑folders that contain a `.git` folder.
 * Returns the absolute paths of detected repositories.
 */
export async function listLocalRepos(parentDir: string = process.cwd()): Promise<string[]> {
  const entries = await fs.promises.readdir(parentDir, { withFileTypes: true });
  const repos: string[] = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const gitPath = path.join(parentDir, entry.name, '.git');
      if (fs.existsSync(gitPath)) {
        repos.push(path.resolve(parentDir, entry.name));
      }
    }
  }
  return repos;
}

/**
 * Return a pretty‑printed status object for the repository.
 */
export async function getStatus(repoPath: string): Promise<string> {
  const git = getGit(repoPath);
  const status = await git.status();
  return JSON.stringify(status, null, 2);
}

/**
 * Stage all changes, commit with the supplied message, and push to the default remote.
 */
export async function commitAndPush(repoPath: string, message: string): Promise<void> {
  const git = getGit(repoPath);
  await git.add('.');
  await git.commit(message);
  await git.push();
}

/**
 * List remote GitHub repositories for a user or organization via GraphQL.
 * The caller must supply a personal access token (stored via the auth module).
 * `login` can be a user name or org name.
 */
export async function listRemoteRepos(token: string, login: string): Promise<RepoInfo[]> {
  const query = `
    query($login: String!) {
      user(login: $login) {
        repositories(first: 100, orderBy: {field: NAME, direction: ASC}) {
          nodes {
            name
            url
            description
          }
        }
      }
    }
  `;
  const result: any = await graphql(query, {
    login,
    headers: {
      authorization: `token ${token}`,
    },
  });
  return result.user.repositories.nodes as RepoInfo[];
}
