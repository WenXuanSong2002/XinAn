// 解密函数
function decrypt() {
    const ciphertext = document.getElementById('ciphertext').value;
    const key = document.getElementById('key').value;
    const iv = document.getElementById('iv').value;

    if (!ciphertext ||!key ||!iv) {
        alert('请输入密文、密钥和初始向量');
        return;
    }

    $.ajax({
        url: '/decrypt_aes',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({
            ciphertext: ciphertext,
            key: key,
            iv: iv
        }),
        success: function (response) {
            if (response.error) {
                alert(response.error);
            } else {
                document.getElementById('plaintext').value = response.plaintext;
            }
        },
        error: function (error) {
            alert('解密失败: ' + error.responseJSON.error);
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