 // 获取DOM元素
 const createKeyBtn = document.querySelector('.action-bar .btn-primary');
 const modal = document.getElementById('createKeyModal');
 const closeModal = document.querySelector('.close-modal');
 const createKeyForm = document.getElementById('createKeyForm');
 const passwordInput = document.getElementById('keyPassword');
 const confirmPasswordInput = document.getElementById('confirmPassword');
 const strengthIndicator = document.querySelector('.password-strength-indicator');

 // 显示模态框
 createKeyBtn.addEventListener('click', () => {
     modal.style.display = 'block';
 });

 // 关闭模态框
 closeModal.addEventListener('click', () => {
     modal.style.display = 'none';
 });

 // 点击模态框外部关闭
 window.addEventListener('click', (e) => {
     if (e.target === modal) {
         modal.style.display = 'none';
     }
 });

 // 获取创建密钥表单的额外元素
 const keyNameInput = document.getElementById('keyName');
 const keyPurposeSelect = document.getElementById('keyPurpose');
 const keyLengthSelect = document.getElementById('keyLength');
 const expiryDateInput = document.getElementById('expiryDate');

 // 设置最小可选日期为今天
 const today = new Date().toISOString().split('T')[0];
 expiryDateInput.min = today;

 // 添加密钥名称验证
 keyNameInput.addEventListener('input', (e) => {
     const name = e.target.value;
     const existingNames = Array.from(document.querySelectorAll('.key-table tbody tr'))
         .map(row => row.cells[0].textContent);
     
     if (existingNames.includes(name)) {
         keyNameInput.setCustomValidity('密钥名称已存在');
     } else if (name.length < 3) {
         keyNameInput.setCustomValidity('密钥名称至少需要3个字符');
     } else {
         keyNameInput.setCustomValidity('');
     }
 });

 // 修改密码强度检查函数
 function checkPasswordStrength(password) {
     let strength = 0;
     let feedback = [];

     if (password.length < 8) {
         feedback.push('密码长度至少需要8个字符');
     } else {
         strength++;
     }

     if (!password.match(/[a-z]/)) feedback.push('需要包含小写字母');
     if (!password.match(/[A-Z]/)) feedback.push('需要包含大写字母');
     if (password.match(/[a-z]/) && password.match(/[A-Z]/)) strength++;

     if (!password.match(/[0-9]/)) {
         feedback.push('需要包含数字');
     } else {
         strength++;
     }

     if (!password.match(/[^a-zA-Z0-9]/)) {
         feedback.push('需要包含特殊字符');
     } else {
         strength++;
     }

     strengthIndicator.className = 'password-strength-indicator';
     if (strength >= 3) {
         strengthIndicator.classList.add('strength-strong');
         passwordInput.setCustomValidity('');
     } else if (strength >= 2) {
         strengthIndicator.classList.add('strength-medium');
         passwordInput.setCustomValidity(feedback.join('\n'));
     } else {
         strengthIndicator.classList.add('strength-weak');
         passwordInput.setCustomValidity(feedback.join('\n'));
     }

     // 添加密码强度提示
     const strengthText = strength >= 3 ? '强' : strength >= 2 ? '中等' : '弱';
     strengthIndicator.setAttribute('title', `密码强度: ${strengthText}\n${feedback.join('\n')}`);
 }

 passwordInput.addEventListener('input', (e) => {
     checkPasswordStrength(e.target.value);
 });

 // 获取编辑模态框相关元素
 const editModal = document.getElementById('editKeyModal');
 const editForm = document.getElementById('editKeyForm');
 let currentEditRow = null;

 // 关闭编辑模态框
 function closeEditModal() {
     editModal.style.display = 'none';
 }

 // 编辑密钥
 function editKey(row) {
     currentEditRow = row;
     const cells = row.cells;
     
     // 填充表单
     document.getElementById('editKeyName').value = cells[0].textContent;
     document.getElementById('editKeyPurpose').value = cells[3].textContent === '文件加密' ? 'file' : 
                                                     cells[3].textContent === '消息加密' ? 'message' : 'system';
     document.getElementById('editExpiryDate').value = cells[2].textContent !== '永久有效' ? cells[2].textContent : '';
     
     // 显示模态框
     editModal.style.display = 'block';
 }

 // 删除密钥
 function deleteKey(row) {
     if (confirm('确定要删除这个密钥吗？此操作不可撤销。')) {
         row.remove();
     }
 }

 // 处理编辑表单提交
 editForm.addEventListener('submit', (e) => {
     e.preventDefault();
     
     if (currentEditRow) {
         // 更新表格行
         currentEditRow.cells[0].textContent = document.getElementById('editKeyName').value;
         currentEditRow.cells[2].textContent = document.getElementById('editExpiryDate').value || '永久有效';
         currentEditRow.cells[3].textContent = document.getElementById('editKeyPurpose').value === 'file' ? '文件加密' :
                                             document.getElementById('editKeyPurpose').value === 'message' ? '消息加密' : '系统加密';
         
         // 关闭模态框
         closeEditModal();
     }
 });

 // 为表格中的编辑和删除按钮添加事件委托
 document.querySelector('.key-table').addEventListener('click', (e) => {
     const target = e.target;
     if (target.classList.contains('btn')) {
         const row = target.closest('tr');
         if (target.textContent === '编辑') {
             editKey(row);
         } else if (target.textContent === '删除') {
             deleteKey(row);
         }
     }
 });

 // 点击编辑模态框外部关闭
 window.addEventListener('click', (e) => {
     if (e.target === editModal) {
         closeEditModal();
     }
 });

