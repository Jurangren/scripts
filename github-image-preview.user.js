// ==UserScript==
// @name         GitHub图片预览 (支持缩放与平移)
// @namespace    topkof
// @version      1.3
// @description  为Github项目简介中的图片提供单击预览，支持滚轮缩放和左键拖拽平移。
// @author       topkof
// @match        https://github.com/*
// @license      MIT
// @grant        GM_addStyle
// ==/UserScript==

(function () {
    'use strict';

    // 注入样式
    GM_addStyle(`
        .gh-preview-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.85);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
            backdrop-filter: blur(4px);
            overflow: hidden;
            transition: opacity 0.2s ease;
        }
        .gh-preview-img {
            max-width: 90%;
            max-height: 90%;
            object-fit: contain;
            box-shadow: 0 0 30px rgba(0,0,0,0.5);
            cursor: grab;
            user-select: none;
            touch-action: none;
            /* transform-origin: center; */
            will-change: transform;
        }
        .gh-preview-img:active {
            cursor: grabbing;
        }
        .gh-preview-close {
            position: absolute;
            top: 20px;
            right: 30px;
            color: #fff;
            font-size: 40px;
            font-family: Arial, sans-serif;
            cursor: pointer;
            z-index: 10001;
            opacity: 0.6;
            transition: opacity 0.2s;
        }
        .gh-preview-close:hover {
            opacity: 1;
        }
        body.gh-preview-locked {
            overflow: hidden !important;
        }
    `);

    function showImagePreview(src) {
        document.body.classList.add('gh-preview-locked');

        const overlay = document.createElement('div');
        overlay.className = 'gh-preview-overlay';

        const img = document.createElement('img');
        img.className = 'gh-preview-img';
        img.src = src;

        // 状态变量
        let scale = 1;
        let translateX = 0;
        let translateY = 0;
        let isDragging = false;
        let startX = 0;
        let startY = 0;

        // 更新变换矩阵
        const updateTransform = () => {
            img.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
        };

        // 1. 滚轮缩放
        overlay.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.15 : 0.15;
            const oldScale = scale;
            scale = Math.max(0.1, Math.min(scale + delta, 15));
            updateTransform();
        }, { passive: false });

        // 2. 鼠标左键拖拽平移
        img.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return; // 仅限左键
            isDragging = true;
            startX = e.clientX - translateX;
            startY = e.clientY - translateY;
            img.style.transition = 'none'; // 拖拽时取消过渡，保证流畅
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            translateX = e.clientX - startX;
            translateY = e.clientY - startY;
            updateTransform();
        });

        window.addEventListener('mouseup', () => {
            isDragging = false;
            img.style.transition = 'transform 0.1s ease-out';
        });

        // 3. 关闭逻辑
        const close = () => {
            document.body.removeChild(overlay);
            document.body.classList.remove('gh-preview-locked');
        };

        const closeBtn = document.createElement('span');
        closeBtn.className = 'gh-preview-close';
        closeBtn.innerHTML = '&times;';
        closeBtn.onclick = close;

        overlay.appendChild(img);
        overlay.appendChild(closeBtn);

        // 点击背景关闭（排除点击图片本身）
        overlay.onclick = (e) => {
            if (e.target === overlay) close();
        };

        // ESC键关闭
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                close();
                window.removeEventListener('keydown', handleEsc);
            }
        };
        window.addEventListener('keydown', handleEsc);

        document.body.appendChild(overlay);
    }

    // 核心拦截器：捕获阶段监听点击
    document.addEventListener('click', function (e) {
        const imgTarget = e.target.closest('.markdown-body img');
        if (imgTarget) {
            e.preventDefault();
            e.stopPropagation();
            showImagePreview(imgTarget.src);
        }
    }, true);

})();
