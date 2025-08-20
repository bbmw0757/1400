// Services Page JavaScript
class ServicesPage {
    constructor() {
        this.init();
    }

    init() {
        this.setupMobileMenu();
        this.setupServiceCards();
        this.setupAnimations();
        this.setupServiceButtons();
        // Pricing calculator removed as requested
        this.setupScrollEffects();
        this.setupFilterSystem();
    }

    setupMobileMenu() {
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        if (hamburger && navMenu) {
            hamburger.addEventListener('click', () => {
                hamburger.classList.toggle('active');
                navMenu.classList.toggle('active');
            });

            // Close menu when clicking on a link
            document.querySelectorAll('.nav-link').forEach(link => {
                link.addEventListener('click', () => {
                    hamburger.classList.remove('active');
                    navMenu.classList.remove('active');
                });
            });
        }
    }

    setupServiceCards() {
        const serviceCards = document.querySelectorAll('.service-card');
        
        serviceCards.forEach(card => {
            // Add hover effects
            card.addEventListener('mouseenter', () => {
                this.animateServiceCard(card, 'enter');
            });
            
            card.addEventListener('mouseleave', () => {
                this.animateServiceCard(card, 'leave');
            });

            // Add click ripple effect
            card.addEventListener('click', (e) => {
                this.createRippleEffect(e, card);
            });
        });
    }

    animateServiceCard(card, action) {
        const icon = card.querySelector('.service-icon');
        const features = card.querySelectorAll('.feature');
        
        if (action === 'enter') {
            icon.style.transform = 'scale(1.1) rotate(5deg)';
            features.forEach((feature, index) => {
                setTimeout(() => {
                    feature.style.transform = 'translateX(10px)';
                    feature.style.color = '#667eea';
                }, index * 100);
            });
        } else {
            icon.style.transform = 'scale(1) rotate(0deg)';
            features.forEach(feature => {
                feature.style.transform = 'translateX(0)';
                feature.style.color = '#555';
            });
        }
    }

