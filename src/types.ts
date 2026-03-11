export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  html_url: string;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  stargazers_count: number;
  language: string | null;
  fork: boolean;
  archived: boolean;
}

export interface GitHubToken {
  access_token: string;
  token_type: string;
  scope: string;
  error?: string;
}
