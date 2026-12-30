export type GitHubUser = {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
};

export type UserCardInstance = {
  instanceId: string;
  user: GitHubUser;
};
export type GitHubSearchResponse = {
  items: GitHubUser[];
};

export type SearchError =
  | { kind: "rate-limit"; retryAt?: number }
  | { kind: "network" }
  | { kind: "http"; status: number }
  | { kind: "invalid-response" }
  | { kind: "unexpected" };

export type SearchState =
  | { status: "idle" }
  | { status: "debouncing" }
  | { status: "loading" }
  | { status: "success" }
  | { status: "empty" }
  | { status: "error"; error: SearchError };
