class CryptoUtils {
    constructor() {
        this.algorithm = 'AES-GCM';
        this.keyLength = 256;
        this.ivLength = 12;
        this.saltLength = 16;
        this.iterations = 100000; // PBKDF2 迭代次数
    }

    // 生成加密密钥
    async generateKey() {
        return await window.crypto.subtle.generateKey(
            {
                name: this.algorithm,
                length: this.keyLength
            },
            true,
            ['encrypt', 'decrypt']
        );
    }

    // 从密码生成密钥
    async getKeyFromPassword(password, salt) {
        const encoder = new TextEncoder();
        const passwordBuffer = encoder.encode(password);

        // 添加密码强度验证
        if (password.length < 8) {
            throw new Error('密码长度至少需要8个字符');
        }

        const keyMaterial = await window.crypto.subtle.importKey(
            'raw',
            passwordBuffer,
            'PBKDF2',
            false,
            ['deriveBits', 'deriveKey']
        );

        return await window.crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: this.iterations,
                hash: 'SHA-256'
            },
            keyMaterial,
            {
                name: this.algorithm,
                length: this.keyLength
            },
            true,
            ['encrypt', 'decrypt']
        );
    }

    // 加密文件
    async encryptFile(file, password) {
        try {
            // 验证文件大小
            const maxFileSize = 100 * 1024 * 1024; // 100MB
            if (file.size > maxFileSize) {
                throw new Error('文件大小不能超过100MB');
            }

            // 生成随机盐值和IV
            const salt = window.crypto.getRandomValues(new Uint8Array(this.saltLength));
            const iv = window.crypto.getRandomValues(new Uint8Array(this.ivLength));
            
            // 从密码生成密钥
            const key = await this.getKeyFromPassword(password, salt);
            
            // 读取文件内容
            const fileContent = await this.readFileAsArrayBuffer(file);
            
            // 添加文件元数据
            const metadata = {
                name: file.name,
                type: file.type,
                size: file.size,
                lastModified: file.lastModified
            };
            const metadataBuffer = new TextEncoder().encode(JSON.stringify(metadata));
            
            // 加密数据
            const encryptedContent = await window.crypto.subtle.encrypt(
                {
                    name: this.algorithm,
                    iv: iv
                },
                key,
                fileContent
            );

            // 组合加密数据（格式：盐值 + IV + 元数据长度 + 元数据 + 加密内容）
            const metadataLengthBuffer = new Uint32Array([metadataBuffer.length]);
            const encryptedFile = new Blob([
                salt.buffer,
                iv.buffer,
                metadataLengthBuffer.buffer,
                metadataBuffer,
                encryptedContent
            ], { type: 'application/encrypted' });

            return {
                file: encryptedFile,
                fileName: `${file.name}.encrypted`,
                metadata: metadata
            };
        } catch (error) {
            throw new Error(`加密失败: ${error.message}`);
        }
    }

    // 解密文件
    async decryptFile(file, password) {
        try {
            const fileContent = await this.readFileAsArrayBuffer(file);
            
            // 提取各个部分
            let offset = 0;
            const salt = new Uint8Array(fileContent.slice(offset, offset += this.saltLength));
            const iv = new Uint8Array(fileContent.slice(offset, offset += this.ivLength));
            
            // 读取元数据长度和元数据
            const metadataLength = new Uint32Array(fileContent.slice(offset, offset += 4))[0];
            const metadataBuffer = fileContent.slice(offset, offset += metadataLength);
            const metadata = JSON.parse(new TextDecoder().decode(metadataBuffer));
            
            // 获取加密内容
            const encryptedContent = new Uint8Array(fileContent.slice(offset));
            
            // 从密码生成密钥
            const key = await this.getKeyFromPassword(password, salt);
            
            // 解密数据
            const decryptedContent = await window.crypto.subtle.decrypt(
                {
                    name: this.algorithm,
                    iv: iv
                },
                key,
                encryptedContent
            );

            // 创建解密后的文件
            const decryptedFile = new Blob([decryptedContent], { 
                type: metadata.type || 'application/octet-stream'
            });

            return {
                file: decryptedFile,
                fileName: metadata.name,
                metadata: metadata
            };
        } catch (error) {
            throw new Error(`解密失败: ${error.message}`);
        }
    }

    // 读取文件为ArrayBuffer
    readFileAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('文件读取失败'));
            reader.readAsArrayBuffer(file);
        });
    }

    // 下载文件
    downloadFile(blob, fileName) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        
        // 添加下载进度提示
        const downloadSize = blob.size;
        let downloadedSize = 0;
        
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.responseType = 'blob';
        
        xhr.onprogress = (event) => {
            if (event.lengthComputable) {
                downloadedSize = event.loaded;
                const progress = (downloadedSize / downloadSize) * 100;
                // 这里可以添加进度显示逻辑
                console.log(`下载进度: ${progress.toFixed(2)}%`);
            }
        };
        
        xhr.onload = () => {
            if (xhr.status === 200) {
                a.click();
            }
        };
        
        xhr.send();
        
        // 清理
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    }

    // 验证文件是否为加密文件
    isEncryptedFile(file) {
        return file.name.endsWith('.encrypted');
    }

    // 计算文件哈希值（用于验证文件完整性）
    async calculateFileHash(file) {
        const content = await this.readFileAsArrayBuffer(file);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', content);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
} 