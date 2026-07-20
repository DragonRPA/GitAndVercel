import { Command } from 'commander';
import { runSetup } from './setup';

const program = new Command();

program
  .name('gitandvercel-cli')
  .description('CLI for Git, Supabase, and Vercel management')
  .version('0.0.0');

program
  .command('setup')
  .description('Interactively configure secret storage and API tokens')
  .action(async () => {
    await runSetup();
  });

program.parseAsync(process.argv);
