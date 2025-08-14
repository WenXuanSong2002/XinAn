function encrypt() {
    const plaintext = document.getElementById('plaintext').value;
    const key = document.getElementById('key').value;

    if (!plaintext || !key) {
        alert('请输入明文和密钥！');
        return;
    }

    $.ajax({
        url: 'http://127.0.0.1:5000/encrypt_aes',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({
            plaintext: plaintext,
            key: key
        }),
        success: function (response) {
            document.getElementById('ciphertext').value = response.ciphertext;
            document.getElementById('iv').value = response.iv;
            },
        error: function (xhr, status, error) {
            alert('加密失败: ' + error);
        }
    });
}


function decrypt() {
    const ciphertext = document.getElementById('decryptCiphertext').value;
    const key = document.getElementById('decryptKey').value;
    const iv = document.getElementById('decryptIv').value;

    if (!ciphertext || !key || !iv) {
        alert('请输入待解密的密文、密钥和初始向量！');
        return;
    }

    $.ajax({
        url: 'http://127.0.0.1:5000/decrypt_aes',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({
            ciphertext: ciphertext,
            key: key,
            iv: iv
        }),
        success: function (response) {
            document.getElementById('decryptedText').value = response.plaintext;
        },
        error: function (xhr, status, error) {
            alert('解密失败: ' + error);
        }
    });
}
