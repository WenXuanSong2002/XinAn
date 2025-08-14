document.addEventListener('DOMContentLoaded', function() {
    // 获取返回按钮元素
    const backButton = document.querySelector('.back-btn');
    if (backButton) {
        // 为返回按钮添加点击事件监听器
        backButton.addEventListener('click', function() {
            // 调用 window.history.back() 方法返回上一个页面
            window.history.back();
        });
    }

    // 侧边栏切换逻辑
    const sidebarItems = document.querySelectorAll('.sidebar-item');
    const sections = document.querySelectorAll('.settings-section');

    sidebarItems.forEach(item => {
        item.addEventListener('click', () => {
            // 移除所有active类
            sidebarItems.forEach(i => i.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            // 添加active类到当前项
            item.classList.add('active');
            const sectionId = item.dataset.section;
            document.getElementById(sectionId)?.classList.add('active');
        });
    });

    // 保存更改提示
    let hasUnsavedChanges = false;

    function setUnsavedChanges() {
        hasUnsavedChanges = true;
    }

    // 监听所有输入变化
    document.querySelectorAll('input, select').forEach(element => {
        element.addEventListener('change', setUnsavedChanges);
    });

    // 顶部保存按钮点击事件
    document.querySelector('.save-btn').addEventListener('click', () => {
        hasUnsavedChanges = false;
        showNotification('保存成功');
    });

    // 底部保存更改按钮点击事件
    document.getElementById('save-changes-btn').addEventListener('click', () => {
        hasUnsavedChanges = false;
        showNotification('保存成功');
    });

    // 通知提示函数
    function showNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }


    // 添加文件浏览功能
    const browseBtn = document.querySelector('.browse-btn');
    const pathInput = document.querySelector('.path-input input');
    const directoryInput = document.createElement('input');
    directoryInput.type = 'file';
    directoryInput.webkitdirectory = true;
    directoryInput.style.display = 'none';

    browseBtn.addEventListener('click', () => {
        directoryInput.click();
    });

    directoryInput.addEventListener('change', () => {
        const selectedDirectory = directoryInput.files[0];
        if (selectedDirectory) {
            const path = selectedDirectory.webkitRelativePath.split('/')[0];
            pathInput.value = path;
            setUnsavedChanges();
        }
    });

    document.body.appendChild(directoryInput);

    // 密码管理相关逻辑
    const emailInput = document.querySelector('.recovery-email');
    const phoneInput = document.querySelector('.recovery-phone');
    const passwordStrength = document.querySelector('.password-strength');

    // 邮箱验证
    emailInput?.addEventListener('input', (e) => {
        const email = e.target.value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (email && !emailRegex.test(email)) {
            emailInput.setCustomValidity('请输入有效的邮箱地址');
        } else {
            emailInput.setCustomValidity('');
        }
        setUnsavedChanges();
    });

    // 手机号验证
    phoneInput?.addEventListener('input', (e) => {
        const phone = e.target.value;
        const phoneRegex = /^1[3-9]\d{9}$/;
        if (phone && !phoneRegex.test(phone)) {
            phoneInput.setCustomValidity('请输入有效的手机号码');
        } else {
            phoneInput.setCustomValidity('');
        }
        setUnsavedChanges();
    });

    // 密码强度变更提示
    passwordStrength?.addEventListener('change', (e) => {
        const strength = e.target.value;
        let message = '';
        switch(strength) {
            case 'high':
                message = '已设置为高强度密码要求';
                break;
            case 'medium':
                message = '已设置为中等强度密码要求';
                break;
            case 'low':
                message = '警告：低强度密码可能存在安全风险';
                break;
        }
        showNotification(message);
        setUnsavedChanges();
    });

    // 文件管理相关逻辑
    const sizeInput = document.querySelector('.file-size-limit');
    const sizeRange = document.querySelector('.size-range');
    const backupToggle = document.querySelector('.backup-toggle');
    const backupOptions = document.querySelector('.backup-options');

    // 同步数字输入框和滑块的值
    sizeInput?.addEventListener('input', (e) => {
        const value = e.target.value;
        if (sizeRange) {
            sizeRange.value = value;
        }
        setUnsavedChanges();
    });

    sizeRange?.addEventListener('input', (e) => {
        const value = e.target.value;
        if (sizeInput) {
            sizeInput.value = value;
        }
        setUnsavedChanges();
    });

    // 备份开关控制
    backupToggle?.addEventListener('change', (e) => {
        if (backupOptions) {
            backupOptions.style.display = e.target.checked ? 'block' : 'none';
        }
        if (e.target.checked) {
            showNotification('已开启自动备份功能');
        }
        setUnsavedChanges();
    });

    // 文件类型选择监听
    document.querySelectorAll('.checkbox-item input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const fileType = e.target.value;
            const isChecked = e.target.checked;
            showNotification(`${isChecked ? '已允许' : '已禁止'}加密${getFileTypeName(fileType)}文件`);
            setUnsavedChanges();
        });
    });

    // 获取文件类型中文名称
    function getFileTypeName(type) {
        const typeNames = {
            'documents': '文档',
            'images': '图片',
            'videos': '视频',
            'audio': '音频',
            'archives': '压缩',
            'others': '其他'
        };
        return typeNames[type] || '未知';
    }

    // 界面设置相关逻辑
    const languageSelect = document.querySelector('.language-select');
    const fontSizeRange = document.querySelector('.font-size-range');
    const fontSizeValue = document.querySelector('.size-value');
    const fontSizePreview = document.querySelector('.font-size-preview');
    const themeOptions = document.querySelectorAll('input[name="theme"]');

    // 语言切换
    languageSelect?.addEventListener('change', (e) => {
        const language = e.target.value;
        const languageNames = {
            'zh-CN': '简体中文',
            'en': 'English',
            'ja': '日本語',
            'ko': '한국어'
        };
        showNotification(`界面语言已切换为${languageNames[language]}`);
        setUnsavedChanges();
    });

    // 字体大小调整
    fontSizeRange?.addEventListener('input', (e) => {
        const size = e.target.value;
        fontSizeValue.textContent = `${size}px`;
        fontSizePreview.style.fontSize = `${size}px`;
        setUnsavedChanges();
    });

    // 主题切换
    themeOptions.forEach(option => {
        option.addEventListener('change', (e) => {
            const theme = e.target.value;
            const themeNames = {
                'default': '默认蓝',
                'dark': '暗夜黑',
                'green': '森林绿',
                'purple': '梦幻紫'
            };
            document.documentElement.setAttribute('data-theme', theme);
            showNotification(`主题已切换为${themeNames[theme]}`);
            setUnsavedChanges();
        });
    });

    // 添加主题切换的CSS变量
    function updateThemeColors(theme) {
        const themes = {
            'default': {
                primary: '#2c3e50',
                accent: '#3498db',
                success: '#2ecc71'
            },
            'dark': {
                primary: '#1a1a1a',
                accent: '#3498db',
                success: '#2ecc71'
            },
            'green': {
                primary: '#27ae60',
                accent: '#2ecc71',
                success: '#27ae60'
            },
            'purple': {
                primary: '#8e44ad',
                accent: '#9b59b6',
                success: '#2ecc71'
            }
        };

        const colors = themes[theme] || themes.default;
        const root = document.documentElement;
        root.style.setProperty('--primary-color', colors.primary);
        root.style.setProperty('--accent-color', colors.accent);
        root.style.setProperty('--success-color', colors.success);
    }

    // 安全设置相关逻辑
    const authToggle = document.querySelector('.auth-toggle');
    const logToggle = document.querySelector('.log-toggle');
    const logOptions = document.querySelector('.log-options');
    const lockTimeRange = document.querySelector('.lock-time-range');
    const timeValue = document.querySelector('.time-value');

    // 登录验证开关
    authToggle?.addEventListener('change', (e) => {
        const isChecked = e.target.checked;
        const authMethods = document.querySelector('.auth-methods');
        if (authMethods) {
            authMethods.style.display = isChecked ? 'grid' : 'none';
        }
        showNotification(`已${isChecked ? '启用' : '禁用'}登录验证`);
        setUnsavedChanges();
    });

    // 自动锁定时间调整
    lockTimeRange?.addEventListener('input', (e) => {
        const value = e.target.value;
        if (timeValue) {
            timeValue.textContent = value;
        }
        setUnsavedChanges();
    });

    // 安全日志开关
    logToggle?.addEventListener('change', (e) => {
        const isChecked = e.target.checked;
        if (logOptions) {
            logOptions.style.display = isChecked ? 'block' : 'none';
        }
        showNotification(`已${isChecked ? '启用' : '禁用'}安全日志记录`);
        setUnsavedChanges();
    });

    // 日志类型选择
    document.querySelectorAll('.log-types input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const logType = e.target.value;
            const isChecked = e.target.checked;
            const logTypeNames = {
                'login': '登录记录',
                'file': '文件操作',
                'settings': '设置变更'
            };
            showNotification(`已${isChecked ? '启用' : '禁用'}${logTypeNames[logType]}日志`);
            setUnsavedChanges();
        });
    });

    // 日志保留时间变更
    document.querySelector('.retention-select')?.addEventListener('change', (e) => {
        const days = e.target.value;
        showNotification(`日志保留时间已设置为${days}天`);
        setUnsavedChanges();
    });

    // 其他设置相关逻辑
    const autoUpdateToggle = document.querySelector('.auto-update-toggle');
    const checkUpdateBtn = document.querySelector('.check-update-btn');
    const clearCacheBtn = document.querySelector('.clear-cache-btn');
    const cacheSize = document.querySelector('.cache-size');

    // 自动更新开关
    autoUpdateToggle?.addEventListener('change', (e) => {
        const isChecked = e.target.checked;
        showNotification(`已${isChecked ? '开启' : '关闭'}自动更新`);
        setUnsavedChanges();
    });

    // 检查更新按钮
    checkUpdateBtn?.addEventListener('click', async () => {
        checkUpdateBtn.classList.add('checking');
        checkUpdateBtn.disabled = true;

        try {
            // 模拟检查更新过程
            await new Promise(resolve => setTimeout(resolve, 2000));
            showNotification('已是最新版本');
        } catch (error) {
            showNotification('检查更新失败，请稍后重试');
        } finally {
            checkUpdateBtn.classList.remove('checking');
            checkUpdateBtn.disabled = false;
        }
    });

    // 清理缓存按钮
    clearCacheBtn?.addEventListener('click', async () => {
        if (confirm('确定要清理缓存吗？这可能会导致应用短暂变慢。')) {
            clearCacheBtn.disabled = true;
            try {
                // 模拟清理缓存过程
                await new Promise(resolve => setTimeout(resolve, 1500));
                cacheSize.textContent = '0 KB';
                showNotification('缓存清理完成');
            } catch (error) {
                showNotification('缓存清理失败，请稍后重试');
            } finally {
                clearCacheBtn.disabled = false;
            }
        }
    });

    // 关于软件中的按钮点击事件
    document.querySelectorAll('.action-buttons button').forEach(button => {
        button.addEventListener('click', (e) => {
            const action = e.target.closest('button').querySelector('i').className;
            let message = '';

            if (action.includes('book')) {
                message = '正在打开使用文档...';
                // window.open('docs.html', '_blank');
            } else if (action.includes('bug')) {
                message = '正在跳转到问题反馈页面...';
                // window.open('feedback.html', '_blank');
            } else if (action.includes('heart')) {
                message = '感谢您的支持！';
                // window.open('support.html', '_blank');
            }

            showNotification(message);
        });
    });
});