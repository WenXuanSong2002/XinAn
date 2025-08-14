document.addEventListener('DOMContentLoaded', function() {
    // 算法到页面的映射
    const algorithmMap = {
        'AES': 'encrypt_aes.html',
        'SM1': 'encrypt_sm1.html',
        'SM4': 'encrypt_sm4.html',
        // 其他算法需要添加对应的映射
    };

    // 点击卡片处理函数
    document.querySelectorAll('.clickable').forEach(card => {
        card.addEventListener('click', function() {
            const algorithm = this.dataset.algorithm;
            const targetUrl = algorithmMap[algorithm] || '#';

            if (targetUrl !== '#') {
                window.location.href = targetUrl;
                console.log(`跳转到 ${targetUrl} 进行 ${algorithm} 解密`);
            } else {
                console.log(`未配置 ${algorithm} 的跳转链接`);
            }
        });
    });
});