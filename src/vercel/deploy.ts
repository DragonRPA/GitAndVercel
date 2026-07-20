import { exec } from 'child_process';
import { getSecret } from '../auth/secureStore';
import { AuthConfig } from '../auth/configSchema';

/**
 * Deploy the current project to Vercel using the stored Vercel token.
 * The token is retrieved from the secret store (keytar or encrypted JSON).
 *
 * @param config Auth configuration (determines storage method)
 * @param projectDir Path to the project root (defaults to cwd)
 */
export async function deployProject(config: AuthConfig, projectDir: string = process.cwd()): Promise<void> {
  const token = await getSecret('vercelToken', config);
  if (!token) {
    throw new Error('Vercel token not found in secret store');
  }

  return new Promise((resolve, reject) => {
    const cmd = `npx vercel --prod --token ${token}`;
    exec(cmd, { cwd: projectDir }, (err, stdout, stderr) => {
      if (err) {
        console.error('Vercel deploy error:', stderr);
        return reject(err);
      }
      console.log(stdout);
      resolve();
    });
  });
}
