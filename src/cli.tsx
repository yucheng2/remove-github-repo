#!/usr/bin/env node
import React from 'react';
import { render } from 'ink';
import { Command } from 'commander';
import { GitHubAuth } from './auth.js';
import { GitHubAPI } from './github-api.js';
import { RepoSelector, Loading, ErrorMessage, SuccessMessage } from './ui.js';
import type { GitHubRepo } from './types.js';

const program = new Command();

program
  .name('gh-repo-delete')
  .alias('grd')
  .description('删除 GitHub 仓库的 CLI 工具')
  .version('1.0.0');

program
  .command('login')
  .description('使用 Personal Access Token 登录 GitHub')
  .action(async () => {
    const auth = new GitHubAuth();
    try {
      await auth.authenticate();
      console.log('✅ 登录成功!');
    } catch (error) {
      console.error('❌ 登录失败:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('logout')
  .description('退出登录')
  .action(async () => {
    const auth = new GitHubAuth();
    await auth.logout();
    console.log('✅ 已退出登录');
  });

program
  .command('list')
  .alias('ls')
  .description('列出所有仓库')
  .action(async () => {
    const auth = new GitHubAuth();
    const token = await auth.getToken();

    if (!token) {
      console.error('❌ 未登录,请先运行: gh-repo-delete login');
      process.exit(1);
    }

    const api = new GitHubAPI(token);
    try {
      const user = await api.getAuthenticatedUser();
      console.log(`\n用户: ${user.name || user.login}\n`);

      const repos = await api.getAllUserRepos();
      console.log(`共有 ${repos.length} 个仓库:\n`);

      repos.forEach(repo => {
        const visibility = repo.private ? '🔒 私有' : '🌐 公开';
        const fork = repo.fork ? ' [Fork]' : '';
        const archived = repo.archived ? ' [已归档]' : '';
        console.log(`  ${repo.full_name} ${visibility}${fork}${archived}`);
      });
    } catch (error) {
      console.error('❌ 获取仓库列表失败:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('delete')
  .alias('rm')
  .description('交互式删除仓库')
  .action(async () => {
    const auth = new GitHubAuth();
    const token = await auth.getToken();

    if (!token) {
      console.error('❌ 未登录,请先运行: gh-repo-delete login');
      process.exit(1);
    }

    const api = new GitHubAPI(token);

    try {
      console.log('正在获取仓库列表...');
      const repos = await api.getAllUserRepos();

      if (repos.length === 0) {
        console.log('没有找到任何仓库');
        return;
      }

      const handleConfirm = async (selectedRepos: GitHubRepo[]) => {
        console.log(`\n正在删除 ${selectedRepos.length} 个仓库...\n`);

        let successCount = 0;
        let failCount = 0;

        for (const repo of selectedRepos) {
          try {
            const [owner, repoName] = repo.full_name.split('/');
            await api.deleteRepo(owner, repoName);
            console.log(`✅ 已删除: ${repo.full_name}`);
            successCount++;
          } catch (error) {
            console.error(`❌ 删除失败: ${repo.full_name} - ${error instanceof Error ? error.message : String(error)}`);
            failCount++;
          }
        }

        console.log(`\n完成! 成功: ${successCount}, 失败: ${failCount}`);
      };

      const handleCancel = () => {
        console.log('\n操作已取消');
      };

      render(
        <RepoSelector
          repos={repos}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      );
    } catch (error) {
      console.error('❌ 操作失败:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('delete-repo')
  .description('直接删除指定仓库 (owner/repo)')
  .argument('<repo>', '仓库名称 (格式: owner/repo)')
  .action(async (repoName: string) => {
    const auth = new GitHubAuth();
    const token = await auth.getToken();

    if (!token) {
      console.error('❌ 未登录,请先运行: gh-repo-delete login');
      process.exit(1);
    }

    const parts = repoName.split('/');
    if (parts.length !== 2) {
      console.error('❌ 仓库名称格式错误,请使用: owner/repo');
      process.exit(1);
    }

    const [owner, repo] = parts;
    const api = new GitHubAPI(token);

    try {
      await api.deleteRepo(owner, repo);
      console.log(`✅ 已删除仓库: ${repoName}`);
    } catch (error) {
      console.error(`❌ 删除失败: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
  });

program.parse();