    createRippleEffect(e, element) {
        const ripple = document.createElement('div');
        const rect = element.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(102, 126, 234, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple 0.6s ease-out;
            pointer-events: none;
            z-index: 1;
        `;
        
        element.style.position = 'relative';
        element.style.overflow = 'hidden';
        element.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    }

    setupAnimations() {
        // Intersection Observer for scroll animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                }
            });
        }, observerOptions);

        // Observe elements for animation
        const animateElements = document.querySelectorAll(
            '.service-card, .coverage-card, .step, .stat'
        );
        
        animateElements.forEach(el => {
            observer.observe(el);
        });

        // Counter animation for stats
        this.animateCounters();
    }

    animateCounters() {
        const counters = document.querySelectorAll('.stat-number');
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.startCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        });

        counters.forEach(counter => {
            observer.observe(counter);
        });
    }

    startCounter(element) {
        const target = parseInt(element.textContent.replace(/\D/g, ''));
        const duration = 2000;
        const step = target / (duration / 16);
        let current = 0;
        
        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            
            const suffix = element.textContent.includes('+') ? '+' : '';
            element.textContent = Math.floor(current) + suffix;
        }, 16);
    }

    setupServiceButtons() {
        const serviceButtons = document.querySelectorAll('.service-btn');
        
        serviceButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                const serviceCard = button.closest('.service-card');
                const serviceTitle = serviceCard.querySelector('.service-title').textContent;
                
                this.handleServiceOrder(serviceTitle, button);
            });
        });
    }

    handleServiceOrder(serviceTitle, button) {
        // Show loading state
        const originalText = button.textContent;
        button.textContent = 'جاري التحميل...';
        button.disabled = true;
        
        // Simulate order process
        setTimeout(() => {
            // Show success message
            this.showOrderModal(serviceTitle);
            
            // Reset button
            button.textContent = originalText;
            button.disabled = false;
        }, 1500);
    }

    showOrderModal(serviceTitle) {
        // Create modal
        const modal = document.createElement('div');
        modal.className = 'order-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <i class="fas fa-check-circle"></i>
                    <h3>تم إرسال الطلب بنجاح!</h3>
                </div>
                <div class="modal-body">
                    <p>تم إرسال طلبك لخدمة <strong>${serviceTitle}</strong></p>
                    <p>سيتم التواصل معك خلال دقائق قليلة</p>
                </div>
                <div class="modal-footer">
                    <button class="modal-btn primary" onclick="this.closest('.order-modal').remove()">
                        حسناً
                    </button>
                    <button class="modal-btn secondary" onclick="window.location.href='index.html#chat'">
                        متابعة الطلب
                    </button>
                </div>
            </div>
        `;
        
        // Add modal styles
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            animation: fadeIn 0.3s ease;
        `;
        
        document.body.appendChild(modal);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (modal.parentNode) {
                modal.remove();
            }
        }, 5000);
    }

    // Pricing calculator methods removed as requested

    setupScrollEffects() {
        // Navbar scroll effect
        window.addEventListener('scroll', () => {
            const header = document.querySelector('.header');
            if (window.scrollY > 100) {
                header.style.background = 'rgba(255, 255, 255, 0.98)';
                header.style.boxShadow = '0 2px 30px rgba(0, 0, 0, 0.15)';
            } else {
                header.style.background = 'rgba(255, 255, 255, 0.95)';
                header.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
            }
        });

        // Smooth scrolling for anchor links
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
    }

    setupFilterSystem() {
        // Create filter buttons
        this.createServiceFilter();
    }

    createServiceFilter() {
        const servicesSection = document.querySelector('.services-section .container');
        const sectionHeader = servicesSection.querySelector('.section-header');
        
        const filterContainer = document.createElement('div');
        filterContainer.className = 'service-filter';
        filterContainer.innerHTML = `
            <div class="filter-buttons">
                <button class="filter-btn active" data-filter="all">جميع الخدمات</button>
                <button class="filter-btn" data-filter="food">طعام</button>
                <button class="filter-btn" data-filter="shopping">تسوق</button>
                <button class="filter-btn" data-filter="medicine">أدوية</button>
                <button class="filter-btn" data-filter="gifts">هدايا</button>
                <button class="filter-btn" data-filter="express">سريع</button>
                <button class="filter-btn" data-filter="documents">وثائق</button>
            </div>
        `;
        
        sectionHeader.appendChild(filterContainer);
        
        // Add filter functionality
        const filterButtons = filterContainer.querySelectorAll('.filter-btn');
        const serviceCards = document.querySelectorAll('.service-card');
        
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                const filter = button.dataset.filter;
                
                // Update active button
                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                
                // Filter cards
                serviceCards.forEach(card => {
                    if (filter === 'all' || card.dataset.category === filter) {
                        card.style.display = 'block';
                        card.style.animation = 'fadeInUp 0.5s ease';
                    } else {
                        card.style.display = 'none';
                    }
                });
            });
        });
    }
}

// Add CSS for new elements
const additionalStyles = `
<style>
.order-modal .modal-content {
    background: white;
    border-radius: 15px;
    padding: 2rem;
    max-width: 400px;
    width: 90%;
    text-align: center;
    animation: slideInUp 0.3s ease;
}

.modal-header i {
    font-size: 3rem;
    color: #4CAF50;
    margin-bottom: 1rem;
}

.modal-header h3 {
    color: #333;
    margin-bottom: 1rem;
}

.modal-body {
    margin-bottom: 2rem;
    color: #666;
}

.modal-footer {
    display: flex;
    gap: 1rem;
    justify-content: center;
}

.modal-btn {
    padding: 0.8rem 1.5rem;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.3s ease;
}

.modal-btn.primary {
    background: #667eea;
    color: white;
}

.modal-btn.secondary {
    background: #f0f0f0;
    color: #333;
}

.modal-btn:hover {
    transform: translateY(-2px);
}

/* Calculator styles removed */

.service-filter {
    margin-top: 2rem;
}

.filter-buttons {
    display: flex;
    justify-content: center;
    gap: 1rem;
    flex-wrap: wrap;
}

.filter-btn {
    padding: 0.5rem 1rem;
    border: 2px solid #667eea;
    background: transparent;
    color: #667eea;
    border-radius: 25px;
    cursor: pointer;
    transition: all 0.3s ease;
    font-weight: 500;
}

.filter-btn.active,
.filter-btn:hover {
    background: #667eea;
    color: white;
}

.animate-in {
    animation: fadeInUp 0.6s ease;
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

@keyframes slideInUp {
    from {
        opacity: 0;
        transform: translateY(30px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@keyframes ripple {
    to {
        transform: scale(4);
        opacity: 0;
    }
}

@media (max-width: 768px) {
    .filter-buttons {
        gap: 0.5rem;
    }

    .filter-btn {
        padding: 0.4rem 0.8rem;
        font-size: 0.9rem;
    }

    .modal-footer {
        flex-direction: column;
    }
}
</style>
`;

// Add styles to head
document.head.insertAdjacentHTML('beforeend', additionalStyles);

// Initialize services page
let servicesPage;
document.addEventListener('DOMContentLoaded', () => {
    servicesPage = new ServicesPage();
});

// Export for global access
window.servicesPage = servicesPage;