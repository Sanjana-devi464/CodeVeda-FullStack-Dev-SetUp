import React from 'react';
import './ApiInfoTab.css';

const ApiInfoTab: React.FC = () => {
  return (
    <div className="api-info-tab">
      {/* API Stats Dashboard */}
      <div className="api-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-server"></i>
          </div>
          <div className="stat-info">
            <h3>8</h3>
            <p>Total Endpoints</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-shield-alt"></i>
          </div>
          <div className="stat-info">
            <h3>JWT</h3>
            <p>Authentication</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-database"></i>
          </div>
          <div className="stat-info">
            <h3>MongoDB</h3>
            <p>Database</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-code"></i>
          </div>
          <div className="stat-info">
            <h3>REST</h3>
            <p>API Type</p>
          </div>
        </div>
      </div>

      <div className="section-header">
        <h2><i className="fas fa-info-circle"></i> API Information</h2>
      </div>

      {/* API Features Showcase */}
      <div className="api-features">
        <div className="feature-card">
          <div className="feature-icon">
            <i className="fas fa-rocket"></i>
          </div>
          <h4>Fast Performance</h4>
          <p>Lightning-fast API responses with optimized database queries</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">
            <i className="fas fa-shield-alt"></i>
          </div>
          <h4>Secure Authentication</h4>
          <p>JWT-based authentication with role-based access control</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">
            <i className="fas fa-chart-line"></i>
          </div>
          <h4>Real-time Analytics</h4>
          <p>Monitor API performance and user activity in real-time</p>
        </div>
      </div>
      
      <div className="api-info-content">
        <div className="info-card">
          <h3>REST API Endpoints</h3>
          <div className="endpoints-list">
            <div className="endpoint">
              <span className="method get">GET</span>
              <span className="url">/api/users</span>
              <span className="description">Get all users</span>
            </div>
            <div className="endpoint">
              <span className="method post">POST</span>
              <span className="url">/api/users</span>
              <span className="description">Create a new user</span>
            </div>
            <div className="endpoint">
              <span className="method put">PUT</span>
              <span className="url">/api/users/:id</span>
              <span className="description">Update a user</span>
            </div>
            <div className="endpoint">
              <span className="method delete">DELETE</span>
              <span className="url">/api/users/:id</span>
              <span className="description">Delete a user</span>
            </div>
            <div className="endpoint">
              <span className="method get">GET</span>
              <span className="url">/api/products</span>
              <span className="description">Get all products</span>
            </div>
            <div className="endpoint">
              <span className="method post">POST</span>
              <span className="url">/api/products</span>
              <span className="description">Create a new product</span>
            </div>
            <div className="endpoint">
              <span className="method put">PUT</span>
              <span className="url">/api/products/:id</span>
              <span className="description">Update a product</span>
            </div>
            <div className="endpoint">
              <span className="method delete">DELETE</span>
              <span className="url">/api/products/:id</span>
              <span className="description">Delete a product</span>
            </div>
          </div>
        </div>

        <div className="info-card">
          <h3>Technology Stack</h3>
          <ul>
            <li><strong>Frontend:</strong> React with TypeScript</li>
            <li><strong>Backend:</strong> Node.js with Express</li>
            <li><strong>Authentication:</strong> JWT</li>
            <li><strong>Database:</strong> MongoDB/MySQL/PostgreSQL</li>
            <li><strong>Validation:</strong> Express Validator</li>
            <li><strong>Security:</strong> Helmet, CORS</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ApiInfoTab;
