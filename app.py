from flask import Flask, request, jsonify, render_template
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad
from gmssl.sm4 import CryptSM4, SM4_ENCRYPT, SM4_DECRYPT
from Crypto.Random import get_random_bytes
import mysql.connector
import base64
import os
import subprocess
import binascii
from flask_cors import CORS
import logging
app = Flask(__name__)
CORS(app)  # 启用 CORS
# 配置日志
logging.basicConfig(level=logging.DEBUG)
# 数据库连接配置
db_config = {
    'user': 'root',
    'password': '123456',
    'host': 'localhost',
    'database': 'settings'
}


# 主页页面路由
@app.route('/')
def index():
    return render_template('index.html')


#  设置页面路由
@app.route('/setting')
def setting():
    return render_template('setting.html')


# 密钥管理页面路由
@app.route('/key')
def key():
    return render_template('key.html')


# 加密页面路由
@app.route('/encrypt')
def encrypt():
    return render_template('encrypt.html')


@app.route('/aes_encrypt')
def aes_encrypt():
    return render_template('encrypt_aes.html')


@app.route('/IVLBC_encrypt')
def IVLBC_encrypt():
    return render_template('encrypt_IVLBC.html')


@app.route('/sm1_encrypt')
def sm1_encrypt():
    return render_template('encrypt_sm1.html')


@app.route('/sm4_encrypt')
def sm4_encrypt():
    return render_template('encrypt_sm4.html')


# 解密页面路由
@app.route('/decrypt')
def decrypt():
    return render_template('decrypt.html')


@app.route('/aes_decrypt')
def aes_decrypt():
    return render_template('decrypt_aes.html')


@app.route('/sm4_decrypt')
def sm4_decrypt():
    return render_template('decrypt_sm4.html')


@app.route('/encrypt_aes', methods=['POST'])
def encrypt_aes():
    try:
        client_ip = request.remote_addr
        logging.debug(f'接收到来自 {client_ip} 的加密请求')
        data = request.get_json()
        logging.debug(f'接收到的数据: {data}')
        plaintext = data.get('plaintext')
        key = data.get('key')

        if not plaintext or not key:
            logging.warning('明文和密钥不能为空')
            return jsonify({"error": "明文和密钥不能为空"}), 400

        if len(key) not in [16, 24, 32]:
            logging.warning(f"密钥长度必须为 16、24 或 32 字节，当前长度为 {len(key)}")
            return jsonify({"error": f"密钥长度必须为 16、24 或 32 字节，当前长度为 {len(key)}"}), 400

        iv = AES.new(key.encode('utf-8'), AES.MODE_CBC).iv
        cipher = AES.new(key.encode('utf-8'), AES.MODE_CBC, iv)
        padded_plaintext = pad(plaintext.encode('utf-8'), AES.block_size)
        encrypted_text = cipher.encrypt(padded_plaintext)

        encrypted_text_base64 = base64.b64encode(encrypted_text).decode('utf-8')
        iv_base64 = base64.b64encode(iv).decode('utf-8')

        logging.debug('加密成功')
        return jsonify({
            "ciphertext": encrypted_text_base64,
            "iv": iv_base64
        })
    except ValueError as ve:
        logging.error(f"加密过程中出现值错误: {str(ve)}")
        return jsonify({"error": f"值错误: {str(ve)}"}), 500
    except Exception as e:
        logging.error(f"加密过程中出现未知错误: {str(e)}")
        return jsonify({"error": f"未知错误: {str(e)}"}), 500


