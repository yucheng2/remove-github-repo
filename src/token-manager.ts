import * as path from 'node:path';
import * as os from 'node:os';
import * as fs from 'node:fs/promises';

const CONFIG_DIR = path.join(os.homedir(), '.config', 'remove-github-repo');
const TOKEN_FILE = path.join(CONFIG_DIR, 'token.json');

interface TokenData {
  token: string;
  createdAt: string;
}

export class TokenManager {
  async saveToken(token: string): Promise<void> {
    await this.ensureConfigDir();
    const tokenData: TokenData = {
      token,
      createdAt: new Date().toISOString()
    };
    await fs.writeFile(TOKEN_FILE, JSON.stringify(tokenData, null, 2), { mode: 0o600 });
  }

  async getToken(): Promise<string | null> {
    try {
      const data = await fs.readFile(TOKEN_FILE, 'utf-8');
      const tokenData: TokenData = JSON.parse(data);
      return tokenData.token;
    } catch {
      return null;
    }
  }

  async deleteToken(): Promise<void> {
    try {
      await fs.unlink(TOKEN_FILE);
    } catch {
      // File doesn't exist, ignore
    }
  }

  async hasToken(): Promise<boolean> {
    const token = await this.getToken();
    return token !== null;
  }

  private async ensureConfigDir(): Promise<void> {
    try {
      await fs.mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    } catch {
      // Directory already exists or created
    }
  }
}
