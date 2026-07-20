import { saveSecret } from './secureStore';

/**
 * Programmatic initialization helper for stored secrets.
 */
export async function runInitialize(answers: {
  gitToken: string;
  supabaseUrl: string;
  supabaseKey: string;
  vercelToken: string;
}) {
  saveSecret('gitToken', answers.gitToken);
  saveSecret('supabaseUrl', answers.supabaseUrl);
  saveSecret('supabaseKey', answers.supabaseKey);
  saveSecret('vercelToken', answers.vercelToken);
  console.log('✅ All secrets have been saved successfully.');
}

