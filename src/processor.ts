import fs from 'fs/promises';
import path from 'path';

// 200 KB limit as requested
const MAX_FILE_SIZE = 200 * 1024;
const HEAD_TAIL_RATIO = 0.5; // Split available space 50/50 between head and tail

export class FileProcessor {
  /**
   * Reads a file and returns its content.
   * Truncates if it exceeds MAX_FILE_SIZE.
   */
  async readAndProcessFile(filePath: string): Promise<{ content: string; truncated: boolean }> {
    try {
      const stats = await fs.stat(filePath);

      if (stats.size <= MAX_FILE_SIZE) {
        const content = await fs.readFile(filePath, 'utf-8');
        return { content, truncated: false };
      }

      // File is too large, read head and tail
      const fd = await fs.open(filePath, 'r');
      try {
        const bufferSize = Math.floor(MAX_FILE_SIZE * HEAD_TAIL_RATIO);

        // Read Head
        const headBuffer = Buffer.alloc(bufferSize);
        await fd.read(headBuffer, 0, bufferSize, 0);

        // Read Tail
        const tailBuffer = Buffer.alloc(bufferSize);
        const startPos = Math.max(0, stats.size - bufferSize);
        await fd.read(tailBuffer, 0, bufferSize, startPos);

        const head = headBuffer.toString('utf-8');
        const tail = tailBuffer.toString('utf-8');

        // Add a marker to indicate truncation
        const content = `${head}\n\n... [File truncated by Contextify because it exceeds 200KB] ...\n\n${tail}`;
        return { content, truncated: true };
      } finally {
        await fd.close();
      }
    } catch (error) {
      console.warn(`Error reading file ${filePath}:`, error);
      return { content: `[Error reading file: ${error}]`, truncated: false };
    }
  }

  /**
   * Formats a list of files into a single string for the LLM.
   */
  async prepareContext(files: string[], rootDir: string): Promise<string> {
    let output = '';

    for (const file of files) {
      const relPath = path.relative(rootDir, file);
      // Skip binary files or other non-text files if possible (heuristic check)
      if (this.isBinary(file)) {
        output += `\n--- File: ${relPath} ---\n[Binary file skipped]\n`;
        continue;
      }

      const { content, truncated } = await this.readAndProcessFile(file);
      output += `\n--- File: ${relPath} ${truncated ? '(Truncated)' : ''} ---\n${content}\n`;
    }

    return output;
  }

  private isBinary(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    const binaryExts = ['.png', '.jpg', '.jpeg', '.gif', '.ico', '.pdf', '.zip', '.tar', '.gz', '.exe', '.dll', '.so', '.dylib', '.bin'];
    return binaryExts.includes(ext);
  }
}
