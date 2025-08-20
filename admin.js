// Admin Dashboard JavaScript

class AdminDashboard {
    constructor() {
        this.currentTab = 'orders';
        this.currentUser = null;
        this.stats = {
            customers: 0,
            orders: 0,
            couriers: 0,
            pendingOrders: 0
        };
        this.orders = [];
        this.customers = [];
        this.couriers = [];
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.checkAuthStatus();
        if (this.currentUser) {
            await this.loadDashboardData();
            this.showTab('orders');
        } else {
            this.showLoginModal();
        }
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.target.dataset.tab;
                this.showTab(tab);
            });
        });

        // Modal close buttons
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.closeModal(e.target.closest('.modal').id);
            });
        });

        // Modal background click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });

        // Login form
        document.getElementById('admin-login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.handleLogout();
        });

        // Add courier form
        document.getElementById('courier-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCourierSubmit();
        });

        // Search functionality
        document.getElementById('order-search').addEventListener('input', (e) => {
            this.filterOrders(e.target.value);
        });

        document.getElementById('customer-search').addEventListener('input', (e) => {
            this.filterCustomers(e.target.value);
        });

        document.getElementById('courier-search').addEventListener('input', (e) => {
            this.filterCouriers(e.target.value);
        });

        // Filter dropdowns
        document.getElementById('order-status-filter').addEventListener('change', (e) => {
            this.filterOrdersByStatus(e.target.value);
        });

        document.getElementById('courier-status-filter').addEventListener('change', (e) => {
            this.filterCouriersByStatus(e.target.value);
        });

        // Add courier button
        document.getElementById('add-courier-btn').addEventListener('click', () => {
            this.showAddCourierModal();
        });
    }

    async checkAuthStatus() {
        try {
            const response = await fetch('/api/session');
            const data = await response.json();
            
            if (data.success && data.user && data.user.type === 'admin') {
                this.currentUser = data.user;
                document.getElementById('admin-welcome').textContent = `مرحباً، ${data.user.username}`;
                return true;
            }
        } catch (error) {
            console.error('Error checking auth status:', error);
        }
        return false;
    }

    async handleLogin() {
        const username = document.getElementById('admin-username').value;
        const password = document.getElementById('admin-password').value;
        const errorDiv = document.getElementById('login-error');

        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (data.success) {
                this.currentUser = data.user;
                document.getElementById('admin-welcome').textContent = `مرحباً، ${data.user.username}`;
                this.closeModal('admin-login-modal');
                await this.loadDashboardData();
                this.showTab('orders');
                this.showNotification('تم تسجيل الدخول بنجاح', 'success');
            } else {
                errorDiv.textContent = data.message || 'خطأ في تسجيل الدخول';
                errorDiv.classList.add('show');
            }
        } catch (error) {
            console.error('Login error:', error);
            errorDiv.textContent = 'حدث خطأ في الاتصال';
            errorDiv.classList.add('show');
        }
    }

    async handleLogout() {
        try {
            await fetch('/api/admin/logout', { method: 'POST' });
            this.currentUser = null;
            this.showLoginModal();
            this.showNotification('تم تسجيل الخروج بنجاح', 'info');
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    async loadDashboardData() {
        this.showLoading();
        
        try {
            // Load statistics
            const statsResponse = await fetch('/api/admin/stats');
            const statsData = await statsResponse.json();
            
            if (statsData.success) {
                this.stats = statsData.stats;
                this.updateStatsDisplay();
            }

            // Load orders
            await this.loadOrders();
            
            // Load customers
            await this.loadCustomers();
            
            // Load couriers
            await this.loadCouriers();
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showNotification('خطأ في تحميل البيانات', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async loadOrders() {
        try {
            const response = await fetch('/api/orders');
            const data = await response.json();
            
            if (data.success) {
                this.orders = data.orders;
                this.displayOrders(this.orders);
            }
        } catch (error) {
            console.error('Error loading orders:', error);
        }
    }

    async loadCustomers() {
        try {
            const response = await fetch('/api/customers');
            const data = await response.json();
            
            if (data.success) {
                this.customers = data.customers;
                this.displayCustomers(this.customers);
            }
        } catch (error) {
            console.error('Error loading customers:', error);
        }
    }

    async loadCouriers() {
        try {
            const response = await fetch('/api/delivery-persons');
            const data = await response.json();
            
            if (data.success) {
                this.couriers = data.delivery_persons;
                this.displayCouriers(this.couriers);
            }
        } catch (error) {
            console.error('Error loading couriers:', error);
        }
    }

    updateStatsDisplay() {
        document.getElementById('total-customers').textContent = this.stats.customers;
        document.getElementById('total-orders').textContent = this.stats.orders;
        document.getElementById('total-couriers').textContent = this.stats.couriers;
        document.getElementById('pending-orders').textContent = this.stats.pending_orders;
    }

    displayOrders(orders) {
        const tbody = document.getElementById('orders-table-body');
        const emptyState = document.getElementById('orders-empty');
        
        if (orders.length === 0) {
            tbody.innerHTML = '';
            emptyState.classList.add('show');
            return;
        }
        
        emptyState.classList.remove('show');
        
        tbody.innerHTML = orders.map(order => `
            <tr>
                <td>#${order.id}</td>
                <td>${order.customer_name}</td>
                <td>${order.customer_phone}</td>
                <td>${order.delivery_address}</td>
                <td>${order.total_amount} ريال</td>
                <td><span class="status ${order.status}">${this.getStatusText(order.status)}</span></td>
                <td>${order.courier_name || 'غير محدد'}</td>
                <td>${new Date(order.created_at).toLocaleDateString('ar-SA')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" onclick="adminDashboard.viewOrderDetails(${order.id})">
                            <i class="fas fa-eye"></i> عرض
                        </button>
                        <button class="action-btn edit" onclick="adminDashboard.editOrderStatus(${order.id})">
                            <i class="fas fa-edit"></i> تحديث
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    displayCustomers(customers) {
        const tbody = document.getElementById('customers-table-body');
        const emptyState = document.getElementById('customers-empty');
        
        if (customers.length === 0) {
            tbody.innerHTML = '';
            emptyState.classList.add('show');
            return;
        }
        
        emptyState.classList.remove('show');
        
        tbody.innerHTML = customers.map(customer => `
            <tr>
                <td>${customer.id}</td>
                <td>${customer.name}</td>
                <td>${customer.email}</td>
                <td>${customer.phone}</td>
                <td>${customer.address}</td>
                <td>${new Date(customer.created_at).toLocaleDateString('ar-SA')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" onclick="adminDashboard.viewCustomerOrders(${customer.id})">
                            <i class="fas fa-shopping-bag"></i> الطلبات
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    displayCouriers(couriers) {
        const tbody = document.getElementById('couriers-table-body');
        const emptyState = document.getElementById('couriers-empty');
        
        if (couriers.length === 0) {
            tbody.innerHTML = '';
            emptyState.classList.add('show');
            return;
        }
        
        emptyState.classList.remove('show');
        
        tbody.innerHTML = couriers.map(courier => `
            <tr>
                <td>${courier.id}</td>
                <td>${courier.name}</td>
                <td>${courier.phone}</td>
                <td>${courier.vehicle_type}</td>
                <td><span class="status ${courier.status}">${this.getStatusText(courier.status)}</span></td>
                <td>${new Date(courier.created_at).toLocaleDateString('ar-SA')}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit" onclick="adminDashboard.editCourierStatus(${courier.id})">
                            <i class="fas fa-edit"></i> تحديث
                        </button>
                        <button class="action-btn delete" onclick="adminDashboard.deleteCourier(${courier.id})">
                            <i class="fas fa-trash"></i> حذف
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    getStatusText(status) {
        const statusTexts = {
            'pending': 'في الانتظار',
            'processing': 'قيد المعالجة',
            'out_for_delivery': 'في الطريق',
            'delivered': 'تم التسليم',
            'cancelled': 'ملغي',
            'available': 'متاح',
            'busy': 'مشغول',
            'offline': 'غير متصل'
        };
        return statusTexts[status] || status;
    }

    showTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Remove active class from all buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Show selected tab
        document.getElementById(`${tabName}-tab`).classList.add('active');
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        this.currentTab = tabName;
    }

    showModal(modalId) {
        document.getElementById(modalId).classList.add('show');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('show');
        // Clear form data
        const form = document.querySelector(`#${modalId} form`);
        if (form) {
            form.reset();
        }
        // Hide error messages
        const errorDiv = document.querySelector(`#${modalId} .error-message`);
        if (errorDiv) {
            errorDiv.classList.remove('show');
        }
    }

    showLoginModal() {
        this.showModal('admin-login-modal');
    }

    showAddCourierModal() {
        this.showModal('courier-modal');
    }

    async handleCourierSubmit() {
        const formData = new FormData(document.getElementById('courier-form'));
        const courierData = {
            name: formData.get('name'),
            phone: formData.get('phone'),
            vehicle_type: formData.get('vehicle_type')
        };

        try {
            const response = await fetch('/api/delivery-persons', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(courierData)
            });

            const data = await response.json();

            if (data.success) {
                this.closeModal('courier-modal');
                await this.loadCouriers();
                await this.loadDashboardData();
                this.showNotification('تم إضافة الموصل بنجاح', 'success');
            } else {
                this.showNotification(data.message || 'خطأ في إضافة الموصل', 'error');
            }
        } catch (error) {
            console.error('Error adding courier:', error);
            this.showNotification('حدث خطأ في الاتصال', 'error');
        }
    }

    async viewOrderDetails(orderId) {
        try {
            const response = await fetch(`/api/orders/${orderId}`);
            const data = await response.json();
            
            if (data.success) {
                this.displayOrderDetails(data.order);
                this.showModal('order-details-modal');
            }
        } catch (error) {
            console.error('Error loading order details:', error);
            this.showNotification('خطأ في تحميل تفاصيل الطلب', 'error');
        }
    }

    displayOrderDetails(order) {
        document.getElementById('order-details-content').innerHTML = `
            <div class="order-details-container">
                <div class="order-info">
                    <h3>معلومات الطلب</h3>
                    <p><strong>رقم الطلب:</strong> #${order.id}</p>
                    <p><strong>التاريخ:</strong> ${new Date(order.created_at).toLocaleDateString('ar-SA')}</p>
                    <p><strong>الحالة:</strong> <span class="status ${order.status}">${this.getStatusText(order.status)}</span></p>
                    <p><strong>المبلغ الإجمالي:</strong> ${order.total_amount} ريال</p>
                </div>
                
                <div class="customer-info">
                    <h3>معلومات العميل</h3>
                    <p><strong>الاسم:</strong> ${order.customer_name}</p>
                    <p><strong>الهاتف:</strong> ${order.customer_phone}</p>
                    <p><strong>العنوان:</strong> ${order.delivery_address}</p>
                </div>
                
                <div class="delivery-info">
                    <h3>معلومات التوصيل</h3>
                    <p><strong>الموصل:</strong> ${order.courier_name || 'غير محدد'}</p>
                    <p><strong>وقت التوصيل المتوقع:</strong> ${order.delivery_time || 'غير محدد'}</p>
                </div>
                
                <div class="order-actions">
                    <h3>تحديث حالة الطلب</h3>
                    <div class="status-buttons">
                        <button class="status-btn" data-status="pending" onclick="adminDashboard.updateOrderStatus(${order.id}, 'pending')">في الانتظار</button>
                        <button class="status-btn" data-status="processing" onclick="adminDashboard.updateOrderStatus(${order.id}, 'processing')">قيد المعالجة</button>
                        <button class="status-btn" data-status="out_for_delivery" onclick="adminDashboard.updateOrderStatus(${order.id}, 'out_for_delivery')">في الطريق</button>
                        <button class="status-btn" data-status="delivered" onclick="adminDashboard.updateOrderStatus(${order.id}, 'delivered')">تم التسليم</button>
                        <button class="status-btn" data-status="cancelled" onclick="adminDashboard.updateOrderStatus(${order.id}, 'cancelled')">ملغي</button>
                    </div>
                </div>
            </div>
        `;
    }

    async updateOrderStatus(orderId, status) {
        try {
            const response = await fetch(`/api/orders/${orderId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });

            const data = await response.json();

            if (data.success) {
                this.closeModal('order-details-modal');
                await this.loadOrders();
                await this.loadDashboardData();
                this.showNotification('تم تحديث حالة الطلب بنجاح', 'success');
            } else {
                this.showNotification(data.message || 'خطأ في تحديث حالة الطلب', 'error');
            }
        } catch (error) {
            console.error('Error updating order status:', error);
            this.showNotification('حدث خطأ في الاتصال', 'error');
        }
    }

    async editCourierStatus(courierId) {
        const newStatus = prompt('أدخل الحالة الجديدة (available, busy, offline):');
        if (!newStatus) return;

        try {
            const response = await fetch(`/api/delivery-persons/${courierId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: newStatus })
            });

            const data = await response.json();

            if (data.success) {
                await this.loadCouriers();
                this.showNotification('تم تحديث حالة الموصل بنجاح', 'success');
            } else {
                this.showNotification(data.message || 'خطأ في تحديث حالة الموصل', 'error');
            }
        } catch (error) {
            console.error('Error updating courier status:', error);
            this.showNotification('حدث خطأ في الاتصال', 'error');
        }
    }

    async deleteCourier(courierId) {
        if (!confirm('هل أنت متأكد من حذف هذا الموصل؟')) return;

        try {
            const response = await fetch(`/api/delivery-persons/${courierId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                await this.loadCouriers();
                await this.loadDashboardData();
                this.showNotification('تم حذف الموصل بنجاح', 'success');
            } else {
                this.showNotification(data.message || 'خطأ في حذف الموصل', 'error');
            }
        } catch (error) {
            console.error('Error deleting courier:', error);
            this.showNotification('حدث خطأ في الاتصال', 'error');
        }
    }

    filterOrders(searchTerm) {
        const filteredOrders = this.orders.filter(order => 
            order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.customer_phone.includes(searchTerm) ||
            order.id.toString().includes(searchTerm)
        );
        this.displayOrders(filteredOrders);
    }

    filterCustomers(searchTerm) {
        const filteredCustomers = this.customers.filter(customer => 
            customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.phone.includes(searchTerm)
        );
        this.displayCustomers(filteredCustomers);
    }

    filterCouriers(searchTerm) {
        const filteredCouriers = this.couriers.filter(courier => 
            courier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            courier.phone.includes(searchTerm)
        );
        this.displayCouriers(filteredCouriers);
    }

    filterOrdersByStatus(status) {
        if (status === 'all') {
            this.displayOrders(this.orders);
        } else {
            const filteredOrders = this.orders.filter(order => order.status === status);
            this.displayOrders(filteredOrders);
        }
    }

    filterCouriersByStatus(status) {
        if (status === 'all') {
            this.displayCouriers(this.couriers);
        } else {
            const filteredCouriers = this.couriers.filter(courier => courier.status === status);
            this.displayCouriers(filteredCouriers);
        }
    }

    showLoading() {
        document.querySelectorAll('.loading-spinner').forEach(spinner => {
            spinner.classList.add('show');
        });
    }

    hideLoading() {
        document.querySelectorAll('.loading-spinner').forEach(spinner => {
            spinner.classList.remove('show');
        });
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="notification-icon fas ${
                    type === 'success' ? 'fa-check-circle' :
                    type === 'error' ? 'fa-exclamation-circle' :
                    'fa-info-circle'
                }"></i>
                <p class="notification-message">${message}</p>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Initialize dashboard when page loads
let adminDashboard;
document.addEventListener('DOMContentLoaded', () => {
    adminDashboard = new AdminDashboard();
});