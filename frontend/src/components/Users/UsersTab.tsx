import React, { useState, useEffect, useCallback } from 'react';
import { User, ToastType } from '../../types';
import { ApiService } from '../../services/apiService';
import UserForm from './UserForm';
import UserList from './UserList';
import './UsersTab.css';

interface UsersTabProps {
  showToast: (message: string, type: ToastType) => void;
  showConfirm: (message: string, callback: () => void) => void;
}

const UsersTab: React.FC<UsersTabProps> = ({ showToast, showConfirm }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await ApiService.getUsers();
      if (response.success && response.data) {
        setUsers(response.data);
        showToast('Users loaded successfully', 'success');
      } else {
        throw new Error(response.message || 'Failed to load users');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load users';
      showToast(message, 'error');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (userData: Omit<User, '_id' | 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await ApiService.createUser(userData);
      if (response.success) {
        showToast('User created successfully', 'success');
        loadUsers();
        setShowForm(false);
      } else {
        throw new Error(response.message || 'Failed to create user');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create user';
      showToast(message, 'error');
    }
  };

  const handleUpdateUser = async (id: string, userData: Partial<User>) => {
    try {
      const response = await ApiService.updateUser(id, userData);
      if (response.success) {
        showToast('User updated successfully', 'success');
        loadUsers();
        setEditingUser(null);
        setShowForm(false);
      } else {
        throw new Error(response.message || 'Failed to update user');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update user';
      showToast(message, 'error');
    }
  };

  const handleDeleteUser = (user: User) => {
    const userId = user._id || user.id;
    if (!userId) return;

    showConfirm(
      `Are you sure you want to delete user "${user.name}"?`,
      async () => {
        try {
          const response = await ApiService.deleteUser(userId);
          if (response.success) {
            showToast('User deleted successfully', 'success');
            loadUsers();
          } else {
            throw new Error(response.message || 'Failed to delete user');
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to delete user';
          showToast(message, 'error');
        }
      }
    );
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setEditingUser(null);
    setShowForm(false);
  };

  return (
    <div className="users-tab">
      {/* Users Stats Dashboard */}
      <div className="users-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-users"></i>
          </div>
          <div className="stat-info">
            <h3>{users.length}</h3>
            <p>Total Users</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-user-shield"></i>
          </div>
          <div className="stat-info">
            <h3>{users.filter(u => u.role === 'admin').length}</h3>
            <p>Administrators</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-user-check"></i>
          </div>
          <div className="stat-info">
            <h3>{users.filter(u => u.role === 'moderator').length}</h3>
            <p>Moderators</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-user"></i>
          </div>
          <div className="stat-info">
            <h3>{users.filter(u => u.role === 'user' || !u.role).length}</h3>
            <p>Regular Users</p>
          </div>
        </div>
      </div>

      <div className="section-header">
        <h2><i className="fas fa-users"></i> User Management</h2>
        <div className="header-actions">
          <button 
            className="btn-secondary" 
            onClick={loadUsers}
            disabled={loading}
          >
            <i className={`fas fa-sync-alt ${loading ? 'spinning' : ''}`}></i> Refresh
          </button>
          <button 
            className="btn-primary" 
            onClick={() => setShowForm(true)}
          >
            <i className="fas fa-plus"></i> Add User
          </button>
        </div>
      </div>

      {showForm && (
        <UserForm
          user={editingUser}
          onSubmit={editingUser ? 
            (userData) => handleUpdateUser(editingUser._id || editingUser.id!, userData) :
            handleCreateUser
          }
          onCancel={handleCancelForm}
        />
      )}

      <UserList
        users={users}
        loading={loading}
        onEdit={handleEditUser}
        onDelete={handleDeleteUser}
      />
    </div>
  );
};

export default UsersTab;
