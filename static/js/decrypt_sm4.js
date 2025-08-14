// 解密函数
function decrypt() {
    const ciphertext = document.getElementById('ciphertext').value;
    const key = document.getElementById('key').value;
    const iv = document.getElementById('iv').value;

    // 检查输入是否为空
    if (!ciphertext || !key || !iv) {
        alert('请输入密文、密钥和初始向量');
        return;
    }

    // 发送 POST 请求到后端解密接口
    $.ajax({
        url: 'http://127.0.0.1:5000/decrypt_sm4',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({
            encrypted_text: ciphertext,
            key: key,
            iv: iv
        }),
        success: function (response) {
            /**
             * 假设响应对象包含以下属性：
             * - decrypted_text: 解密后的明文
             * - error: 错误信息（如果有）
             */
            console.log('响应数据:', response); // 添加日志输出
            if (response.error) {
                // 如果返回错误信息，显示错误提示
                alert(response.error);
            } else if (response.hasOwnProperty('decrypted_text')) {
                document.getElementById('plaintext').value = response.decrypted_text;
            } else {
                alert('响应数据中缺少 decrypted_text 属性');
            }

        },
        error: function (error) {
            // 如果请求出错，显示错误信息
            alert('请求出错: ' + error.responseJSON.error);
        }
    });
}

// 复制文本到剪贴板的函数
function copyText(id) {
    const textarea = document.getElementById(id);
    textarea.select();
    document.execCommand('copy');
    alert('已复制到剪贴板');
}