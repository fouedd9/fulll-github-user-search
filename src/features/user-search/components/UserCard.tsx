import type { GitHubUser } from "../model/types";

type UserCardProps = {
  user: GitHubUser;
  isSelected: boolean;
  onToggleSelection: () => void;
  isEditMode: boolean;
};

export function UserCard({
  user,
  isSelected,
  onToggleSelection,
  isEditMode,
}: UserCardProps) {
  return (
    <article className="user-card">
      {isEditMode && (
        <input
          className="user-card-checkbox"
          type="checkbox"
          checked={isSelected}
          onChange={onToggleSelection}
          aria-label={`Select ${user.login}`}
        />
      )}
      <img
        className="user-card-avatar"
        src={user.avatar_url}
        alt={`${user.login}'s avatar`}
        width={64}
        height={64}
        loading="lazy"
      />

      <div className="user-card-info">
        <p>{user.id}</p>
        <h2>{user.login}</h2>
      </div>

      <a
        className="user-card-link"
        href={user.html_url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`View ${user.login}'s GitHub profile (opens in a new tab)`}
      >
        View profile
      </a>
    </article>
  );
}
