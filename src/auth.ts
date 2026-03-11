import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import ora from 'ora';
import { TokenManager } from './token-manager.js';

const CONFIG_DIR = path.join(os.homedir(), '.config', 'remove-github-repo');

export class GitHubAuth {
  private tokenManager: TokenManager;

  constructor() {
    this.tokenManager = new TokenManager();
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await this.tokenManager.getToken();
    return token !== null;
  }

  async getToken(): Promise<string | null> {
    return this.tokenManager.getToken();
  }

  async logout(): Promise<void> {
    await this.tokenManager.deleteToken();
  }

  async authenticate(): Promise<string> {
    const existingToken = await this.tokenManager.getToken();
    if (existingToken) {
      const isValid = await this.validateToken(existingToken);
      if (isValid) {
        return existingToken;
      }
    }

    return this.performTokenInput();
  }

  private async validateToken(token: string): Promise<boolean> {
    try {
      const response = await fetch('https://api.github.com/user', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'remove-github-repo-cli'
        }
      });

      if (response.status === 200) {
        return true;
      } else {
        console.log(`\n⚠️  Token 验证失败，状态码: ${response.status}`);
        try {
          const error = await response.json() as { message?: string };
          if (error.message) {
            console.log(`   错误信息: ${error.message}`);
          }
        } catch (err) {
          console.log(`   无法解析错误信息: ${err instanceof Error ? err.message : String(err)}`);
        }
        return false;
      }
    } catch (error) {
      console.log(`\n⚠️  网络错误: ${error instanceof Error ? error.message : String(error)}`);
      if (error instanceof Error && error.message.includes('ByteString')) {
        console.log('   提示: Token 中可能包含了非 ASCII 字符或特殊字符');
      }
      return false;
    }
  }

  private async performTokenInput(): Promise<string> {
    console.log('\n请按照以下步骤生成 GitHub Personal Access Token:\n');
    console.log('1. 访问: https://github.com/settings/tokens');
    console.log('2. 点击 "Generate new token" -> "Generate new token (classic)"');
    console.log('3. 填写:');
    console.log('   - Note: gh-repo-delete (或任意名称)');
    console.log('   - Expiration: 选择过期时间');
    console.log('   - 勾选权限: repo (删除仓库需要)');
    console.log('4. 点击 "Generate token"');
    console.log('5. 复制生成的 token (以 ghp_ 开头)\n');

    const readline = await import('node:readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    return new Promise((resolve, reject) => {
      rl.question('请输入你的 GitHub Personal Access Token: ', async (token: string) => {
        rl.close();

        // 清理 Token，移除所有非 ASCII 字符和空白字符
        let trimmedToken = token.trim();
        
        // 只保留 ASCII 字符
        trimmedToken = trimmedToken.replace(/[^\x00-\x7F]/g, '');
        
        if (!trimmedToken) {
          reject(new Error('Token 不能为空'));
          return;
        }

        if (!trimmedToken.startsWith('ghp_') && !trimmedToken.startsWith('github_pat_')) {
          console.log('\n⚠️  警告: Token 格式可能不正确，通常以 ghp_ 或 github_pat_ 开头');
        }

        const spinner = ora('验证 Token...').start();

        try {
          const isValid = await this.validateToken(trimmedToken);
          
          if (!isValid) {
            spinner.fail('Token 无效或权限不足');
            console.log('\n请检查:');
            console.log('1. Token 是否正确复制 (不要包含多余的空格或特殊字符)');
            console.log('2. Token 是否包含 repo 权限');
            console.log('3. Token 是否过期');
            console.log('4. 网络连接是否正常');
            reject(new Error('Token 无效或权限不足'));
            return;
          }

          spinner.succeed('Token 验证成功');
          await this.tokenManager.saveToken(trimmedToken);
          resolve(trimmedToken);
        } catch (error) {
          spinner.fail('Token 验证失败');
          reject(error);
        }
      });
    });
  }
}
