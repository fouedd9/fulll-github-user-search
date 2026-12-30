import type { GitHubUser } from "../model/types";
import { UserCard } from "./UserCard";

type UserListProps = {
  users: GitHubUser[];
};

export function UserList({ users }: UserListProps) {
  return (
    <ul className="user-list" aria-label="GitHub search results">
      {users.map((user) => (
        <li className="user-list-item" key={user.id}>
          <UserCard user={user} />
        </li>
      ))}
    </ul>
  );
}
