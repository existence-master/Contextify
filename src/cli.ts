#!/usr/bin/env node
import { Command } from 'commander';
import { Orchestrator } from './index.js';
import { ConfigManager } from './config.js';
import inquirer from 'inquirer';
import chalk from 'chalk';

const program = new Command();

program
  .name('contextify')
  .description('CLI tool to generate context-driven development documentation (CONTEXT.md)')
  .version('1.0.0');

program
  .command('init')
  .description('Initialize Contextify configuration (set API Key)')
  .action(async () => {
    const answers = await inquirer.prompt([
      {
        type: 'password',
        name: 'apiKey',
        message: 'Enter your Google Gemini API Key:',
        validate: (input) => input.length > 0 ? true : 'API Key is required.'
      }
    ]);

    ConfigManager.setGeminiApiKey(answers.apiKey);
    console.log(chalk.green('✅ API Key saved successfully!'));
  });

program
  .command('run')
  .description('Run Contextify to generate CONTEXT.md files')
  .action(async () => {
    // Check for API Key
    if (!ConfigManager.getGeminiApiKey()) {
      console.log(chalk.red('❌ API Key not found. Please run "contextify init" first or set GEMINI_API_KEY env var.'));
      process.exit(1);
    }

    const orchestrator = new Orchestrator(process.cwd());
    await orchestrator.run();
  });

program.parse(process.argv);
