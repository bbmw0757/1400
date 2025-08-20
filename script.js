// DOM Elements
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const orderText = document.getElementById('orderText');
const customerName = document.getElementById('customerName');
const customerPhone = document.getElementById('customerPhone');
const customerAddress = document.getElementById('customerAddress');
const submitButton = document.getElementById('submitOrder');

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

// Order System
class OrderSystem {
    constructor() {
        this.orders = [];
        this.init();
    }

    init() {
        if (submitButton) {
            submitButton.addEventListener('click', () => this.submitOrder());
        }
    }

    async submitOrder() {
        const orderData = {
            order_details: orderText ? orderText.value.trim() : '',
            customer_name: customerName ? customerName.value.trim() : '',
            customer_phone: customerPhone ? customerPhone.value.trim() : '',
            customer_address: customerAddress ? customerAddress.value.trim() : ''
        };
        
        if (this.validateOrder(orderData)) {
            showLoading(submitButton);
            try {
                await this.saveOrder(orderData);
                this.showSuccess();
                this.clearForm();
            } catch (error) {
                this.showError('حدث خطأ في إرسال الطلب. يرجى المحاولة مرة أخرى.');
            } finally {
                this.hideLoading(submitButton);
            }
        }
    }

    validateOrder(orderData) {
        if (!orderData.order_details) {
            alert('يرجى كتابة تفاصيل الطلب');
            return false;
        }
        if (!orderData.customer_name) {
            alert('يرجى إدخال الاسم');
            return false;
        }
        if (!orderData.customer_phone) {
            alert('يرجى إدخال رقم الهاتف');
            return false;
        }
        if (!orderData.customer_address) {
            alert('يرجى إدخال العنوان');
            return false;
        }
        return true;
    }

    async saveOrder(orderData) {
        const response = await fetch(`${API_BASE_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'فشل في إرسال الطلب');
        }

        return await response.json();
    }

    showSuccess() {
        const successDiv = document.createElement('div');
        successDiv.className = 'order-success show';
        successDiv.innerHTML = 'تم إرسال طلبك بنجاح! سيتم التواصل معك قريباً.';
        
        submitButton.parentNode.appendChild(successDiv);
        
        setTimeout(() => {
            successDiv.remove();
        }, 5000);
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'order-error show';
        errorDiv.innerHTML = message;
        errorDiv.style.cssText = `
            background: #ff4757;
            color: white;
            padding: 15px;
            border-radius: 8px;
            margin: 10px 0;
            text-align: center;
            animation: slideIn 0.3s ease;
        `;
        
        submitButton.parentNode.appendChild(errorDiv);
        
        setTimeout(() => {
            errorDiv.remove();
        }, 5000);
    }

    hideLoading(element) {
        element.disabled = false;
        element.innerHTML = element.getAttribute('data-original-text') || 'إرسال الطلب';
        element.classList.remove('loading');
    }

    clearForm() {
        if (orderText) orderText.value = '';
        if (customerName) customerName.value = '';
        if (customerPhone) customerPhone.value = '';
        if (customerAddress) customerAddress.value = '';
    }
}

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

// Intersection Observer for Animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe elements for animation
document.querySelectorAll('.service-card, .feature').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'all 0.6s ease';
    observer.observe(el);
});

// Initialize Order System
const orderSystem = new OrderSystem();

// Add some interactive effects
document.addEventListener('DOMContentLoaded', () => {
    // Add hover effect to service cards
    document.querySelectorAll('.service-card').forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-10px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0) scale(1)';
        });
    });
    
    // Add click effect to buttons
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Create ripple effect
            const ripple = document.createElement('span');
            const rect = btn.getBoundingClientRect();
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
            
            btn.style.position = 'relative';
            btn.style.overflow = 'hidden';
            btn.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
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

// Add loading states
function showLoading(element) {
    const originalText = element.textContent;
    element.textContent = '';
    element.innerHTML = '<span class="loading"></span>';
    element.disabled = true;
    
    return () => {
        element.textContent = originalText;
        element.disabled = false;
    };
}

// Form validation helper
function validateInput(input, rules) {
    const value = input.value.trim();
    const errors = [];
    
    if (rules.required && !value) {
        errors.push('هذا الحقل مطلوب');
    }
    
    if (rules.minLength && value.length < rules.minLength) {
        errors.push(`يجب أن يكون النص ${rules.minLength} أحرف على الأقل`);
    }
    
    if (rules.email && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors.push('يرجى إدخال بريد إلكتروني صحيح');
    }
    
    return errors;
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ChatSystem, showLoading, validateInput };
}