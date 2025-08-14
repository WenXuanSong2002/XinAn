class AuthService {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('users')) || {};
        this.currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
        this.sessionTimeout = null;
    }

    // 注册新用户
    async register(username, email, password) {
        if (this.users[username]) {
            throw new Error('用户名已被注册，请选择其他用户名');
        }

        // 密码加密（实际应用中应该在服务器端进行）
        const hashedPassword = await this.hashPassword(password);
        
        this.users[username] = {
            email,
            password: hashedPassword,
            createdAt: new Date().toISOString(),
            lastLogin: null
        };
        
        localStorage.setItem('users', JSON.stringify(this.users));
        return true;
    }

    // 用户登录
    async login(username, password, rememberMe = false) {
        const user = this.users[username];
        if (!user) {
            throw new Error('用户名或密码不正确，请重试');
        }

        // 验证密码
        const isValid = await this.verifyPassword(password, user.password);
        if (!isValid) {
            throw new Error('用户名或密码错误');
        }

        // 更新登录信息
        user.lastLogin = new Date().toISOString();
        this.currentUser = {
            username,
            email: user.email,
            lastLogin: user.lastLogin
        };

        // 添加登录历史
        if (!user.loginHistory) {
            user.loginHistory = [];
        }
        user.loginHistory.unshift({
            time: new Date().toISOString(),
            ip: await this.getClientIP(),
            userAgent: navigator.userAgent
        });
        // 只保留最近10次登录记录
        user.loginHistory = user.loginHistory.slice(0, 10);
        
        // 保存登录状态
        localStorage.setItem('users', JSON.stringify(this.users));
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        
        if (rememberMe) {
            localStorage.setItem('authToken', this.generateToken());
        } else {
            sessionStorage.setItem('authToken', this.generateToken());
        }

        // 设置会话超时
        this.setupSessionTimeout();
        
        return this.currentUser;
    }

    // 注销
    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        sessionStorage.removeItem('authToken');
        clearTimeout(this.sessionTimeout);
        window.location.href = 'login.html';
    }

    // 检查登录状态
    checkAuth() {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        if (!token || !this.currentUser) {
            this.logout();
            return false;
        }
        this.setupSessionTimeout();
        return true;
    }

    // 设置会话超时
    setupSessionTimeout() {
        clearTimeout(this.sessionTimeout);
        this.sessionTimeout = setTimeout(() => {
            this.logout();
        }, 30 * 60 * 1000); // 30分钟超时
    }

    // 密码加密（示例实现，实际应用中应该使用更安全的方法）
    async hashPassword(password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hash = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hash))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }

    // 验证密码
    async verifyPassword(password, hashedPassword) {
        const hash = await this.hashPassword(password);
        return hash === hashedPassword;
    }

    // 生成认证令牌
    generateToken() {
        return Math.random().toString(36).substring(2) + Date.now().toString(36);
    }

    // 获取用户配置
    getUserSettings() {
        const user = this.users[this.currentUser.username];
        return user.settings || {};
    }

    // 保存用户配置
    saveUserSettings(settings) {
        const user = this.users[this.currentUser.username];
        user.settings = { ...user.settings, ...settings };
        localStorage.setItem('users', JSON.stringify(this.users));
    }

    // 更新用户信息
    async updateUserInfo(data) {
        const user = this.users[this.currentUser.username];
        if (data.email) {
            user.email = data.email;
        }
        if (data.password) {
            user.password = await this.hashPassword(data.password);
        }
        this.currentUser = {
            ...this.currentUser,
            email: user.email
        };
        localStorage.setItem('users', JSON.stringify(this.users));
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
    }

    // 获取登录历史
    getLoginHistory() {
        const user = this.users[this.currentUser.username];
        return user.loginHistory || [];
    }

    // 获取客户端IP（示例实现）
    async getClientIP() {
        try {
            const response = await fetch('https://api.ipify.org?format=json');
            const data = await response.json();
            return data.ip;
        } catch (error) {
            return 'unknown';
        }
    }

    // 密码强度检查
    checkPasswordStrength(password) {
        let strength = 0;
        const checks = {
            length: password.length >= 8,
            hasUpperCase: /[A-Z]/.test(password),
            hasLowerCase: /[a-z]/.test(password),
            hasNumbers: /\d/.test(password),
            hasSpecialChars: /[!@#$%^&*(),.?":{}|<>]/.test(password)
        };

        strength += checks.length ? 1 : 0;
        strength += (checks.hasUpperCase && checks.hasLowerCase) ? 1 : 0;
        strength += checks.hasNumbers ? 1 : 0;
        strength += checks.hasSpecialChars ? 1 : 0;

        return {
            score: strength,
            checks,
            isStrong: strength >= 3,
            message: strength < 3 ? '为了保护您的数据安全，请使用更强的密码' : '密码强度良好'
        };
    }

    // 会话活动检查
    checkSessionActivity() {
        const lastActivity = parseInt(sessionStorage.getItem('lastActivity')) || Date.now();
        const currentTime = Date.now();
        const inactiveTime = currentTime - lastActivity;
        
        if (inactiveTime > 30 * 60 * 1000) { // 30分钟无活动
            this.logout();
            return false;
        }
        
        sessionStorage.setItem('lastActivity', currentTime.toString());
        return true;
    }
}

// 初始化认证服务
const authService = new AuthService();

// 页面加载完成后的处理
document.addEventListener('DOMContentLoaded', function() {
    // 登录表单处理
    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;
        const errorDiv = document.getElementById('loginError');
        
        try {
            await authService.login(username, password, rememberMe);
            window.location.href = 'index.html';
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.style.display = 'block';
        }
    });

    // 注册表单处理
    const registerForm = document.getElementById('registerForm');
    registerForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('newUsername').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const errorDiv = document.getElementById('registerError');
        
        if (password !== confirmPassword) {
            errorDiv.textContent = '两次输入的密码不一致';
            errorDiv.style.display = 'block';
            return;
        }
        
        try {
            await authService.register(username, email, password);
            document.getElementById('registerDialog').style.display = 'none';
            alert('注册成功，请登录');
        } catch (error) {
            errorDiv.textContent = error.message;
            errorDiv.style.display = 'block';
        }
    });

    // 显示/隐藏密码
    const togglePassword = document.querySelector('.toggle-password');
    togglePassword.addEventListener('click', function() {
        const passwordInput = document.getElementById('password');
        const type = passwordInput.getAttribute('type');
        passwordInput.setAttribute('type', type === 'password' ? 'text' : 'password');
        this.querySelector('i').className = `fas fa-eye${type === 'password' ? '' : '-slash'}`;
    });

    // 注册对话框控制
    document.getElementById('showRegister').addEventListener('click', function(e) {
        e.preventDefault();
        document.getElementById('registerDialog').style.display = 'block';
    });

    document.getElementById('cancelRegister').addEventListener('click', function() {
        document.getElementById('registerDialog').style.display = 'none';
    });
}); 