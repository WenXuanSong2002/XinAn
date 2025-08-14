// 加密函数
function encrypt() {
    // 获取用户输入的明文和密钥
    const plaintext = document.getElementById('plaintext').value;
    const key = document.getElementById('key').value;

    // 检查输入是否为空
    if (!plaintext || !key) {
        alert('请输入明文和密钥');
        return;
    }

    // 发送 POST 请求到后端加密接口
    $.ajax({
        url: 'http://127.0.0.1:5000/encrypt_sm4',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({
            plaintext: plaintext,
            key: key
        }),
        success: function (response) {
            if (response.error) {
                // 如果返回错误信息，显示错误提示
                alert(response.error);
            } else {
                // 如果加密成功，将密文和初始向量显示在页面上
                document.getElementById('ciphertext').value = response.encrypted_text;
                document.getElementById('iv').value = response.iv;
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