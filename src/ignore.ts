import ignore from 'ignore';
import fs from 'fs';
import path from 'path';

export class IgnoreManager {
  private ig = ignore();
  private rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = rootDir;
    this.loadIgnoreFiles();
  }

  private loadIgnoreFiles() {
    // Always ignore .git and node_modules and .env and .DS_Store
    this.ig.add(['.git', 'node_modules', '.env', '.DS_Store', 'dist']);

    // Load .gitignore
    const gitignorePath = path.join(this.rootDir, '.gitignore');
    if (fs.existsSync(gitignorePath)) {
      const gitignoreContent = fs.readFileSync(gitignorePath, 'utf-8');
      this.ig.add(gitignoreContent);
    }

    // Load .contextignore
    const contextignorePath = path.join(this.rootDir, '.contextignore');
    if (fs.existsSync(contextignorePath)) {
      const contextignoreContent = fs.readFileSync(contextignorePath, 'utf-8');
      this.ig.add(contextignoreContent);
    }
  }

  shouldIgnore(filePath: string): boolean {
    // ignore expects relative paths
    const relativePath = path.relative(this.rootDir, filePath);
    if (!relativePath) return false; // Root directory itself
    return this.ig.ignores(relativePath);
  }
}
