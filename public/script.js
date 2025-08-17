// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Global state
let currentEditId = null;
let currentEditType = null;

// D// Load users
async function loadUsers() {
    const container = document.getElementById('usersContainer');
    const refreshBtn = document.querySelector('[onclick="loadUsers()"]');
    
    // Add spinning animation
    if (refreshBtn) {
        refreshBtn.classList.add('spinning');
    }
    
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading users...</div>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/users`);
        if (!response.ok) throw new Error('Failed to fetch users');
        
        const data = await response.json();
        displayUsers(data.data || []);
        showToast('Users refreshed successfully', 'success');
    } catch (error) {
        container.innerHTML = `<div class="loading"><i class="fas fa-exclamation-triangle"></i> Error loading users: ${error.message}</div>`;
        showToast('Failed to load users', 'error');
    } finally {
        // Remove spinning animation
        if (refreshBtn) {
            setTimeout(() => {
                refreshBtn.classList.remove('spinning');
            }, 500);
        }
    }
}

// DOM Elements
const apiStatus = document.getElementById('apiStatus');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const toastContainer = document.getElementById('toastContainer');
const confirmModal = document.getElementById('confirmModal');
const confirmMessage = document.getElementById('confirmMessage');
const confirmYes = document.getElementById('confirmYes');
const confirmNo = document.getElementById('confirmNo');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Initialize application
async function initializeApp() {
    setupEventListeners();
    await checkApiStatus();
    await loadUsers();
    await loadProducts();
    await loadApiInfo();
    
    // Set up auto-refresh every 30 seconds
    setInterval(async () => {
        await checkApiStatus();
        // Only refresh if we're on the current tab
        const activeTab = document.querySelector('.tab-content.active');
        if (activeTab) {
            const tabId = activeTab.id;
            if (tabId === 'usersTab') {
                await loadUsers();
            } else if (tabId === 'productsTab') {
                await loadProducts();
            }
        }
    }, 30000);
}

// Setup event listeners
function setupEventListeners() {
    // Tab switching
    tabButtons.forEach(button => {
        button.addEventListener('click', () => switchTab(button.dataset.tab));
    });

    // Form submissions
    document.getElementById('userFormElement').addEventListener('submit', handleUserSubmit);
    document.getElementById('productFormElement').addEventListener('submit', handleProductSubmit);

    // Modal events
    confirmNo.addEventListener('click', hideConfirmModal);
    confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) hideConfirmModal();
    });

    // Escape key to close modals and forms
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideConfirmModal();
            hideUserForm();
            hideProductForm();
        }
    });
}

// API Status Check
async function checkApiStatus() {
    try {
        apiStatus.className = 'status-indicator connecting';
        apiStatus.innerHTML = '<i class="fas fa-circle"></i> Connecting...';

        const response = await fetch(`${API_BASE_URL}/health`);
        if (response.ok) {
            apiStatus.className = 'status-indicator online';
            apiStatus.innerHTML = '<i class="fas fa-circle"></i> API Online';
        } else {
            throw new Error('API responded with error');
        }
    } catch (error) {
        apiStatus.className = 'status-indicator offline';
        apiStatus.innerHTML = '<i class="fas fa-circle"></i> API Offline';
        showToast('API connection failed', 'error');
    }
}

// Tab switching
function switchTab(tabName) {
    // Update tab buttons
    tabButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab content
    tabContents.forEach(content => content.classList.remove('active'));
    document.getElementById(tabName).classList.add('active');

    // Load data for the active tab
    if (tabName === 'users') {
        loadUsers();
    } else if (tabName === 'products') {
        loadProducts();
    } else if (tabName === 'api-info') {
        loadApiInfo();
    }
}

// Toast notifications
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? 'fa-check-circle' : 
                 type === 'error' ? 'fa-exclamation-circle' : 
                 'fa-info-circle';
    
    toast.innerHTML = `
        <i class="fas ${icon}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Confirmation modal
function showConfirmModal(message, onConfirm) {
    confirmMessage.textContent = message;
    confirmModal.style.display = 'block';
    
    // Remove any existing event listeners
    confirmYes.replaceWith(confirmYes.cloneNode(true));
    const newConfirmYes = document.getElementById('confirmYes');
    
    newConfirmYes.addEventListener('click', () => {
        hideConfirmModal();
        onConfirm();
    });
}

function hideConfirmModal() {
    confirmModal.style.display = 'none';
}

// User Functions
async function loadUsers() {
    const container = document.getElementById('usersContainer');
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading users...</div>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/users`);
        if (!response.ok) throw new Error('Failed to fetch users');
        
        const data = await response.json();
        displayUsers(data.data || []);
    } catch (error) {
        container.innerHTML = `<div class="loading"><i class="fas fa-exclamation-triangle"></i> Error loading users: ${error.message}</div>`;
        showToast('Failed to load users', 'error');
    }
}

function displayUsers(users) {
    const container = document.getElementById('usersContainer');
    
    if (users.length === 0) {
        container.innerHTML = '<div class="loading"><i class="fas fa-users"></i> No users found</div>';
        return;
    }
    
    const usersHtml = users.map(user => `
        <div class="data-card fade-in">
            <div class="card-header">
                <div>
                    <div class="card-title">${escapeHtml(user.name)}</div>
                    <div class="card-subtitle">${escapeHtml(user.email)}</div>
                </div>
                <div class="card-actions">
                    <button class="action-btn edit" onclick="editUser(${user.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteUser(${user.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="card-content">
                <div class="card-meta">
                    <span class="meta-tag">Age: ${user.age}</span>
                    <span class="meta-tag role">${escapeHtml(user.role)}</span>
                    <span class="meta-tag">ID: ${user.id}</span>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = `<div class="data-grid">${usersHtml}</div>`;
}

function showUserForm() {
    document.getElementById('userForm').classList.remove('hidden');
    document.getElementById('userName').focus();
}

function hideUserForm() {
    document.getElementById('userForm').classList.add('hidden');
    document.getElementById('userFormElement').reset();
    currentEditId = null;
    currentEditType = null;
}

async function handleUserSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const userData = {
        name: formData.get('name'),
        email: formData.get('email'),
        age: parseInt(formData.get('age')),
        role: formData.get('role')
    };
    
    try {
        const url = currentEditId ? `${API_BASE_URL}/users/${currentEditId}` : `${API_BASE_URL}/users`;
        const method = currentEditId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'Failed to save user');
        }
        
        showToast(currentEditId ? 'User updated successfully' : 'User created successfully', 'success');
        hideUserForm();
        await loadUsers();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function editUser(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${id}`);
        if (!response.ok) throw new Error('Failed to fetch user');
        
        const data = await response.json();
        const user = data.data;
        
        // Populate form
        document.getElementById('userName').value = user.name;
        document.getElementById('userEmail').value = user.email;
        document.getElementById('userAge').value = user.age;
        document.getElementById('userRole').value = user.role;
        
        currentEditId = id;
        currentEditType = 'user';
        showUserForm();
    } catch (error) {
        showToast('Failed to load user for editing', 'error');
    }
}

function deleteUser(id) {
    showConfirmModal('Are you sure you want to delete this user?', async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/users/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) throw new Error('Failed to delete user');
            
            showToast('User deleted successfully', 'success');
            await loadUsers();
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

function searchUsers() {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase();
    const userCards = document.querySelectorAll('#usersContainer .data-card');
    
    userCards.forEach(card => {
        const text = card.textContent.toLowerCase();
        if (text.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Product Functions
async function loadProducts() {
    const container = document.getElementById('productsContainer');
    const refreshBtn = document.querySelector('[onclick="loadProducts()"]');
    
    // Add spinning animation
    if (refreshBtn) {
        refreshBtn.classList.add('spinning');
    }
    
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading products...</div>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/products`);
        if (!response.ok) throw new Error('Failed to fetch products');
        
        const data = await response.json();
        displayProducts(data.data || []);
        showToast('Products refreshed successfully', 'success');
    } catch (error) {
        container.innerHTML = `<div class="loading"><i class="fas fa-exclamation-triangle"></i> Error loading products: ${error.message}</div>`;
        showToast('Failed to load products', 'error');
    } finally {
        // Remove spinning animation
        if (refreshBtn) {
            setTimeout(() => {
                refreshBtn.classList.remove('spinning');
            }, 500);
        }
    }
}

