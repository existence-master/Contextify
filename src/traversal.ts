import fs from 'fs/promises';
import path from 'path';
import { IgnoreManager } from './ignore.js';

export interface ProcessedDirectory {
  path: string;
  files: string[];     // Immediate file paths
  subdirs: string[];   // Immediate subdirectories
}

export class Traverser {
  private ignoreManager: IgnoreManager;
  private rootDir: string;

  constructor(rootDir: string, ignoreManager: IgnoreManager) {
    this.rootDir = rootDir;
    this.ignoreManager = ignoreManager;
  }

  /**
   * Performs a post-order (bottom-up) traversal of the directory tree.
   * Yields ProcessedDirectory objects so the orchestrator can process them immediately.
   */
  async *traverse(): AsyncGenerator<ProcessedDirectory> {
    yield* this.visit(this.rootDir);
  }

  private async *visit(currentDir: string): AsyncGenerator<ProcessedDirectory> {
    let entries;
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch (error) {
      console.warn(`Failed to read directory ${currentDir}:`, error);
      return;
    }

    const files: string[] = [];
    const subdirs: string[] = [];

    // First pass: Sort entries to ensure deterministic order
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (this.ignoreManager.shouldIgnore(fullPath)) {
        continue;
      }

      if (entry.isDirectory()) {
        subdirs.push(fullPath);
        // Recurse first (Post-order)
        yield* this.visit(fullPath);
      } else if (entry.isFile()) {
        files.push(fullPath);
      }
    }

    yield {
      path: currentDir,
      files,
      subdirs
    };
  }
}
