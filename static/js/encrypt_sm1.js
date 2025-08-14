// 加密函数
function encrypt() {
    const plaintext = document.getElementById('plaintext').value;
    const key = document.getElementById('key').value;

    if (!plaintext || !key) {
        alert('请输入明文和密钥');
        return;
    }

    $.ajax({
        url: 'http://127.0.0.1:5000/encrypt_sm1', // 指向新的加密接口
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
                // 正确提取 ciphertext 属性并赋值给文本框
                document.getElementById('ciphertext').value = response.ciphertext;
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