@app.route('/decrypt_aes', methods=['POST'])
def decrypt_aes():
    try:
        logging.debug('接收到解密请求')
        data = request.get_json()
        logging.debug(f'接收到的数据: {data}')

        # 从请求数据中获取密文、密钥和初始向量
        ciphertext_base64 = data.get('ciphertext')
        key = data.get('key')
        iv_base64 = data.get('iv')

        # 检查密文、密钥和初始向量是否为空
        if not ciphertext_base64 or not key or not iv_base64:
            logging.warning('密文、密钥和初始向量不能为空')
            return jsonify({"error": "密文、密钥和初始向量不能为空"}), 400

        # 检查密钥长度是否符合 AES 要求
        if len(key) not in [16, 24, 32]:
            logging.warning(f"密钥长度必须为 16、24 或 32 字节，当前长度为 {len(key)}")
            return jsonify({"error": f"密钥长度必须为 16、24 或 32 字节，当前长度为 {len(key)}"}), 400

        # 解码 Base64 编码的密文和初始向量
        ciphertext = base64.b64decode(ciphertext_base64)
        iv = base64.b64decode(iv_base64)

        # 创建 AES 解密器
        cipher = AES.new(key.encode('utf-8'), AES.MODE_CBC, iv)

        # 解密数据
        decrypted_text = cipher.decrypt(ciphertext)

        # 去除填充
        unpadded_decrypted_text = pad(decrypted_text, AES.block_size)

        # 将解密后的字节数据转换为字符串
        plaintext = unpadded_decrypted_text.decode('utf-8')

        logging.debug('解密成功')
        return jsonify({
            "plaintext": plaintext
        })
    except Exception as e:
        logging.error(f"解密过程中出现错误: {str(e)}")
        return jsonify({"error": str(e)}), 500


# SM1加密接口
@app.route('/encrypt_sm1', methods=['POST'])
def encrypt_sm1():
    try:
        # 获取前端发送的 JSON 数据
        data = request.get_json()
        # 提取明文和密钥
        plaintext = data.get('plaintext')
        key = data.get('key')

        # 检查明文和密钥是否为空
        if not plaintext or not key:
            return jsonify({"error": "明文或密钥不能为空"}), 400

        # 定义 SM1.exe 可执行文件的路径
        executable_path = r"E:\c++练习\SM1\x64\Debug\SM1.exe"
        # 构造要传递给可执行文件的输入数据，以换行符分隔明文和密钥
        input_data = plaintext + '\n' + key

        # 调用 subprocess.run 执行可执行文件
        result = subprocess.run(executable_path, input=input_data, capture_output=True, text=True, check=True)
        # 获取可执行文件的标准输出，即加密结果
        output = result.stdout

        # 打印加密结果到控制台，方便调试
        print(f"加密结果：{output}")

        # 返回加密结果给前端
        return jsonify({"ciphertext": output})
    except subprocess.CalledProcessError as e:
        # 处理可执行文件调用出错的情况
        print(f"调用可执行文件时出错，错误信息：{e.stderr}")
        return jsonify({"error": f"调用可执行文件时出错，错误信息：{e.stderr}"}), 500
    except Exception as e:
        # 处理其他未知错误
        print(f"发生其他错误：{e}")
        return jsonify({"error": f"发生其他错误：{e}"}), 500


