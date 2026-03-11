import React, { useState, useEffect, useCallback } from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import type { GitHubRepo } from './types.js';

interface RepoItem extends GitHubRepo {
  selected: boolean;
}

interface RepoSelectorProps {
  repos: GitHubRepo[];
  onConfirm: (selectedRepos: GitHubRepo[]) => void;
  onCancel: () => void;
}

export const RepoSelector: React.FC<RepoSelectorProps> = ({ repos, onConfirm, onCancel }) => {
  const { exit } = useApp();
  const [items, setItems] = useState<RepoItem[]>(
    repos.map(repo => ({ ...repo, selected: false }))
  );
  const [cursor, setCursor] = useState(0);
  const [filter, setFilter] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [visibleStart, setVisibleStart] = useState(0);
  const [visibleEnd, setVisibleEnd] = useState(10); // 默认显示10个仓库

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(filter.toLowerCase()) ||
    (item.description && item.description.toLowerCase().includes(filter.toLowerCase()))
  );

  const selectedCount = items.filter(item => item.selected).length;

  // 当筛选结果或光标位置变化时，调整可见窗口
  useEffect(() => {
    const visibleCount = visibleEnd - visibleStart;
    
    // 光标在可见窗口外，调整窗口
    if (cursor < visibleStart) {
      setVisibleStart(Math.max(0, cursor));
      setVisibleEnd(Math.min(filteredItems.length, cursor + visibleCount));
    } else if (cursor >= visibleEnd) {
      setVisibleStart(Math.max(0, cursor - visibleCount + 1));
      setVisibleEnd(Math.min(filteredItems.length, cursor + 1));
    }
  }, [cursor, filteredItems.length, visibleStart, visibleEnd]);

  useInput((input: string, key: { upArrow: boolean; downArrow: boolean; return: boolean; tab: boolean; escape: boolean; backspace: boolean; delete: boolean; ctrl: boolean; meta: boolean }) => {
    if (showConfirm) {
      if (input === 'y' || input === 'Y') {
        const selectedRepos = items.filter(item => item.selected);
        onConfirm(selectedRepos);
        exit();
      } else if (input === 'n' || input === 'N' || key.escape) {
        setShowConfirm(false);
      }
      return;
    }

    if (key.upArrow) {
      setCursor(prev => (prev > 0 ? prev - 1 : filteredItems.length - 1));
    } else if (key.downArrow) {
      setCursor(prev => (prev < filteredItems.length - 1 ? prev + 1 : 0));
    } else if (input === ' ') {
      if (filteredItems.length > 0) {
        const currentRepo = filteredItems[cursor];
        setItems(prev =>
          prev.map(item =>
            item.id === currentRepo.id ? { ...item, selected: !item.selected } : item
          )
        );
      }
    } else if (key.return || key.tab) {
      if (selectedCount > 0) {
        setShowConfirm(true);
      }
    } else if (key.escape) {
      onCancel();
      exit();
    } else if (key.backspace || key.delete) {
      setFilter(prev => prev.slice(0, -1));
      setCursor(0);
    } else if (input && !key.ctrl && !key.meta && input !== ' ') {
      setFilter(prev => prev + input);
      setCursor(0);
    }
  });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN');
  };

  if (showConfirm) {
    const selectedRepos = items.filter(item => item.selected);
    return (
      <Box flexDirection="column" padding={1}>
        <Text bold color="yellow">确认删除以下仓库?</Text>
        <Box marginY={1} flexDirection="column">
          {selectedRepos.slice(0, 10).map(repo => (
            <Text key={repo.id} color="red">  • {repo.full_name}</Text>
          ))}
          {selectedRepos.length > 10 && (
            <Text color="gray">  ... 还有 {selectedRepos.length - 10} 个仓库</Text>
          )}
        </Box>
        <Text>按 <Text bold color="green">Y</Text> 确认删除, 按 <Text bold>N</Text> 或 <Text bold>Esc</Text> 取消</Text>
      </Box>
    );
  }

  const visibleItems = filteredItems.slice(visibleStart, visibleEnd);

  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text bold>选择要删除的 GitHub 仓库</Text>
      </Box>

      <Box marginBottom={1}>
        <Text color="gray">筛选: </Text>
        <Text backgroundColor="white" color="black">{filter || ' '}</Text>
        <Text color="gray"> (输入关键词筛选)</Text>
      </Box>

      <Box marginBottom={1}>
        <Text color="cyan">已选择: {selectedCount} 个仓库</Text>
      </Box>

      <Box flexDirection="column">
        {filteredItems.length === 0 ? (
          <Text color="gray">没有匹配的仓库</Text>
        ) : (
          visibleItems.map((repo, index) => {
            const actualIndex = visibleStart + index;
            const isSelected = repo.selected;
            const isCursor = actualIndex === cursor;

            return (
              <Box key={repo.id}>
                <Text>
                  {isCursor ? '>' : ' '}
                  {' '}
                  {isSelected ? '[✓]' : '[ ]'}
                  {' '}
                  <Text color={isSelected ? 'green' : 'white'} bold={isCursor}>
                    {repo.name}
                  </Text>
                  {' '}
                  {repo.private && <Text color="yellow">[私有]</Text>}
                  {repo.fork && <Text color="gray">[Fork]</Text>}
                  {repo.archived && <Text color="gray">[已归档]</Text>}
                </Text>
              </Box>
            );
          })
        )}
        {filteredItems.length > visibleItems.length && (
          <Text color="gray">... 还有 {filteredItems.length - visibleItems.length} 个仓库</Text>
        )}
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Text color="gray">操作说明:</Text>
        <Text color="gray">  ↑/↓ 移动光标 | 空格 选择/取消 | 回车/Tab 确认删除 | Esc 退出</Text>
      </Box>
    </Box>
  );
};

interface LoadingProps {
  message?: string;
}

export const Loading: React.FC<LoadingProps> = ({ message = '加载中...' }) => (
  <Box>
    <Text color="cyan">⏳ {message}</Text>
  </Box>
);

interface ErrorProps {
  message: string;
}

export const ErrorMessage: React.FC<ErrorProps> = ({ message }) => (
  <Box>
    <Text color="red">❌ {message}</Text>
  </Box>
);

interface SuccessProps {
  message: string;
}

export const SuccessMessage: React.FC<SuccessProps> = ({ message }) => (
  <Box>
    <Text color="green">✅ {message}</Text>
  </Box>
);
