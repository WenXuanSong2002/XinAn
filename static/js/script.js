// 检查用户认证状态
if (!authService.checkAuth()) {
    window.location.href = 'login.html';
}

const cryptoUtils = new CryptoUtils();
let currentFile = null;

// 修改排序状态管理
const sortState = {
    column: 'name',
    direction: 'asc',
    lastColumn: null
};

// 添加文件排序功能
let currentSort = {
    field: 'name',
    direction: 'asc'
};

// 删除功能相关变量
let selectedFiles = new Set();

document.addEventListener('DOMContentLoaded', function() {
    // 更新用户信息显示
    function updateUserInfo() {
        const currentUser = authService.currentUser;
        if (currentUser) {
            document.getElementById('currentUsername').textContent = currentUser.username;
            const lastLogin = new Date(currentUser.lastLogin);
            document.getElementById('lastLogin').textContent = `上次登录: ${lastLogin.toLocaleString()}`;
        }
    }

    // 初始化用户信息
    updateUserInfo();

    // 退出按钮处理
    document.querySelector('.logout-btn').addEventListener('click', () => {
        if (confirm('确定要退出登录吗？')) {
            authService.logout();
        }
    });

    // 定期检查认证状态
    setInterval(() => {
        if (!authService.checkAuth()) {
            window.location.href = 'login.html';
        }
    }, 60000); // 每分钟检查一次

    // 初始化示例文件数据
    const sampleFiles = [
        {
            name: "重要文档.docx",
            type: "Word文档",
            size: "2.5 MB",
            modifiedDate: "2024-03-15 14:30"
        },
        {
            name: "照片.jpg",
            type: "图片",
            size: "1.8 MB",
            modifiedDate: "2024-03-14 09:15"
        }
    ];

    // 渲染文件列表
    function renderFileList(files) {
        const tableBody = document.getElementById('fileTableBody');
        const sortedFiles = sortFiles(files, sortState.column, sortState.direction);
        
        // 添加排序动画
        const existingRows = tableBody.querySelectorAll('.file-row');
        existingRows.forEach(row => row.classList.add('sorting'));
        
        setTimeout(() => {
            tableBody.innerHTML = '';
            
            sortedFiles.forEach(file => {
                const row = document.createElement('tr');
                row.className = 'file-row';
                row.innerHTML = `
                    <td><input type="checkbox" class="file-select" data-file="${file.name}"></td>
                    <td>
                        <i class="file-icon fas ${getFileIcon(file.type)}"></i>
                        ${file.name}
                    </td>
                    <td>${file.type}</td>
                    <td>${file.size}</td>
                    <td>${file.modifiedDate}</td>
                    <td>
                        <button class="icon-btn preview-btn" title="预览">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="icon-btn encrypt-btn" title="加密">
                            <i class="fas fa-lock"></i>
                        </button>
                        <button class="icon-btn decrypt-btn" title="解密">
                            <i class="fas fa-unlock"></i>
                        </button>
                        <button class="icon-btn delete-btn" title="删除">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                `;
                tableBody.appendChild(row);

                // 添加行事件处理
                row.querySelector('.preview-btn').addEventListener('click', () => previewFile(file));
                row.querySelector('.encrypt-btn').addEventListener('click', () => handleFileOperation('encrypt', file));
                row.querySelector('.decrypt-btn').addEventListener('click', () => handleFileOperation('decrypt', file));
                row.querySelector('.delete-btn').addEventListener('click', async function(e) {
                    e.stopPropagation();
                    const row = this.closest('tr');
                    const fileName = row.dataset.file;
                    
                    const confirmed = await showDeleteConfirmDialog(new Set([fileName]));
                    if (confirmed) {
                        await handleDeleteFiles(new Set([fileName]));
                    }
                });
            });
            
            // 移除排序动画
            const newRows = tableBody.querySelectorAll('.file-row');
            newRows.forEach(row => row.classList.remove('sorting'));
        }, 300);

        updateBatchButtons();
    }

    // 初始化渲染
    renderFileList(sampleFiles);

    // 侧边栏导航切换
    const navItems = document.querySelectorAll('.sidebar li');
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            navItems.forEach(i => i.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // 搜索功能
    const searchInput = document.querySelector('.search-box input');
    searchInput.addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        const filteredFiles = sampleFiles.filter(file => 
            file.name.toLowerCase().includes(searchTerm)
        );
        renderFileList(filteredFiles);
    });

    // 文件操作按钮事件
    document.querySelector('.file-actions').addEventListener('click', function(e) {
        if (e.target.closest('.primary-btn')) {
            // 处理打开或保存文件
            console.log('文件操作按钮被点击');
        } else if (e.target.closest('.danger-btn')) {
            if (confirm('确定要删除选中的文件吗？')) {
                console.log('删除文件');
            }
        }
    });

    // 文件上传处理
    const fileUpload = document.getElementById('fileUpload');
    
    // 错误处理函数
    function showError(message, file = null) {
        const errorMessages = document.getElementById('errorMessages');
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        
        let errorContent = message;
        if (file) {
            errorContent += `
                <button class="retry-btn" data-file-name="${file.name}">
                    <i class="fas fa-redo"></i> 重试
                </button>
            `;
        }
        
        errorDiv.innerHTML = `
            <div class="error-content">
                <i class="fas fa-exclamation-circle"></i>
                数据安全卫士提示：${errorContent}
            </div>
            <button class="close-btn">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        // 添加关闭按钮事件
        errorDiv.querySelector('.close-btn').addEventListener('click', () => {
            errorDiv.remove();
        });
        
        // 添加重试按钮事件
        const retryBtn = errorDiv.querySelector('.retry-btn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                errorDiv.remove();
                handleFileUpload(file);
            });
        }
        
        errorMessages.appendChild(errorDiv);
        
        // 5秒后自动消失
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 5000);
    }

    // 文件上传处理函数
    function handleFileUpload(file) {
        try {
            // 文件验证
            const maxFileSize = 50 * 1024 * 1024; // 50MB
            const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf', 'application/msword',
                                'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
            
            // 验证文件大小
            if (file.size > maxFileSize) {
                throw new Error(`文件 ${file.name} 太大。最大允许大小为50MB`);
            }
            
            // 验证文件类型
            if (!allowedTypes.includes(file.type)) {
                throw new Error(`文件 ${file.name} 类型不支持。支持的类型：JPG, PNG, PDF, DOC, DOCX`);
            }
            
            // 创建新的文件对象
            const newFile = {
                name: file.name,
                type: getFileType(file.type),
                size: formatFileSize(file.size),
                modifiedDate: new Date().toLocaleString()
            };
            
            // 模拟上传过程
            simulateFileUpload(file, newFile);
            
        } catch (error) {
            showError(error.message, file);
        }
    }

    // 修改文件上传事件监听
    fileUpload.addEventListener('change', function(e) {
        const files = Array.from(e.target.files);
        files.forEach(handleFileUpload);
        fileUpload.value = ''; // 清除input
    });

    // 修改模拟上传过程，添加错误处理
    function simulateFileUpload(file, newFile) {
        const progressDiv = document.createElement('div');
        progressDiv.className = 'upload-progress';
        progressDiv.innerHTML = `
            <div class="upload-progress-bar" style="width: 0%"></div>
        `;
        
        const fileList = document.querySelector('.file-list');
        fileList.insertBefore(progressDiv, fileList.firstChild);
        
        let progress = 0;
        const interval = setInterval(() => {
            try {
                // 模拟随机上传失败
                if (Math.random() < 0.1) { // 10%的失败率
                    throw new Error(`文件 ${file.name} 上传失败`);
                }
                
                progress += 5;
                progressDiv.querySelector('.upload-progress-bar').style.width = `${progress}%`;
                
                if (progress >= 100) {
                    clearInterval(interval);
                    setTimeout(() => {
                        progressDiv.remove();
                        sampleFiles.unshift(newFile);
                        renderFileList(sampleFiles);
                    }, 500);
                }
            } catch (error) {
                clearInterval(interval);
                progressDiv.classList.add('failed');
                showError(error.message, file);
                
                // 3秒后移除失败的进度条
                setTimeout(() => {
                    progressDiv.remove();
                }, 3000);
            }
        }, 100);
    }

    // 添加拖放上传支持
    const dropZone = document.querySelector('.file-list');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    dropZone.addEventListener('dragover', function() {
        this.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', function() {
        this.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', function(e) {
        this.classList.remove('dragover');
        const files = Array.from(e.dataTransfer.files);
        files.forEach(handleFileUpload);
    });

    // 获取友好的文件类型显示
    function getFileType(mimeType) {
        const typeMap = {
            'image/jpeg': '图片',
            'image/png': '图片',
            'application/pdf': 'PDF文档',
            'application/msword': 'Word文档',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word文档'
        };
        return typeMap[mimeType] || '未知类型';
    }
    
    // 格式化文件大小
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // 在现有代码中添加文件操作处理
    function handleFileOperation(operation, file) {
        currentFile = file;
        const dialog = document.getElementById(
            operation === 'encrypt' ? 'encryptDialog' : 'decryptDialog'
        );
        dialog.style.display = 'block';
    }
    // 示例：Node.js + Express
    app.post('/upload', (req, res) => {
    req.setTimeout(60000); // 60秒超时
    // 文件处理逻辑
});

    // 加密对话框处理
    const encryptDialog = document.getElementById('encryptDialog');
    const decryptDialog = document.getElementById('decryptDialog');

    // 添加进度显示功能
    function showProgress(id, message, progress = 0) {
        let progressItem = document.getElementById(id);
        if (!progressItem) {
            progressItem = document.createElement('div');
            progressItem.id = id;
            progressItem.className = 'progress-item';
            document.getElementById('progressMessages').appendChild(progressItem);
        }

        progressItem.innerHTML = `
            <div>${message}</div>
            <div class="progress-bar-container">
                <div class="progress-bar" style="width: ${progress}%"></div>
            </div>
        `;

        if (progress >= 100) {
            setTimeout(() => {
                progressItem.remove();
            }, 2000);
        }
    }

    // 添加密码强度检查
    function checkPasswordStrength(password) {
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
            checks
        };
    }

    // 更新密码输入处理
    document.getElementById('encryptPassword').addEventListener('input', function(e) {
        const password = e.target.value;
        const strength = checkPasswordStrength(password);
        const strengthIndicator = e.target.parentElement.querySelector('.password-strength');
        
        strengthIndicator.className = 'password-strength';
        if (password) {
            if (strength.score <= 1) {
                strengthIndicator.classList.add('weak');
            } else if (strength.score <= 2) {
                strengthIndicator.classList.add('medium');
            } else {
                strengthIndicator.classList.add('strong');
            }
        }
    });

    // 更新加密处理
    document.getElementById('confirmEncrypt').addEventListener('click', async function() {
        const password = document.getElementById('encryptPassword').value;
        const confirmPassword = document.getElementById('confirmEncryptPassword').value;
        const strength = checkPasswordStrength(password);

        if (strength.score < 3) {
            showError('密码强度不足，请确保满足所有密码要求');
            return;
        }

        if (password !== confirmPassword) {
            showError('两次输入的密码不一致');
            return;
        }

        try {
            const progressId = `encrypt-${Date.now()}`;
            showProgress(progressId, '正在加密文件...', 0);

            const result = await cryptoUtils.encryptFile(currentFile, password);
            
            // 显示文件信息
            const fileInfo = document.createElement('div');
            fileInfo.className = 'file-info';
            fileInfo.innerHTML = `
                <h4>加密文件信息</h4>
                <dl>
                    <dt>原始文件名</dt>
                    <dd>${result.metadata.name}</dd>
                    <dt>文件类型</dt>
                    <dd>${result.metadata.type || '未知'}</dd>
                    <dt>文件大小</dt>
                    <dd>${formatFileSize(result.metadata.size)}</dd>
                    <dt>加密文件名</dt>
                    <dd>${result.fileName}</dd>
                </dl>
            `;
            document.getElementById('progressMessages').appendChild(fileInfo);

            // 计算并显示文件哈希
            const hash = await cryptoUtils.calculateFileHash(result.file);
            showProgress(progressId, '文件加密完成', 100);
            
            // 下载文件
            cryptoUtils.downloadFile(result.file, result.fileName);
            encryptDialog.style.display = 'none';
            showSuccess('文件加密成功');
        } catch (error) {
            showError(error.message);
        }
    });

    // 更新解密处理
    document.getElementById('confirmDecrypt').addEventListener('click', async function() {
        const password = document.getElementById('decryptPassword').value;

        if (!cryptoUtils.isEncryptedFile(currentFile)) {
            showError('选择的文件不是加密文件');
            return;
        }

        try {
            const progressId = `decrypt-${Date.now()}`;
            showProgress(progressId, '正在解密文件...', 0);

            const result = await cryptoUtils.decryptFile(currentFile, password);
            showProgress(progressId, '文件解密完成', 100);

            // 显示解密文件信息
            const fileInfo = document.createElement('div');
            fileInfo.className = 'file-info';
            fileInfo.innerHTML = `
                <h4>解密文件信息</h4>
                <dl>
                    <dt>文件名</dt>
                    <dd>${result.metadata.name}</dd>
                    <dt>文件类型</dt>
                    <dd>${result.metadata.type || '未知'}</dd>
                    <dt>文件大小</dt>
                    <dd>${formatFileSize(result.metadata.size)}</dd>
                </dl>
            `;
            document.getElementById('progressMessages').appendChild(fileInfo);

            cryptoUtils.downloadFile(result.file, result.fileName);
            decryptDialog.style.display = 'none';
            showSuccess('文件解密成功');
        } catch (error) {
            showError(error.message);
        }
    });

    // 取消按钮处理
    document.getElementById('cancelEncrypt').addEventListener('click', function() {
        encryptDialog.style.display = 'none';
    });

    document.getElementById('cancelDecrypt').addEventListener('click', function() {
        decryptDialog.style.display = 'none';
    });

    // 点击对话框外部关闭
    window.addEventListener('click', function(e) {
        if (e.target === encryptDialog) {
            encryptDialog.style.display = 'none';
        }
        if (e.target === decryptDialog) {
            decryptDialog.style.display = 'none';
        }
    });

    // 添加成功提示函数
    function showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.innerHTML = `
            <i class="fas fa-check-circle"></i>
            数据安全卫士提示：${message}
        `;
        document.getElementById('errorMessages').appendChild(successDiv);
        setTimeout(() => successDiv.remove(), 3000);
    }

    // 初始化排序处理
    initializeSortHandlers();
    
    // 添加键盘快捷键支持
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            const nameHeader = document.querySelector('[data-sort="name"]');
            nameHeader.click();
        }
    });

    // 全选处理
    document.getElementById('selectAll').addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('.file-select');
        checkboxes.forEach(cb => {
            cb.checked = this.checked;
            const row = cb.closest('tr');
            row.classList.toggle('selected', this.checked);
        });
        updateBatchButtons();
    });

    // 批量操作按钮处理
    document.getElementById('batchEncryptBtn').addEventListener('click', () => {
        const selectedFiles = getSelectedFiles();
        // 实现批量加密逻辑
    });

    document.getElementById('batchDecryptBtn').addEventListener('click', () => {
        const selectedFiles = getSelectedFiles();
        // 实现批量解密逻辑
    });

    // 批量删除按钮点击事件
    document.getElementById('batchDeleteBtn').addEventListener('click', async function() {
        if (selectedFiles.size === 0) return;
        
        const confirmed = await showDeleteConfirmDialog(selectedFiles);
        if (confirmed) {
            await handleDeleteFiles(selectedFiles);
        }
    });

    // 文件选择框变化事件
    document.querySelectorAll('.file-select').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const row = this.closest('tr');
            const fileName = row.dataset.file;
            
            if (this.checked) {
                selectedFiles.add(fileName);
                row.classList.add('selected');
            } else {
                selectedFiles.delete(fileName);
                row.classList.remove('selected');
            }
            
            updateBatchDeleteButton();
        });
    });

    // 预览对话框关闭按钮
    document.querySelector('#previewDialog .close-btn').addEventListener('click', () => {
        document.getElementById('previewDialog').style.display = 'none';
    });

    // 添加用户活动监听
    document.addEventListener('mousemove', () => {
        authService.setupSessionTimeout();
    });

    document.addEventListener('keypress', () => {
        authService.setupSessionTimeout();
    });

    // 关于按钮点击事件
    document.querySelector('.menu-btn:nth-child(3)').addEventListener('click', function() {
        document.getElementById('aboutDialog').style.display = 'block';
    });

    // 关于对话框关闭按钮
    document.querySelector('#aboutDialog .close-btn').addEventListener('click', function() {
        document.getElementById('aboutDialog').style.display = 'none';
    });

    // 点击对话框外部关闭
    window.addEventListener('click', function(e) {
        const aboutDialog = document.getElementById('aboutDialog');
        if (e.target === aboutDialog) {
            aboutDialog.style.display = 'none';
        }
    });
});

// 添加排序提示函数
function showSortNotification(column, direction) {
    const message = `已按${getColumnName(column)}${direction === 'asc' ? '升序' : '降序'}排列`;
    const notification = document.createElement('div');
    notification.className = 'sort-notification';
    notification.textContent = message;
    
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 2000);
}

// 获取列名显示文本
function getColumnName(column) {
    const columnNames = {
        'name': '文件名',
        'type': '类型',
        'size': '大小',
        'date': '修改日期'
    };
    return columnNames[column] || column;
}

// 添加排序提示样式
const style = document.createElement('style');
style.textContent = `
    .sort-notification {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background-color: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 0.8rem 1.5rem;
        border-radius: 4px;
        animation: fadeInOut 2s ease-in-out;
        z-index: 1000;
    }
    
    @keyframes fadeInOut {
        0% { opacity: 0; transform: translate(-50%, 20px); }
        15% { opacity: 1; transform: translate(-50%, 0); }
        85% { opacity: 1; transform: translate(-50%, 0); }
        100% { opacity: 0; transform: translate(-50%, -20px); }
    }
`;
document.head.appendChild(style);

// 增强的文件排序函数
function sortFiles(files, column, direction) {
    return [...files].sort((a, b) => {
        let compareResult = 0;
        
        switch (column) {
            case 'name':
                // 文件名排序，忽略大小写
                compareResult = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
                break;
                
            case 'type':
                // 先按类型排序，同类型按名称排序
                compareResult = a.type.localeCompare(b.type) || 
                              a.name.toLowerCase().localeCompare(b.name.toLowerCase());
                break;
                
            case 'size':
                // 解析文件大小并比较
                const sizeA = parseFileSize(a.size);
                const sizeB = parseFileSize(b.size);
                compareResult = sizeA - sizeB;
                break;
                
            case 'date':
                // 日期比较
                const dateA = new Date(a.modifiedDate);
                const dateB = new Date(b.modifiedDate);
                compareResult = dateA - dateB;
                break;
        }
        
        // 根据排序方向返回结果
        return direction === 'asc' ? compareResult : -compareResult;
    });
}

// 解析文件大小字符串为数字
function parseFileSize(sizeStr) {
    const units = {
        'B': 1,
        'KB': 1024,
        'MB': 1024 * 1024,
        'GB': 1024 * 1024 * 1024
    };
    const [size, unit] = sizeStr.split(' ');
    return parseFloat(size) * units[unit];
}

// 获取文件图标
function getFileIcon(type) {
    const iconMap = {
        '图片': 'fa-image image',
        'Word文档': 'fa-file-word document',
        'PDF文档': 'fa-file-pdf pdf',
        '未知类型': 'fa-file'
    };
    return iconMap[type] || 'fa-file';
}

// 文件预览功能
async function previewFile(file) {
    const previewDialog = document.getElementById('previewDialog');
    const previewContainer = document.getElementById('previewContainer');
    previewContainer.innerHTML = '';

    try {
        if (file.type === '图片') {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            previewContainer.appendChild(img);
        }
        else if (file.type === 'PDF文档') {
            const iframe = document.createElement('iframe');
            iframe.className = 'pdf-preview';
            iframe.src = URL.createObjectURL(file);
            previewContainer.appendChild(iframe);
        }
        else {
            // 文本预览
            const text = await file.text();
            const pre = document.createElement('pre');
            pre.className = 'text-preview';
            pre.textContent = text;
            previewContainer.appendChild(pre);
        }

        previewDialog.style.display = 'block';
    } catch (error) {
        showError('无法预览此文件');
    }
}

// 批量操作处理
function updateBatchButtons() {
    const selectedFiles = getSelectedFiles();
    const batchButtons = [
        document.getElementById('batchEncryptBtn'),
        document.getElementById('batchDecryptBtn'),
        document.getElementById('batchDeleteBtn')
    ];

    batchButtons.forEach(btn => {
        btn.disabled = selectedFiles.length === 0;
    });
}

function getSelectedFiles() {
    const checkboxes = document.querySelectorAll('.file-select:checked');
    return Array.from(checkboxes).map(cb => {
        const row = cb.closest('tr');
        const index = Array.from(row.parentNode.children).indexOf(row);
        return sampleFiles[index];
    });
}

// 更新表头排序事件处理
function initializeSortHandlers() {
    document.querySelectorAll('.sortable').forEach(th => {
        // 添加排序提示
        const tooltip = document.createElement('div');
        tooltip.className = 'sort-tooltip';
        tooltip.textContent = `点击按${th.textContent.trim()}排序`;
        th.appendChild(tooltip);

        th.addEventListener('click', function() {
            const column = this.dataset.sort;
            
            // 更新排序状态
            if (sortState.column === column) {
                // 同一列点击切换排序方向
                sortState.direction = sortState.direction === 'asc' ? 'desc' : 'asc';
            } else {
                // 不同列点击，记住上一次的列
                sortState.lastColumn = sortState.column;
                sortState.column = column;
                sortState.direction = 'asc';
            }
            
            // 更新视觉提示
            updateSortIndicators();
            
            // 执行排序
            renderFileList(sampleFiles);
            
            // 显示排序通知
            showSortNotification(column, sortState.direction);
        });
    });
}

// 更新排序指示器
function updateSortIndicators() {
    document.querySelectorAll('.sortable').forEach(th => {
        const column = th.dataset.sort;
        th.classList.remove('asc', 'desc', 'last-sorted');
        
        if (column === sortState.column) {
            th.classList.add(sortState.direction);
        } else if (column === sortState.lastColumn) {
            th.classList.add('last-sorted');
        }
        
        // 更新图标
        const icon = th.querySelector('i');
        if (column === sortState.column) {
            icon.className = `fas fa-sort-${sortState.direction === 'asc' ? 'up' : 'down'}`;
        } else {
            icon.className = 'fas fa-sort';
        }
    });
}

// 添加相应的CSS样式
const sortStyles = document.createElement('style');
sortStyles.textContent = `
    .sortable {
        position: relative;
        padding-right: 20px;
    }

    .sortable i {
        position: absolute;
        right: 5px;
        top: 50%;
        transform: translateY(-50%);
    }

    .sort-tooltip {
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%);
        background-color: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 5px 10px;
        border-radius: 4px;
        font-size: 12px;
        white-space: nowrap;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.2s, visibility 0.2s;
        z-index: 1000;
    }

    .sortable:hover .sort-tooltip {
        opacity: 1;
        visibility: visible;
    }

    .last-sorted {
        background-color: rgba(74, 144, 226, 0.1);
    }

    .sortable.asc i, .sortable.desc i {
        color: var(--primary-color);
    }

    /* 添加排序动画 */
    .file-row {
        transition: transform 0.3s ease;
    }

    .file-row.sorting {
        transform: scale(0.98);
        opacity: 0.8;
    }
`;
document.head.appendChild(sortStyles);

// 更新批量删除按钮状态
function updateBatchDeleteButton() {
    const batchDeleteBtn = document.getElementById('batchDeleteBtn');
    batchDeleteBtn.disabled = selectedFiles.size === 0;
}

// 删除确认对话框
function showDeleteConfirmDialog(files) {
    return new Promise((resolve) => {
        const message = files.size === 1 
            ? '确定要删除选中的文件吗？' 
            : `确定要删除选中的 ${files.size} 个文件吗？`;
        
        if (confirm(message)) {
            resolve(true);
        } else {
            resolve(false);
        }
    });
}

// 删除文件处理函数
async function handleDeleteFiles(files) {
    try {
        // 这里添加实际的删除逻辑
        for (const file of files) {
            const row = document.querySelector(`tr[data-file="${file}"]`);
            if (row) {
                row.classList.add('deleting');
                await new Promise(resolve => setTimeout(resolve, 300)); // 动画延迟
                row.remove();
            }
        }
        
        showSuccess(`成功删除 ${files.size} 个文件`);
        selectedFiles.clear();
        updateBatchDeleteButton();
        
    } catch (error) {
        showError('删除文件时发生错误：' + error.message);
    }
}