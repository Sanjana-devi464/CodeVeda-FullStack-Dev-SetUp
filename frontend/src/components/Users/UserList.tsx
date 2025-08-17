import React from 'react';
import { User } from '../../types';

interface UserListProps {
  users: User[];
  loading: boolean;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

const UserList: React.FC<UserListProps> = ({ users, loading, onEdit, onDelete }) => {
  if (loading) {
    return (
      <div className="loading">
        <i className="fas fa-spinner fa-spin"></i> Loading users...
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="empty-state">
        <i className="fas fa-users"></i>
        <h3>No users found</h3>
        <p>Start by adding your first user to the system.</p>
      </div>
    );
  }

  return (
    <div className="users-container">
      <div className="users-grid">
        {users.map((user) => (
          <div key={user._id || user.id} className="user-card">
            <div className="user-info">
              <div className="user-avatar">
                <i className="fas fa-user"></i>
              </div>
              <div className="user-details">
                <h4>{user.name}</h4>
                <p className="email">{user.email}</p>
                {user.age && <p className="age">Age: {user.age}</p>}
                {user.role && <span className={`role-badge role-${user.role}`}>{user.role}</span>}
              </div>
            </div>
            <div className="user-actions">
              <button
                className="btn-action btn-edit"
                onClick={() => onEdit(user)}
                title="Edit user"
              >
                <i className="fas fa-edit"></i>
              </button>
              <button
                className="btn-action btn-delete"
                onClick={() => onDelete(user)}
                title="Delete user"
              >
                <i className="fas fa-trash"></i>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserList;
