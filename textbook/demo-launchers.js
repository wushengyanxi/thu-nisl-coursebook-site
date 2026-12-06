'use strict';
(() => {
  const labels = [
    ['[data-des-open]', '播放 DES 演示'], ['[data-aes-open]', '播放 AES 演示'],
    ['[data-modes-open="ecb"]', '播放 ECB 演示'], ['[data-modes-open="cbc"]', '播放 CBC 演示'], ['[data-modes-open="cfb"]', '播放 CFB 演示'], ['[data-modes-open="ctr"]', '播放 CTR 演示'],
    ['[data-dh-open]', '播放 DH 演示'], ['[data-rsa-open]', '播放 RSA 演示'], ['[data-dsa-open]', '播放 DSA 演示'], ['[data-ecc-open]', '播放 ECC 演示'], ['[data-sm2-open]', '播放 SM2 演示'], ['[data-hash-open]', '播放 Hash 演示'],
    ['[data-proxy-open]', '播放正向代理演示'], ['[data-waf-open]', '播放 WAF 演示'],
    ['[data-threat="hijack"]', '播放流量劫持演示'], ['[data-threat="proxy"]', '播放代理滥用演示'], ['[data-threat="dos"]', '播放拒绝服务演示'], ['[data-threat="desync"]', '播放请求走私演示'],
  ];
  labels.forEach(([selector, label]) => document.querySelectorAll(selector).forEach((button) => {
    button.classList.add('textbook-demo-launch');
    button.textContent = label;
  }));
})();
