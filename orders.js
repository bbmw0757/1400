// DOM Elements
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const ordersContainer = document.getElementById('ordersContainer');
const emptyState = document.getElementById('emptyState');
const totalOrdersElement = document.getElementById('totalOrders');
const pendingOrdersElement = document.getElementById('pendingOrders');
const filterButtons = document.querySelectorAll('.filter-btn');

// Mobile Navigation Toggle
if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });

    // Close menu when clicking on a link
    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });
}

// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Orders Management Class
class OrdersManager {
    constructor() {
        this.orders = [];
        this.currentFilter = 'all';
        this.init();
    }

    async init() {
        await this.loadOrders();
        this.setupFilters();
        this.renderOrders();
        this.updateStats();
    }

    async loadOrders() {
        try {
            const response = await fetch(`${API_BASE_URL}/orders`);
            if (response.ok) {
                const result = await response.json();
                this.orders = result.data || [];
            } else {
                console.error('فشل في تحميل الطلبات');
                this.orders = [];
            }
        } catch (error) {
            console.error('خطأ في تحميل الطلبات:', error);
            this.orders = [];
        }
    }

    setupFilters() {
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                // Remove active class from all buttons
                filterButtons.forEach(btn => btn.classList.remove('active'));
                // Add active class to clicked button
                button.classList.add('active');
                
                // Set current filter
                this.currentFilter = button.dataset.filter;
                
                // Re-render orders
                this.renderOrders();
            });
        });
    }

    getFilteredOrders() {
        if (this.currentFilter === 'all') {
            return this.orders;
        }
        return this.orders.filter(order => order.status === this.currentFilter);
    }

    renderOrders() {
        const filteredOrders = this.getFilteredOrders();
        
        if (filteredOrders.length === 0) {
            this.showEmptyState();
            return;
        }

        this.hideEmptyState();
        
        ordersContainer.innerHTML = '';
        
        filteredOrders.forEach((order, index) => {
            const orderCard = this.createOrderCard(order, index);
            ordersContainer.appendChild(orderCard);
        });
    }

    createOrderCard(order, index) {
        const orderDiv = document.createElement('div');
        orderDiv.className = 'order-card';
        orderDiv.style.animationDelay = `${index * 0.1}s`;
        
        const orderDate = new Date(order.timestamp);
        const formattedDate = orderDate.toLocaleDateString('ar-LY', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        orderDiv.innerHTML = `
            <div class="order-header">
                <div class="order-id">طلب رقم: #${order.id}</div>
                <div class="order-status ${order.status.replace(' ', '-')}">${order.status}</div>
            </div>
            
            <div class="order-content">
                <div class="order-text">
                    <i class="fas fa-quote-right"></i>
                    ${order.text}
                </div>
                
                <div class="order-details">
                    <div class="detail-item">
                        <i class="fas fa-user"></i>
                        <span>${order.name}</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-phone"></i>
                        <span>${order.phone}</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${order.address}</span>
                    </div>
                </div>
            </div>
            
            <div class="order-footer">
                <div class="order-date">
                    <i class="fas fa-clock"></i>
                    ${formattedDate}
                </div>
                <div class="order-actions">
                    ${this.getOrderActions(order)}
                </div>
            </div>
        `;

        return orderDiv;
    }

    getOrderActions(order) {
        let actions = '';
        
        if (order.status === 'جديد') {
            actions += `
                <button class="btn btn-primary" onclick="ordersManager.updateOrderStatus('${order.id}', 'قيد التنفيذ')">
                    <i class="fas fa-play"></i>
                    بدء التنفيذ
                </button>
            `;
        } else if (order.status === 'قيد التنفيذ') {
            actions += `
                <button class="btn btn-primary" onclick="ordersManager.updateOrderStatus('${order.id}', 'مكتمل')">
                    <i class="fas fa-check"></i>
                    تم التوصيل
                </button>
            `;
        }
        
        actions += `
            <button class="btn btn-secondary" onclick="ordersManager.viewOrderDetails('${order.id}')">
                <i class="fas fa-eye"></i>
                التفاصيل
            </button>
            <button class="btn btn-danger" onclick="ordersManager.deleteOrder('${order.id}')">
                <i class="fas fa-trash"></i>
                حذف
            </button>
        `;
        
        return actions;
    }

    async updateOrderStatus(orderId, newStatus) {
        try {
            const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: newStatus })
            });
            
            if (response.ok) {
                const orderIndex = this.orders.findIndex(order => order.id == orderId);
                if (orderIndex !== -1) {
                    this.orders[orderIndex].status = newStatus;
                }
                this.renderOrders();
                this.updateStats();
                this.showNotification(`تم تحديث حالة الطلب إلى: ${newStatus}`, 'success');
            } else {
                this.showNotification('فشل في تحديث حالة الطلب', 'error');
            }
        } catch (error) {
            console.error('خطأ في تحديث حالة الطلب:', error);
            this.showNotification('خطأ في تحديث حالة الطلب', 'error');
        }
    }

    async deleteOrder(orderId) {
        if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
            try {
                const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    this.orders = this.orders.filter(order => order.id != orderId);
                    this.renderOrders();
                    this.updateStats();
                    this.showNotification('تم حذف الطلب بنجاح', 'success');
                } else {
                    this.showNotification('فشل في حذف الطلب', 'error');
                }
            } catch (error) {
                console.error('خطأ في حذف الطلب:', error);
                this.showNotification('خطأ في حذف الطلب', 'error');
            }
        }
    }

    viewOrderDetails(orderId) {
        const order = this.orders.find(order => order.id == orderId);
        if (order) {
            const orderDate = new Date(order.timestamp);
            const formattedDate = orderDate.toLocaleDateString('ar-LY', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            alert(`تفاصيل الطلب #${order.id}\n\nالطلب: ${order.text}\nالاسم: ${order.name}\nالهاتف: ${order.phone}\nالعنوان: ${order.address}\nالحالة: ${order.status}\nالتاريخ: ${formattedDate}`);
        }
    }

    // saveOrders method removed - using API instead

    updateStats() {
        const totalOrders = this.orders.length;
        const pendingOrders = this.orders.filter(order => 
            order.status === 'جديد' || order.status === 'قيد التنفيذ'
        ).length;

        // Animate counter
        this.animateCounter(totalOrdersElement, totalOrders);
        this.animateCounter(pendingOrdersElement, pendingOrders);
    }

    animateCounter(element, targetValue) {
        const currentValue = parseInt(element.textContent) || 0;
        const increment = targetValue > currentValue ? 1 : -1;
        const duration = 1000; // 1 second
        const steps = Math.abs(targetValue - currentValue);
        const stepDuration = duration / steps;

        if (steps === 0) return;

        let current = currentValue;
        const timer = setInterval(() => {
            current += increment;
            element.textContent = current;
            
            if (current === targetValue) {
                clearInterval(timer);
            }
        }, stepDuration);
    }

    showEmptyState() {
        ordersContainer.style.display = 'none';
        emptyState.style.display = 'block';
    }

    hideEmptyState() {
        ordersContainer.style.display = 'grid';
        emptyState.style.display = 'none';
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background: ${type === 'success' ? '#4caf50' : '#2196f3'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-family: 'Cairo', sans-serif;
            font-weight: 500;
            transform: translateX(100%);
            transition: transform 0.3s ease;
        `;

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 3000);
    }

    // Method to refresh orders (can be called from other pages)
    async refresh() {
        await this.loadOrders();
        this.renderOrders();
        this.updateStats();
    }
}

// Initialize Orders Manager
const ordersManager = new OrdersManager();

// Auto-refresh orders every 30 seconds
setInterval(() => {
    ordersManager.refresh();
}, 30000);

// Smooth Scrolling for Navigation Links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Navbar scroll effect
window.addEventListener('scroll', () => {
    const header = document.querySelector('.header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(255, 255, 255, 0.98)';
        header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.15)';
    } else {
        header.style.background = 'rgba(255, 255, 255, 0.95)';
        header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
    }
});

// Add ripple effect to buttons
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn')) {
        const ripple = document.createElement('span');
        const rect = e.target.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s linear;
            pointer-events: none;
        `;
        
        e.target.style.position = 'relative';
        e.target.style.overflow = 'hidden';
        e.target.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }
});

// Add CSS for ripple animation
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { OrdersManager };
}