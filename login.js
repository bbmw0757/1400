// Login System with Advanced Security Features
class LoginSystem {
    constructor() {
        this.currentTab = 'login';
        this.passwordStrength = 0;
        this.attempts = 0;
        this.maxAttempts = 5;
        this.lockoutTime = 15 * 60 * 1000; // 15 minutes
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupPasswordToggles();
        this.setupPasswordStrength();
        this.setupFormValidation();
        this.checkLockout();
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Form submissions
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            if (this.currentTab === 'login') {
                this.handleLogin();
            } else {
                this.handleRegister();
            }
        });

        // Modal close
        document.getElementById('modalOk').addEventListener('click', () => {
            this.hideModal();
        });

        // Real-time validation
        this.setupRealTimeValidation();
    }

    setupPasswordToggles() {
        document.querySelectorAll('.password-toggle').forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                const input = e.target.closest('.input-wrapper').querySelector('input');
                const icon = e.target.querySelector('i') || e.target;
                
                if (input.type === 'password') {
                    input.type = 'text';
                    icon.className = 'fas fa-eye-slash';
                } else {
                    input.type = 'password';
                    icon.className = 'fas fa-eye';
                }
            });
        });
    }

    setupPasswordStrength() {
        const passwordInput = document.getElementById('registerPassword');
        const strengthIndicator = document.getElementById('passwordStrength');
        
        passwordInput.addEventListener('input', (e) => {
            const password = e.target.value;
            const strength = this.calculatePasswordStrength(password);
            this.updatePasswordStrength(strength);
        });
    }

    calculatePasswordStrength(password) {
        let score = 0;
        let feedback = [];

        // Length check
        if (password.length >= 8) score += 25;
        else feedback.push('8 أحرف على الأقل');

        // Uppercase check
        if (/[A-Z]/.test(password)) score += 25;
        else feedback.push('حرف كبير');

        // Lowercase check
        if (/[a-z]/.test(password)) score += 25;
        else feedback.push('حرف صغير');

        // Number check
        if (/\d/.test(password)) score += 15;
        else feedback.push('رقم');

        // Special character check
        if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 10;
        else feedback.push('رمز خاص');

        return { score, feedback };
    }

    updatePasswordStrength(strength) {
        const strengthIndicator = document.getElementById('passwordStrength');
        const strengthText = strengthIndicator.querySelector('.strength-text');
        
        // Remove existing classes
        strengthIndicator.classList.remove('strength-weak', 'strength-fair', 'strength-good', 'strength-strong');
        
        if (strength.score < 25) {
            strengthIndicator.classList.add('strength-weak');
            strengthText.textContent = 'ضعيفة';
        } else if (strength.score < 50) {
            strengthIndicator.classList.add('strength-fair');
            strengthText.textContent = 'متوسطة';
        } else if (strength.score < 75) {
            strengthIndicator.classList.add('strength-good');
            strengthText.textContent = 'جيدة';
        } else {
            strengthIndicator.classList.add('strength-strong');
            strengthText.textContent = 'قوية';
        }

        this.passwordStrength = strength.score;
    }

    setupFormValidation() {
        // Email validation
        const emailInputs = document.querySelectorAll('input[type="email"]');
        emailInputs.forEach(input => {
            input.addEventListener('blur', () => {
                this.validateEmail(input);
            });
        });

        // Phone validation
        const phoneInput = document.getElementById('registerPhone');
        if (phoneInput) {
            phoneInput.addEventListener('input', (e) => {
                // Format phone number
                let value = e.target.value.replace(/\D/g, '');
                if (value.startsWith('218')) {
                    value = '+' + value;
                } else if (value.startsWith('0')) {
                    value = '+218' + value.substring(1);
                } else if (!value.startsWith('+')) {
                    value = '+218' + value;
                }
                e.target.value = value;
            });

            phoneInput.addEventListener('blur', () => {
                this.validatePhone(phoneInput);
            });
        }

        // Password confirmation
        const confirmPasswordInput = document.getElementById('confirmPassword');
        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('blur', () => {
                this.validatePasswordConfirmation();
            });
        }
    }

    setupRealTimeValidation() {
        const inputs = document.querySelectorAll('input[required]');
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                this.clearError(input);
                if (input.value.trim()) {
                    input.classList.add('input-success');
                    input.classList.remove('input-error');
                }
            });
        });
    }

    switchTab(tab) {
        this.currentTab = tab;
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tab}-tab`).classList.add('active');
        
        // Clear any existing errors
        this.clearAllErrors();
    }

    async handleLogin() {
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        // Check if account is locked
        if (this.isAccountLocked()) {
            this.showError('loginEmail', 'الحساب مقفل مؤقتاً. حاول مرة أخرى لاحقاً.');
            return;
        }

        // Validate inputs
        if (!this.validateLoginForm(email, password)) {
            return;
        }

        this.showLoading();

        try {
            // Simulate API call with security checks
            const result = await this.authenticateUser(email, password);
            
            if (result.success) {
                // Reset attempts on successful login
                this.attempts = 0;
                localStorage.removeItem('lockoutTime');
                
                // Handle remember me
                if (rememberMe) {
                    this.setRememberMe(email);
                }
                
                // Store session
                this.createSession(result.user);
                
                this.hideLoading();
                this.showSuccess('تم تسجيل الدخول بنجاح!');
                
                // Redirect after success
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 2000);
            } else {
                this.handleLoginFailure(result.error);
            }
        } catch (error) {
            this.hideLoading();
            this.showError('loginEmail', 'حدث خطأ في الاتصال. حاول مرة أخرى.');
        }
    }

    async handleRegister() {
        const name = document.getElementById('registerName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const phone = document.getElementById('registerPhone').value.trim();
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const agreeTerms = document.getElementById('agreeTerms').checked;

        // Validate all inputs
        if (!this.validateRegisterForm(name, email, phone, password, confirmPassword, agreeTerms)) {
            return;
        }

        this.showLoading();

        try {
            // Simulate API call
            const result = await this.registerUser({
                name,
                email,
                phone,
                password
            });
            
            if (result.success) {
                this.hideLoading();
                this.showSuccess('تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.');
                
                // Switch to login tab
                setTimeout(() => {
                    this.switchTab('login');
                    document.getElementById('loginEmail').value = email;
                }, 2000);
            } else {
                this.hideLoading();
                this.showError('registerEmail', result.error);
            }
        } catch (error) {
            this.hideLoading();
            this.showError('registerEmail', 'حدث خطأ في الاتصال. حاول مرة أخرى.');
        }
    }

    validateLoginForm(email, password) {
        let isValid = true;

        if (!email) {
            this.showError('loginEmail', 'البريد الإلكتروني مطلوب');
            isValid = false;
        } else if (!this.isValidEmail(email)) {
            this.showError('loginEmail', 'البريد الإلكتروني غير صحيح');
            isValid = false;
        }

        if (!password) {
            this.showError('loginPassword', 'كلمة المرور مطلوبة');
            isValid = false;
        }

        return isValid;
    }

    validateRegisterForm(name, email, phone, password, confirmPassword, agreeTerms) {
        let isValid = true;

        if (!name || name.length < 2) {
            this.showError('registerName', 'الاسم يجب أن يكون حرفين على الأقل');
            isValid = false;
        }

        if (!email) {
            this.showError('registerEmail', 'البريد الإلكتروني مطلوب');
            isValid = false;
        } else if (!this.isValidEmail(email)) {
            this.showError('registerEmail', 'البريد الإلكتروني غير صحيح');
            isValid = false;
        }

        if (!phone) {
            this.showError('registerPhone', 'رقم الهاتف مطلوب');
            isValid = false;
        } else if (!this.isValidLibyanPhone(phone)) {
            this.showError('registerPhone', 'رقم الهاتف غير صحيح');
            isValid = false;
        }

        if (!password) {
            this.showError('registerPassword', 'كلمة المرور مطلوبة');
            isValid = false;
        } else if (this.passwordStrength < 50) {
            this.showError('registerPassword', 'كلمة المرور ضعيفة جداً');
            isValid = false;
        }

        if (password !== confirmPassword) {
            this.showError('confirmPassword', 'كلمات المرور غير متطابقة');
            isValid = false;
        }

        if (!agreeTerms) {
            this.showError('agreeTerms', 'يجب الموافقة على الشروط والأحكام');
            isValid = false;
        }

        return isValid;
    }

    validateEmail(input) {
        const email = input.value.trim();
        if (email && !this.isValidEmail(email)) {
            this.showError(input.id, 'البريد الإلكتروني غير صحيح');
            return false;
        }
        this.clearError(input);
        return true;
    }

    validatePhone(input) {
        const phone = input.value.trim();
        if (phone && !this.isValidLibyanPhone(phone)) {
            this.showError(input.id, 'رقم الهاتف غير صحيح');
            return false;
        }
        this.clearError(input);
        return true;
    }

    validatePasswordConfirmation() {
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        if (confirmPassword && password !== confirmPassword) {
            this.showError('confirmPassword', 'كلمات المرور غير متطابقة');
            return false;
        }
        this.clearError(document.getElementById('confirmPassword'));
        return true;
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    isValidLibyanPhone(phone) {
        // Libyan phone number validation
        const phoneRegex = /^\+218[0-9]{9}$/;
        return phoneRegex.test(phone);
    }

    async authenticateUser(email, password) {
        // Simulate API call with delay
        await this.delay(2000);
        
        // Simulate different scenarios
        const users = [
            { email: 'admin@riyah.ly', password: 'Admin123!', name: 'المدير' },
            { email: 'user@example.com', password: 'User123!', name: 'مستخدم تجريبي' }
        ];
        
        const user = users.find(u => u.email === email && u.password === password);
        
        if (user) {
            return {
                success: true,
                user: {
                    id: Date.now(),
                    name: user.name,
                    email: user.email
                }
            };
        } else {
            return {
                success: false,
                error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
            };
        }
    }

    async registerUser(userData) {
        // Simulate API call with delay
        await this.delay(2500);
        
        // Simulate email already exists check
        if (userData.email === 'admin@riyah.ly') {
            return {
                success: false,
                error: 'البريد الإلكتروني مستخدم بالفعل'
            };
        }
        
        return {
            success: true,
            user: {
                id: Date.now(),
                ...userData
            }
        };
    }

    handleLoginFailure(error) {
        this.attempts++;
        this.hideLoading();
        
        if (this.attempts >= this.maxAttempts) {
            this.lockAccount();
            this.showError('loginEmail', 'تم قفل الحساب مؤقتاً بسبب المحاولات المتكررة');
        } else {
            const remainingAttempts = this.maxAttempts - this.attempts;
            this.showError('loginEmail', `${error}. المحاولات المتبقية: ${remainingAttempts}`);
        }
        
        // Add shake animation
        document.querySelector('.login-card').classList.add('shake');
        setTimeout(() => {
            document.querySelector('.login-card').classList.remove('shake');
        }, 500);
    }

    lockAccount() {
        const lockoutTime = Date.now() + this.lockoutTime;
        localStorage.setItem('lockoutTime', lockoutTime.toString());
    }

    isAccountLocked() {
        const lockoutTime = localStorage.getItem('lockoutTime');
        if (lockoutTime) {
            return Date.now() < parseInt(lockoutTime);
        }
        return false;
    }

    checkLockout() {
        if (this.isAccountLocked()) {
            const lockoutTime = parseInt(localStorage.getItem('lockoutTime'));
            const remainingTime = Math.ceil((lockoutTime - Date.now()) / 1000 / 60);
            this.showError('loginEmail', `الحساب مقفل لمدة ${remainingTime} دقيقة`);
        }
    }

    setRememberMe(email) {
        localStorage.setItem('rememberedEmail', email);
        localStorage.setItem('rememberMe', 'true');
    }

    createSession(user) {
        const session = {
            user,
            timestamp: Date.now(),
            expires: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
        };
        sessionStorage.setItem('userSession', JSON.stringify(session));
    }

    showError(inputId, message) {
        const input = document.getElementById(inputId);
        const errorElement = document.getElementById(inputId + 'Error');
        
        if (input) {
            input.classList.add('input-error');
            input.classList.remove('input-success');
        }
        
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
        }
    }

    clearError(input) {
        const errorElement = document.getElementById(input.id + 'Error');
        
        input.classList.remove('input-error');
        
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.classList.remove('show');
        }
    }

    clearAllErrors() {
        document.querySelectorAll('.error-message').forEach(error => {
            error.textContent = '';
            error.classList.remove('show');
        });
        
        document.querySelectorAll('input').forEach(input => {
            input.classList.remove('input-error', 'input-success');
        });
    }

    showLoading() {
        document.getElementById('loadingOverlay').classList.add('show');
    }

    hideLoading() {
        document.getElementById('loadingOverlay').classList.remove('show');
    }

    showSuccess(message) {
        document.getElementById('successMessage').textContent = message;
        document.getElementById('successModal').classList.add('show');
    }

    hideModal() {
        document.getElementById('successModal').classList.remove('show');
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize login system when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const loginSystem = new LoginSystem();
    
    // Check for remembered email
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    const rememberMe = localStorage.getItem('rememberMe');
    
    if (rememberedEmail && rememberMe === 'true') {
        document.getElementById('loginEmail').value = rememberedEmail;
        document.getElementById('rememberMe').checked = true;
    }
    
    // Add social login handlers
    document.querySelector('.google-btn').addEventListener('click', () => {
        alert('تسجيل الدخول عبر Google سيتم تفعيله قريباً');
    });
    
    document.querySelector('.facebook-btn').addEventListener('click', () => {
        alert('تسجيل الدخول عبر Facebook سيتم تفعيله قريباً');
    });
    
    // Add forgot password handler
    document.querySelector('.forgot-password').addEventListener('click', (e) => {
        e.preventDefault();
        alert('ميزة استعادة كلمة المرور ستتم إضافتها قريباً');
    });
    
    // Add terms link handler
    document.querySelector('.terms-link').addEventListener('click', (e) => {
        e.preventDefault();
        alert('صفحة الشروط والأحكام ستتم إضافتها قريباً');
    });
});

// Security enhancements

// Prevent right-click on sensitive areas
document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.login-card')) {
        e.preventDefault();
    }
});

// Prevent F12 and other developer tools shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'F12' || 
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'C') ||
        (e.ctrlKey && e.key === 'U')) {
        e.preventDefault();
        return false;
    }
});

// Clear sensitive data on page unload
window.addEventListener('beforeunload', () => {
    // Clear password fields
    document.querySelectorAll('input[type="password"]').forEach(input => {
        input.value = '';
    });
});

// Session timeout warning
let sessionWarningShown = false;
setInterval(() => {
    const session = sessionStorage.getItem('userSession');
    if (session && !sessionWarningShown) {
        const sessionData = JSON.parse(session);
        const timeLeft = sessionData.expires - Date.now();
        
        // Show warning 5 minutes before expiry
        if (timeLeft < 5 * 60 * 1000 && timeLeft > 0) {
            sessionWarningShown = true;
            alert('ستنتهي جلستك خلال 5 دقائق. يرجى حفظ عملك.');
        }
    }
}, 60000); // Check every minute