// 修改创建密钥的提交处理
createKeyForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // 表单验证
    if (!createKeyForm.checkValidity()) {
        // 显示所有验证消息
        return;
    }

    // 密码匹配验证
    if (passwordInput.value !== confirmPasswordInput.value) {
        alert('密码不匹配！');
        return;
    }

    try {
        const newKeyData = {
            name: keyNameInput.value.trim(),
            purpose: keyPurposeSelect.value,
            length: keyLengthSelect.value,
            expiryDate: expiryDateInput.value,
            password: passwordInput.value
        };

        // 调用后端密钥生成接口
        const response = await fetch('/generate-key', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(newKeyData)
        });

        const result = await response.json();

        if (response.ok) {
            const newKey = result.key;

            const purposeText = newKey.purpose === 'file' ? '文件加密' :
                                newKey.purpose === 'message' ? '消息加密' : '系统加密';

            const tbody = document.querySelector('.key-table tbody');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${newKey.name}</td>
                <td>${new Date().toISOString().split('T')[0]}</td>
                <td>${newKey.expiryDate || '永久有效'}</td>
                <td>${purposeText}</td>
                <td>${newKey.status}</td>
                <td>
                    <button class="btn btn-primary">编辑</button>
                    <button class="btn btn-danger">删除</button>
                </td>
            `;
            tbody.appendChild(tr);

            // 添加成功提示
            const notification = document.createElement('div');
            notification.className = 'notification success';
            notification.textContent = '密钥创建成功！';
            document.body.appendChild(notification);
            setTimeout(() => notification.remove(), 3000);

            // 关闭模态框并重置表单
            modal.style.display = 'none';
            createKeyForm.reset();
            strengthIndicator.className = 'password-strength-indicator';
        } else {
            // 显示错误信息
            const messageDiv = document.getElementById('createKeyMessage');
            messageDiv.textContent = result.message || '创建密钥失败，请重试！';
            messageDiv.classList.add('error');
        }
    } catch (error) {
        console.error('创建密钥失败:', error);
        const messageDiv = document.getElementById('createKeyMessage');
        messageDiv.textContent = '创建密钥失败，请重试！';
        messageDiv.classList.add('error');
    }
});

 // 添加密码确认验证
 confirmPasswordInput.addEventListener('input', (e) => {
     if (e.target.value !== passwordInput.value) {
         confirmPasswordInput.setCustomValidity('密码不匹配');
     } else {
         confirmPasswordInput.setCustomValidity('');
     }
 });

 // 获取导入/导出相关元素
 const importBtn = document.querySelectorAll('.action-bar .btn-primary')[1];
 const exportBtn = document.querySelectorAll('.action-bar .btn-primary')[2];
 const importModal = document.getElementById('importKeyModal');
 const importForm = document.getElementById('importKeyForm');
 const exportOptions = document.getElementById('exportOptions');

 // 导入模态框控制
 importBtn.addEventListener('click', () => {
     importModal.style.display = 'block';
 });

 function closeImportModal() {
     importModal.style.display = 'none';
     importForm.reset();
 }

 // 点击导入模态框外部关闭
 window.addEventListener('click', (e) => {
     if (e.target === importModal) {
         closeImportModal();
     }
 });

 // 处理导入表单提交
 importForm.addEventListener('submit', async (e) => {
     e.preventDefault();
     const fileInput = document.getElementById('importFile');
     const passwordInput = document.getElementById('importPassword');
     
     try {
         const file = fileInput.files[0];
         if (!file) {
             throw new Error('请选择要导入的密钥文件');
         }

         const reader = new FileReader();
         reader.onload = async (e) => {
             try {
                 // 解析文件内容
                 const content = JSON.parse(e.target.result);
                 
                 // 验证密码（实际应用中需要更安全的验证方式）
                 if (content.password !== passwordInput.value) {
                     throw new Error('密码错误');
                 }

                 // 添加密钥到表格
                 const tbody = document.querySelector('.key-table tbody');
                 content.keys.forEach(key => {
                     const tr = document.createElement('tr');
                     tr.innerHTML = `
                         <td>${key.name}</td>
                         <td>${key.createDate}</td>
                         <td>${key.expiryDate || '永久有效'}</td>
                         <td>${key.purpose}</td>
                         <td>${key.status}</td>
                         <td>
                             <button class="btn btn-primary">编辑</button>
                             <button class="btn btn-danger">删除</button>
                         </td>
                     `;
                     tbody.appendChild(tr);
                 });

                 // 显示成功提示
                 const notification = document.createElement('div');
                 notification.className = 'notification success';
                 notification.textContent = '密钥导入成功！';
                 document.body.appendChild(notification);
                 setTimeout(() => notification.remove(), 3000);

                 closeImportModal();
             } catch (error) {
                 alert('导入失败：' + error.message);
             }
         };
         reader.readAsText(file);
     } catch (error) {
         alert('导入失败：' + error.message);
     }
 });

 // 导出功能
 exportBtn.addEventListener('click', (e) => {
     const rect = exportBtn.getBoundingClientRect();
     exportOptions.style.display = 'block';
     exportOptions.style.top = rect.bottom + 'px';
     exportOptions.style.left = rect.left + 'px';
 });

 // 点击其他地方关闭导出选项
 document.addEventListener('click', (e) => {
     if (!exportBtn.contains(e.target) && !exportOptions.contains(e.target)) {
         exportOptions.style.display = 'none';
     }
 });

 // 导出密钥
 function exportKeys(type) {
     try {
         const tbody = document.querySelector('.key-table tbody');
         const rows = Array.from(tbody.rows);
         let keysToExport = [];

         if (type === 'selected') {
             // 获取选中的行（这里需要先实现行选择功能）
             keysToExport = rows.filter(row => row.classList.contains('selected'))
                 .map(row => ({
                     name: row.cells[0].textContent,
                     createDate: row.cells[1].textContent,
                     expiryDate: row.cells[2].textContent,
                     purpose: row.cells[3].textContent,
                     status: row.cells[4].textContent
                 }));

             if (keysToExport.length === 0) {
                 throw new Error('请先选择要导出的密钥');
             }
         } else {
             // 导出所有密钥
             keysToExport = rows.map(row => ({
                 name: row.cells[0].textContent,
                 createDate: row.cells[1].textContent,
                 expiryDate: row.cells[2].textContent,
                 purpose: row.cells[3].textContent,
                 status: row.cells[4].textContent
             }));
         }

         // 创建导出数据
         const exportData = {
             version: '1.0',
             exportDate: new Date().toISOString(),
             keys: keysToExport
         };

         // 创建并下载文件
         const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
         const url = URL.createObjectURL(blob);
         const a = document.createElement('a');
         a.href = url;
         a.download = `keys_export_${new Date().toISOString().split('T')[0]}.json`;
         document.body.appendChild(a);
         a.click();
         document.body.removeChild(a);
         URL.revokeObjectURL(url);

         // 显示成功提示
         const notification = document.createElement('div');
         notification.className = 'notification success';
         notification.textContent = '密钥导出成功！';
         document.body.appendChild(notification);
         setTimeout(() => notification.remove(), 3000);

         // 关闭导出选项
         exportOptions.style.display = 'none';
     } catch (error) {
         alert('导出失败：' + error.message);
     }
 }

 // 添加表格行选择功能
 document.querySelector('.key-table tbody').addEventListener('click', (e) => {
     const row = e.target.closest('tr');
     if (row && !e.target.classList.contains('btn')) {
         row.classList.toggle('selected');
     }
 });

 // 在 style 标签中添加选中行样式
 const style = document.createElement('style');
 style.textContent = `
     .key-table tbody tr.selected {
         background-color: #e3f2fd;
     }
     .key-table tbody tr {
         cursor: pointer;
     }
 `;
 document.head.appendChild(style);

 // 获取左侧导航栏相关元素
 const sideNavItems = document.querySelectorAll('.side-nav-item');
 const mainContent = document.querySelector('.main-content');
 const actionBar = document.querySelector('.action-bar');
 const keyTable = document.querySelector('.key-table');

 // 创建不同视图的内容
 const views = {
     // 密钥列表视图
     '密钥列表': {
         render: () => {
             actionBar.style.display = 'block';
             keyTable.style.display = 'table';
         }
     },
     // 创建新密钥视图
     '创建新密钥': {
         render: () => {
             actionBar.style.display = 'none';
             keyTable.style.display = 'none';
             modal.style.display = 'block';
         }
     },
     // 导入密钥视图
     '导入密钥': {
         render: () => {
             actionBar.style.display = 'none';
             keyTable.style.display = 'none';
             importModal.style.display = 'block';
         }
     },
     // 导出密钥视图
     '导出密钥': {
         render: () => {
             actionBar.style.display = 'none';
             keyTable.style.display = 'table';
             // 显示导出选项
             const rect = exportBtn.getBoundingClientRect();
             exportOptions.style.display = 'block';
             exportOptions.style.top = rect.bottom + 'px';
             exportOptions.style.left = rect.left + 'px';
         }
     },
     // 删除密钥视图
     '删除密钥': {
         render: () => {
             actionBar.style.display = 'none';
             keyTable.style.display = 'table';
             
             // 添加删除模式提示
             const deletePrompt = document.createElement('div');
             deletePrompt.className = 'delete-prompt';
             deletePrompt.innerHTML = `
                 <div class="alert alert-warning">
                     <div class="alert-content">
                         <div class="alert-message">
                             <i class="fas fa-exclamation-triangle"></i>
                             删除模式已启用，请选择要删除的密钥
                         </div>
                         <div class="alert-actions">
                             <button class="btn btn-danger" onclick="deleteSelectedKeys()">
                                 <i class="fas fa-trash"></i> 确认删除
                             </button>
                             <button class="btn" onclick="cancelDelete()">
                                 <i class="fas fa-times"></i> 取消
                             </button>
                         </div>
                     </div>
                     <div class="selection-info">已选择 <span class="selected-count">0</span> 个密钥</div>
                 </div>
             `;
             mainContent.insertBefore(deletePrompt, keyTable);

             // 添加选择计数更新功能
             updateSelectedCount();
         }
     }
 };

 // 添加导航项点击事件
 sideNavItems.forEach(item => {
     item.addEventListener('click', () => {
         // 移除所有导航项的激活状态
         sideNavItems.forEach(i => i.classList.remove('active'));
         // 添加当前项的激活状态
         item.classList.add('active');
         
         // 清理主内容区域
         clearMainContent();
         
         // 渲染对应视图
         const viewName = item.textContent;
         if (views[viewName]) {
             views[viewName].render();
         }
     });
 });

 // 清理主内容区域的函数
 function clearMainContent() {
     // 隐藏所有模态框
     modal.style.display = 'none';
     editModal.style.display = 'none';
     importModal.style.display = 'none';
     exportOptions.style.display = 'none';
     
     // 移除删除提示（如果存在）
     const deletePrompt = document.querySelector('.delete-prompt');
     if (deletePrompt) {
         deletePrompt.remove();
     }

     // 清除表格的选中状态
     const selectedRows = document.querySelectorAll('.key-table tbody tr.selected');
     selectedRows.forEach(row => row.classList.remove('selected'));
 }

 // 删除选中密钥的函数
 function deleteSelectedKeys() {
     const selectedRows = document.querySelectorAll('.key-table tbody tr.selected');
     if (selectedRows.length === 0) {
         alert('请先选择要删除的密钥');
         return;
     }
     
     if (confirm(`确定要删除选中的 ${selectedRows.length} 个密钥吗？此操作不可撤销。`)) {
         selectedRows.forEach(row => row.remove());
         // 显示成功提示
         const notification = document.createElement('div');
         notification.className = 'notification success';
         notification.textContent = '密钥删除成功！';
         document.body.appendChild(notification);
         setTimeout(() => notification.remove(), 3000);
         
         // 返回密钥列表视图
         document.querySelector('.side-nav-item').click();
     }
 }

 // 取消删除的函数
 function cancelDelete() {
     // 返回密钥列表视图
     document.querySelector('.side-nav-item').click();
 }

 // 添加选择计数更新函数
 function updateSelectedCount() {
     const selectedCount = document.querySelector('.selected-count');
     if (selectedCount) {
         const count = document.querySelectorAll('.key-table tbody tr.selected').length;
         selectedCount.textContent = count;
     }
 }

 // 修改表格行选择事件，添加计数更新
 document.querySelector('.key-table tbody').addEventListener('click', (e) => {
     const row = e.target.closest('tr');
     if (row && !e.target.classList.contains('btn')) {
         row.classList.toggle('selected');
         updateSelectedCount();
     }
 });

 // 修改操作按钮的删除功能
 // 获取操作栏的删除按钮
 const actionBarDeleteBtn = document.querySelector('.action-bar .btn-danger');

 // 添加删除按钮点击事件
 actionBarDeleteBtn.addEventListener('click', () => {
     // 切换到删除密钥视图
     const deleteNavItem = Array.from(sideNavItems).find(item => item.textContent === '删除密钥');
     if (deleteNavItem) {
         deleteNavItem.click();
     }
 });

 // 添加新的样式
 const newStyles = `
     .alert-content {
         display: flex;
         justify-content: space-between;
         align-items: center;
     }

     .alert-message {
         display: flex;
         align-items: center;
         gap: 0.5rem;
     }

     .alert-actions {
         display: flex;
         gap: 0.5rem;
     }

     .selection-info {
         margin-top: 0.5rem;
         font-size: 0.9rem;
         color: #666;
     }

     .selected-count {
         font-weight: bold;
     }

     .btn i {
         margin-right: 0.3rem;
     }

     /* 添加删除模式下表格行的悬停效果 */
     .delete-mode .key-table tbody tr:hover {
         background-color: #ffebee;
         cursor: pointer;
     }
 `;

 // 将新样式添加到页面
 const deleteStyleElement = document.createElement('style');
 deleteStyleElement.textContent = newStyles;
 document.head.appendChild(deleteStyleElement);