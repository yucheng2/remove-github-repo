#!/usr/bin/env node
import { GitHubAuth } from './dist/auth.js';
import readline from 'node:readline';

async function testToken() {
  const auth = new GitHubAuth();
  
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  rl.question('请输入你的 GitHub Personal Access Token: ', async (token) => {
    rl.close();

    const trimmedToken = token.trim();
    
    if (!trimmedToken) {
      console.error('Token 不能为空');
      return;
    }

    console.log('\n测试 Token 验证...');
    try {
      const isValid = await auth.validateToken(trimmedToken);
      console.log(`\nToken 验证结果: ${isValid ? '有效' : '无效'}`);
    } catch (error) {
      console.error('验证过程出错:', error);
    }
  });
}

testToken();