function displayProducts(products) {
    const container = document.getElementById('productsContainer');
    
    if (products.length === 0) {
        container.innerHTML = '<div class="loading"><i class="fas fa-box"></i> No products found</div>';
        return;
    }
    
    const productsHtml = products.map(product => `
        <div class="data-card fade-in">
            <div class="card-header">
                <div>
                    <div class="card-title">${escapeHtml(product.name)}</div>
                    <div class="card-subtitle">${escapeHtml(product.category)}</div>
                </div>
                <div class="card-actions">
                    <button class="action-btn edit" onclick="editProduct(${product.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="card-content">
                <p>${escapeHtml(product.description)}</p>
                <div class="card-meta">
                    <span class="meta-tag price">$${product.price}</span>
                    <span class="meta-tag stock">Stock: ${product.stock}</span>
                    <span class="meta-tag">ID: ${product.id}</span>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = `<div class="data-grid">${productsHtml}</div>`;
}

function showProductForm() {
    document.getElementById('productForm').classList.remove('hidden');
    document.getElementById('productName').focus();
}

function hideProductForm() {
    document.getElementById('productForm').classList.add('hidden');
    document.getElementById('productFormElement').reset();
    currentEditId = null;
    currentEditType = null;
}

async function handleProductSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const productData = {
        name: formData.get('name'),
        description: formData.get('description'),
        price: parseFloat(formData.get('price')),
        category: formData.get('category'),
        stock: parseInt(formData.get('stock'))
    };
    
    try {
        const url = currentEditId ? `${API_BASE_URL}/products/${currentEditId}` : `${API_BASE_URL}/products`;
        const method = currentEditId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'Failed to save product');
        }
        
        showToast(currentEditId ? 'Product updated successfully' : 'Product created successfully', 'success');
        hideProductForm();
        await loadProducts();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function editProduct(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${id}`);
        if (!response.ok) throw new Error('Failed to fetch product');
        
        const data = await response.json();
        const product = data.data;
        
        // Populate form
        document.getElementById('productName').value = product.name;
        document.getElementById('productDescription').value = product.description;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productStock').value = product.stock;
        
        currentEditId = id;
        currentEditType = 'product';
        showProductForm();
    } catch (error) {
        showToast('Failed to load product for editing', 'error');
    }
}

