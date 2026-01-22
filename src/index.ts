import path from 'path';
import fs from 'fs/promises';
import { Traverser } from './traversal.js';
import { FileProcessor } from './processor.js';
import { LLMService } from './llm.js';
import { IgnoreManager } from './ignore.js';
import ora from 'ora';
import chalk from 'chalk';

export class Orchestrator {
  private traverser: Traverser;
  private processor: FileProcessor;
  private llm: LLMService;
  private rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
    const ignoreManager = new IgnoreManager(this.rootDir);
    this.traverser = new Traverser(this.rootDir, ignoreManager);
    this.processor = new FileProcessor();
    this.llm = new LLMService();
  }

  async run() {
    console.log(chalk.blue(`\n🚀 Starting Contextify in: ${this.rootDir}`));
    const spinner = ora('Initializing...').start();

    try {
      // Traverse directory bottom-up
      for await (const dir of this.traverser.traverse()) {
        const relativePath = path.relative(this.rootDir, dir.path) || '.';
        spinner.text = `Processing: ${relativePath}`;

        // 1. Prepare File Content
        const fileContentStr = await this.processor.prepareContext(dir.files, this.rootDir);

        // 2. Prepare Subfolder Contexts
        let subfolderContextStr = '';
        for (const subdir of dir.subdirs) {
          const subdirName = path.basename(subdir);
          const contextPath = path.join(subdir, 'CONTEXT.md');
          try {
            const content = await fs.readFile(contextPath, 'utf-8');
            subfolderContextStr += `\n\n--- Submodule: ${subdirName} ---\n${content}\n`;
          } catch (e) {
            // Ignore if subfolder has no context file (shouldn't happen in bottom-up, but safety check)
          }
        }

        // If no content and no sub-contexts, skip creating a file (unless one exists to delete? No, let's keep it simple)
        if (!fileContentStr.trim() && !subfolderContextStr.trim()) {
           continue;
        }

        // 3. Check for existing CONTEXT.md
        const contextFilePath = path.join(dir.path, 'CONTEXT.md');
        let existingContext = '';
        try {
            existingContext = await fs.readFile(contextFilePath, 'utf-8');
        } catch (e) {
            // File doesn't exist
        }

        // 4. Generate or Update
        let newContext = '';
        if (existingContext) {
            newContext = await this.llm.updateContext(relativePath, existingContext, fileContentStr, subfolderContextStr);
        } else {
            newContext = await this.llm.generateContext(relativePath, fileContentStr, subfolderContextStr);
        }

        // 5. Write Result
        await fs.writeFile(contextFilePath, newContext, 'utf-8');
        // spinner.succeed(`Contextified: ${relativePath}`);
        // spinner.start(); // Restart for next
      }

      spinner.succeed(chalk.green('Contextification Complete! 🎉'));

    } catch (error) {
      spinner.fail(chalk.red('An error occurred during execution.'));
      console.error(error);
      process.exit(1);
    }
  }
}
