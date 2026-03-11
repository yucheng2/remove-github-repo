import type { GitHubRepo } from './types.js';

export class GitHubAPI {
  private token: string;
  private baseUrl = 'https://api.github.com';

  constructor(token: string) {
    this.token = token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'remove-github-repo-cli',
        'Content-Type': 'application/json',
        ...options.headers
      }
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`GitHub API error (${response.status}): ${error}`);
    }

    // Handle 204 No Content responses (e.g., DELETE requests)
    if (response.status === 204) {
      return {} as T;
    }

    return response.json() as Promise<T>;
  }

  async getUserRepos(page = 1, perPage = 100): Promise<GitHubRepo[]> {
    return this.request<GitHubRepo[]>(`/user/repos?page=${page}&per_page=${perPage}&sort=updated`);
  }

  async getAllUserRepos(): Promise<GitHubRepo[]> {
    const repos: GitHubRepo[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      const pageRepos = await this.getUserRepos(page, perPage);
      if (pageRepos.length === 0) break;
      repos.push(...pageRepos);
      if (pageRepos.length < perPage) break;
      page++;
    }

    return repos;
  }

  async deleteRepo(owner: string, repo: string): Promise<void> {
    await this.request(`/repos/${owner}/${repo}`, {
      method: 'DELETE'
    });
  }

  async getAuthenticatedUser(): Promise<{ login: string; name: string | null }> {
    return this.request('/user');
  }
}