# SM4加密接口（CBC模式）
@app.route('/encrypt_sm4', methods=['POST'])
def encrypt_sm4():
    try:
        data = request.get_json()
        plaintext = data.get('plaintext')
        key = data.get('key')

        # 检查输入是否为空
        if not plaintext or not key:
            return jsonify({"error": "明文或密钥不能为空"}), 400

        # 将密钥转换为字节类型并检查长度是否符合要求（SM4密钥长度应为16字节）
        key_bytes = key.encode('utf-8')
        if len(key_bytes) != 16:
            return jsonify({"error": "SM4密钥长度应为16字节"}), 400

        # 生成16字节的随机初始向量（IV），用于CBC模式
        import secrets
        iv = secrets.token_bytes(16)

        sm4 = CryptSM4()
        sm4.set_key(key_bytes, SM4_ENCRYPT)

        # 将明文转换为字节类型
        plaintext_bytes = plaintext.encode('utf-8')

        # 使用CBC模式进行加密，先对明文进行填充（这里简单示例以空格填充至块长度倍数，实际更安全做法可采用PKCS7等标准填充方式）
        padded_plaintext = plaintext_bytes + b' ' * (16 - (len(plaintext_bytes) % 16))

        # 进行加密操作，以列表形式存储每个密文块
        encrypted_blocks = []
        for i in range(0, len(padded_plaintext), 16):
            block = padded_plaintext[i:i + 16]
            if i == 0:
                # 第一个块与初始向量异或后再加密
                xor_block = bytes(a ^ b for a, b in zip(block, iv))
                encrypted_block = sm4.crypt_ecb(xor_block)
            else:
                # 后续块与前一个密文块异或后再加密
                xor_block = bytes(a ^ b for a, b in zip(block, encrypted_blocks[-1]))
                encrypted_block = sm4.crypt_ecb(xor_block)
            encrypted_blocks.append(encrypted_block)

        # 将所有密文块拼接起来
        encrypted_text = b''.join(encrypted_blocks)

        # 返回包含加密后文本和初始向量的JSON数据，初始向量方便解密时使用，都转换为十六进制字符串形式
        return jsonify({
            "encrypted_text": binascii.hexlify(encrypted_text).decode('utf-8'),
            "iv": binascii.hexlify(iv).decode('utf-8')
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# SM4解密接口（CBC模式）
@app.route('/decrypt_sm4', methods=['POST'])
def decrypt_sm4():
    try:
        data = request.get_json()
        encrypted_text_hex = data.get('encrypted_text')
        key = data.get('key')
        iv_hex = data.get('iv')

        # 检查输入是否为空
        if not encrypted_text_hex or not key or not iv_hex:
            return jsonify({"error": "加密文本、密钥或初始向量不能为空"}), 400

        # 将密钥转换为字节类型并检查长度是否符合要求（SM4密钥长度应为16字节）
        key_bytes = key.encode('utf-8')
        if len(key_bytes) != 16:
            return jsonify({"error": "SM4密钥长度应为16字节"}), 400

        # 将十六进制字符串表示的加密文本和初始向量转换为字节类型
        encrypted_text = binascii.unhexlify(encrypted_text_hex)
        iv = binascii.unhexlify(iv_hex)

        sm4 = CryptSM4()
        sm4.set_key(key_bytes, SM4_DECRYPT)

        # 进行解密操作，以列表形式存储每个解密后的块
        decrypted_blocks = []
        for i in range(0, len(encrypted_text), 16):
            block = encrypted_text[i:i + 16]
            decrypted_block = sm4.crypt_ecb(block)
            if i == 0:
                # 第一个块与初始向量异或后得到解密块
                xor_block = bytes(a ^ b for a, b in zip(decrypted_block, iv))
            else:
                # 后续块与前一个密文块异或后得到解密块
                xor_block = bytes(a ^ b for a, b in zip(decrypted_block, encrypted_text[i - 16:i]))
            decrypted_blocks.append(xor_block)

        # 将所有解密后的块拼接起来，并去除填充的数据（这里假设填充是空格，按实际填充方式修改去除逻辑）
        decrypted_text = b''.join(decrypted_blocks).rstrip(b' ')

        return jsonify({"decrypted_text": decrypted_text.decode('utf-8')})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# IVLBC加密算法
@app.route('/encrypt_IVLBC', methods=['POST'])
def encrypt_IVLBC():
    # 可执行文件的路径，根据实际情况填写，这里假设在当前目录下
    executable_path = r"E:\c++练习\IVLBC\x64\Debug\IVLBC.exe"
    try:
        # 获取前端传来的明文数据
        data = request.get_json()
        plaintext = data.get('plaintext')

        # 检查明文是否为空
        if not plaintext:
            return jsonify({"status": "error", "message": "明文不能为空"}), 400

        # 使用 subprocess.Popen 打开可执行文件，并获取其标准输入、输出和错误流
        process = subprocess.Popen(executable_path, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

        # 向可执行文件的标准输入写入明文数据，并关闭输入流
        stdout, stderr = process.communicate(input=plaintext)

        # 检查进程的返回码
        if process.returncode != 0:
            return jsonify({"status": "error", "message": stderr}), 500

        return jsonify({"status": "success", "Encrypt": stdout})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500



if __name__ == '__main__':
    app.run(debug=True)