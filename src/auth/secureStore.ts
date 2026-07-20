interface Credentials {
  gitToken: string;
  supabaseUrl: string;
  supabaseKey: string;
  vercelToken: string;
}

const STORAGE_KEY = 'git_supabase_vercel_secrets';

/** Save credentials to browser storage (plain JSON for simplicity). */
export function saveSecrets(creds: Credentials): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
}

/** Load credentials from browser storage. */
export function loadSecrets(): Credentials | null {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? (JSON.parse(data) as Credentials) : null;
}

/** Retrieve a single secret by key. */
export function getSecret(key: keyof Credentials, config?: any): string | undefined {
  const creds = loadSecrets();
  return creds ? creds[key] : undefined;
}

/** Save single secret by key. */
export function saveSecret(key: keyof Credentials, value: string): void {
  const creds = loadSecrets() || { gitToken: '', supabaseUrl: '', supabaseKey: '', vercelToken: '' };
  creds[key] = value;
  saveSecrets(creds);
}

/** Check whether any secrets have been stored. */
export function secretsFileExists(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== null;
}