function deleteProduct(id) {
    showConfirmModal('Are you sure you want to delete this product?', async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/products/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) throw new Error('Failed to delete product');
            
            showToast('Product deleted successfully', 'success');
            await loadProducts();
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

function searchProducts() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const productCards = document.querySelectorAll('#productsContainer .data-card');
    
    productCards.forEach(card => {
        const text = card.textContent.toLowerCase();
        if (text.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// API Info Functions
async function loadApiInfo() {
    const container = document.getElementById('apiInfoContainer');
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading API info...</div>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/../`);
        if (!response.ok) throw new Error('Failed to fetch API info');
        
        const data = await response.json();
        displayApiInfo(data);
    } catch (error) {
        container.innerHTML = `<div class="loading"><i class="fas fa-exclamation-triangle"></i> Error loading API info: ${error.message}</div>`;
        showToast('Failed to load API info', 'error');
    }
}

function displayApiInfo(apiData) {
    const container = document.getElementById('apiInfoContainer');
    
    const apiInfoHtml = `
        <div class="api-info-section">
            <h3><i class="fas fa-info-circle"></i> API Information</h3>
            <div class="info-grid">
                <div class="info-card">
                    <h4>Version</h4>
                    <p>${escapeHtml(apiData.version || 'N/A')}</p>
                </div>
                <div class="info-card">
                    <h4>Node.js Version</h4>
                    <p>${escapeHtml(apiData.environment?.nodejs || 'N/A')}</p>
                </div>
                <div class="info-card">
                    <h4>Platform</h4>
                    <p>${escapeHtml(apiData.environment?.platform || 'N/A')}</p>
                </div>
                <div class="info-card">
                    <h4>Last Updated</h4>
                    <p>${new Date(apiData.environment?.timestamp || Date.now()).toLocaleString()}</p>
                </div>
            </div>
        </div>
        
        <div class="api-info-section">
            <h3><i class="fas fa-link"></i> Available Endpoints</h3>
            <div class="endpoints-list">
                ${generateEndpointsList(apiData.endpoints || {})}
            </div>
        </div>
        
        <div class="api-info-section">
            <h3><i class="fas fa-code"></i> Sample Requests</h3>
            <div class="info-grid">
                ${generateSampleRequests(apiData.sampleRequests || {})}
            </div>
        </div>
    `;
    
    container.innerHTML = apiInfoHtml;
}

function generateEndpointsList(endpoints) {
    let html = '';
    
    Object.keys(endpoints).forEach(category => {
        html += `<h4 style="margin: 20px 0 10px 0; color: #4a5568;">${category.toUpperCase()}</h4>`;
        
        Object.entries(endpoints[category]).forEach(([endpoint, description]) => {
            const [method, path] = endpoint.split(' ');
            html += `
                <div class="endpoint-item">
                    <span class="endpoint-method ${method.toLowerCase()}">${method}</span>
                    <span class="endpoint-path">${path}</span>
                    <span class="endpoint-description">${escapeHtml(description)}</span>
                </div>
            `;
        });
    });
    
    return html;
}

function generateSampleRequests(sampleRequests) {
    return Object.entries(sampleRequests).map(([key, request]) => `
        <div class="info-card">
            <h4>${key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</h4>
            <p><strong>Method:</strong> ${request.method}</p>
            <p><strong>URL:</strong> ${escapeHtml(request.url)}</p>
            <details>
                <summary style="cursor: pointer; color: #667eea; margin-top: 10px;">View Request Body</summary>
                <pre style="background: #f7fafc; padding: 10px; border-radius: 4px; margin-top: 10px; overflow-x: auto; font-size: 12px;">${JSON.stringify(request.body, null, 2)}</pre>
            </details>
        </div>
    `).join('');
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Refresh data periodically
setInterval(async () => {
    await checkApiStatus();
}, 30000); // Check API status every 30 seconds
