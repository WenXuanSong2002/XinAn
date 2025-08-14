// 加密函数
function encrypt() {
    const plaintext = document.getElementById('plaintext').value;
    const key = document.getElementById('key').value;

    if (!plaintext || !key) {
        alert('请输入明文和密钥');
        return;
    }

    $.ajax({
        url: 'http://127.0.0.1:5000/encrypt_aes', // 确保 URL 与后端接口一致
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({
            plaintext: plaintext,
            key: key
        }),
        success: function(response) {
            if (response.error) {
                alert(response.error);
            } else {
                document.getElementById('ciphertext').value = response.ciphertext;
                document.getElementById('iv').value = response.iv;
            }
        },
        error: function(error) {
            alert('加密失败: ' + error.responseJSON.error);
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