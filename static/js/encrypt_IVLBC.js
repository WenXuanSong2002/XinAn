function encryptIVLBC() {
    const inputData = document.getElementById('inputData').value;
    if (!inputData) {
        alert('请输入待加密数据');
        return;
    }
    $.ajax({
        url: 'http://127.0.0.1:5000/encrypt_IVLBC',
        type: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ plaintext: inputData }),
        success: function (response) {
            if (response.status === "success") {
                const output = response.Encrypt;
                // 提取密文 (Decrypt) 部分
                const decryptMatch = output.match(/Decrypt:\s*([\s\S]*?)\n/);
                const encryptedText = decryptMatch ? decryptMatch[1].trim() : '';
                document.getElementById('encryptedResult').value = encryptedText;

                // 提取密钥 (key) 部分
                const keyMatch = output.match(/key:\s*([\s\S]*?)\n/);
                const keyText = keyMatch ? keyMatch[1].trim() : '';
                document.getElementById('keyResult').value = keyText;
            } else {
                alert('加密失败，错误信息：' + response.message);
            }
        },
        error: function (error) {
            alert('请求出错，错误信息：' + (error.responseJSON ? error.responseJSON.message : error.statusText));
        }
    });
}

function copyText(id) {
    const textarea = document.getElementById(id);
    const text = textarea.value;
    navigator.clipboard.writeText(text)
      .then(() => {
            alert('已复制到剪贴板');
        })
      .catch((err) => {
            alert('复制失败: ' + err);
        });
}