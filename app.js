/**
 * ZeroKey AI — Pure Vanilla JS powered 100% by Puter.js v2
 * Zero Backend • Zero Build Tools • $0 API Keys
 *
 * Sections:
 *   1. AUTH & CLOUD KV
 *   2. STREAMING CHAT & VISION
 *   3. IMAGE GENERATION
 *   4. TEXT TO SPEECH
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'zerokey_chats_v1';
  const KV_MAX_INLINE_DATA_URL_LEN = 30000;
  const MAX_HISTORY_MESSAGES = 20;

  // --- DOM Element References ---
  const el = {
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    sidebarToggleBtn: document.getElementById('sidebar-toggle-btn'),
    sidebarCloseBtn: document.getElementById('sidebar-close-btn'),
    newChatBtn: document.getElementById('new-chat-btn'),
    cloudSyncBadge: document.getElementById('cloud-sync-badge'),
    chatHistoryList: document.getElementById('chat-history-list'),

    authSignedOut: document.getElementById('auth-signed-out'),
    authSignedIn: document.getElementById('auth-signed-in'),
    authAvatar: document.getElementById('auth-avatar'),
    authUsername: document.getElementById('auth-username'),
    signInBtn: document.getElementById('sign-in-btn'),
    signOutBtn: document.getElementById('sign-out-btn'),

    howFreeBtn: document.getElementById('how-free-btn'),
    zeroKeyBadge: document.getElementById('zero-key-badge'),
    howFreeModal: document.getElementById('how-free-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    modalOkBtn: document.getElementById('modal-ok-btn'),

    modelSelect: document.getElementById('model-select'),
    toastContainer: document.getElementById('toast-container'),
    chatScrollArea: document.getElementById('chat-scroll-area'),
    emptyState: document.getElementById('empty-state'),
    messagesContainer: document.getElementById('messages-container'),

    attachmentPreview: document.getElementById('attachment-preview'),
    attachmentThumb: document.getElementById('attachment-thumb'),
    attachmentName: document.getElementById('attachment-name'),
    removeAttachmentBtn: document.getElementById('remove-attachment-btn'),

    imageModeBar: document.getElementById('image-mode-bar'),
    imageModelSelect: document.getElementById('image-model-select'),
    imageTestMode: document.getElementById('image-test-mode'),

    promptInput: document.getElementById('prompt-input'),
    imageFileInput: document.getElementById('image-file-input'),
    attachBtn: document.getElementById('attach-btn'),
    imageModeBtn: document.getElementById('image-mode-btn'),
    sendBtn: document.getElementById('send-btn'),
  };

  // --- Application State ---
  const state = {
    chats: [],
    activeChatId: null,
    isSignedIn: false,
    user: null,
    isImageMode: false,
    attachedImage: null, // { name, dataUrl }
    isStreaming: false,
    isBusy: false,
    stopRequested: false,
    activeAudio: null,
    activeTtsBtn: null,
    activeTtsMessageId: null,
    syncTimer: null,
  };

  // --- Inline Icons ---
  const ICONS = {
    send: `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>`,
    stop: `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2.5"/></svg>`,
    copy: `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
    check: `<svg class="h-4 w-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    speaker: `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
    spinner: `<svg class="h-4 w-4 animate-spin text-[#facc15]" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="2.5"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    download: `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
    trash: `<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`,
  };

  // --- Shared Utilities ---
  function generateId() {
    return (
      Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
    );
  }

  function escapeHtml(text) {
    return String(text ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatPuterError(err) {
    if (!err) return 'Something went wrong. Please try again.';

    const rawMsg =
      typeof err === 'string'
        ? err
        : err?.error?.message || err?.message || err?.msg || '';
    const code = String(err?.error?.code || err?.code || '').toLowerCase();
    const combined = `${code} ${rawMsg}`.toLowerCase();

    if (
      combined.includes('cancel') ||
      combined.includes('closed') ||
      combined.includes('popup_closed')
    ) {
      return 'Sign-in was cancelled.';
    }
    if (
      combined.includes('insufficient_funds') ||
      combined.includes('insufficient funds') ||
      combined.includes('quota')
    ) {
      return 'Insufficient Puter AI credits. Try Test Mode for images or check your Puter account balance.';
    }
    if (combined.includes('moderation') || combined.includes('safety')) {
      return 'Your prompt was flagged by the model safety filter. Please rephrase and try again.';
    }
    if (combined.includes('bad_request') || combined.includes('invalid')) {
      return rawMsg || 'The selected model rejected the request parameters.';
    }
    if (combined.includes('network') || combined.includes('failed to fetch')) {
      return 'Network error. Please check your connection and try again.';
    }
    return rawMsg || 'An unexpected error occurred. Please try again.';
  }

  function showToast(message, type = 'error', duration = 4500) {
    const toast = document.createElement('div');
    const styleMap = {
      error: 'border-red-500/40 bg-[#1e1e22] text-red-200',
      warning: 'border-[#facc15]/40 bg-[#1e1e22] text-yellow-200',
      success: 'border-emerald-500/40 bg-[#1e1e22] text-emerald-200',
      info: 'border-[#27272a] bg-[#1e1e22] text-zinc-200',
    };
    const dotMap = {
      error: 'bg-red-400',
      warning: 'bg-[#facc15]',
      success: 'bg-emerald-400',
      info: 'bg-zinc-400',
    };

    toast.className = `toast-enter pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed shadow-xl backdrop-blur-md ${styleMap[type] || styleMap.info}`;
    toast.innerHTML = `
      <span class="mt-1 h-2 w-2 shrink-0 rounded-full ${dotMap[type] || dotMap.info}"></span>
      <span class="flex-1">${escapeHtml(message)}</span>
      <button type="button" class="ml-1 text-zinc-400 hover:text-white" aria-label="Dismiss">&times;</button>
    `;

    const dismiss = () => {
      toast.remove();
    };
    toast.querySelector('button').addEventListener('click', dismiss);
    el.toastContainer.appendChild(toast);

    if (duration > 0) {
      setTimeout(dismiss, duration);
    }
  }

  function scrollToBottom(force = false) {
    const area = el.chatScrollArea;
    const distance = area.scrollHeight - area.scrollTop - area.clientHeight;
    if (force || distance < 140) {
      area.scrollTop = area.scrollHeight;
    }
  }

  function autoResizeTextarea() {
    el.promptInput.style.height = 'auto';
    el.promptInput.style.height = `${Math.min(el.promptInput.scrollHeight, 192)}px`;
  }

  function updateComposerButton() {
    if (state.isStreaming) {
      el.sendBtn.disabled = false;
      el.sendBtn.innerHTML = ICONS.stop;
      el.sendBtn.setAttribute('aria-label', 'Stop generating');
      el.sendBtn.setAttribute('title', 'Stop generating');
      el.sendBtn.className =
        'flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full bg-zinc-100 text-[#0f0f11] shadow-sm transition hover:bg-white active:scale-95';
      return;
    }

    el.sendBtn.disabled = state.isBusy;
    el.sendBtn.innerHTML = ICONS.send;
    el.sendBtn.setAttribute('aria-label', 'Send message');
    el.sendBtn.setAttribute('title', 'Send message');
    el.sendBtn.className =
      'flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full bg-[#facc15] text-[#0f0f11] shadow-sm transition hover:bg-[#fde047] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45';
  }

  // --- Marked.js Setup & HTML Sanitizer ---
  function configureMarked() {
    if (typeof marked === 'undefined') return;

    const renderer = new marked.Renderer();

    // Supports both Marked v12+ token object ({ text, lang }) and legacy (code, lang)
    renderer.code = function (codeOrToken, maybeLang) {
      const code =
        typeof codeOrToken === 'object' && codeOrToken !== null
          ? codeOrToken.text || ''
          : String(codeOrToken ?? '');
      const rawLang =
        typeof codeOrToken === 'object' && codeOrToken !== null
          ? codeOrToken.lang || ''
          : String(maybeLang || '');
      const lang = rawLang.trim().split(/\s+/)[0] || 'text';
      const escapedCode = escapeHtml(code);
      const escapedLang = escapeHtml(lang);

      return `
        <div class="code-block-wrapper">
          <div class="code-block-header">
            <span class="code-block-lang">${escapedLang}</span>
            <button type="button" class="copy-code-btn" data-copy-code="true">Copy code</button>
          </div>
          <pre><code class="language-${escapedLang}">${escapedCode}</code></pre>
        </div>
      `;
    };

    marked.setOptions({
      gfm: true,
      breaks: true,
      renderer,
    });
  }

  function sanitizeHtml(unsafeHtml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(unsafeHtml, 'text/html');

    doc
      .querySelectorAll('script, iframe, object, embed, form, style, link, meta')
      .forEach((node) => node.remove());

    doc.querySelectorAll('*').forEach((node) => {
      for (const attr of Array.from(node.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();

        if (name.startsWith('on')) {
          node.removeAttribute(attr.name);
        } else if (
          (name === 'href' || name === 'src') &&
          (value.startsWith('javascript:') || value.startsWith('vbscript:'))
        ) {
          node.removeAttribute(attr.name);
        }
      }

      if (node.tagName === 'A') {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    });

    return doc.body.innerHTML;
  }

  function renderMarkdown(markdownText) {
    const text = String(markdownText ?? '');
    if (typeof marked === 'undefined') {
      return `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`;
    }
    return sanitizeHtml(marked.parse(text));
  }

  function stripMarkdownForSpeech(markdownText) {
    return String(markdownText ?? '')
      .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/[*_~>-]{1,3}/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // =========================================================================
  // === 1. AUTH & CLOUD KV ===
  // =========================================================================

  function setSyncBadge(status) {
    if (status === 'syncing') {
      el.cloudSyncBadge.innerHTML =
        '<span class="h-1.5 w-1.5 rounded-full bg-[#facc15] animate-pulse"></span>Syncing...';
      el.cloudSyncBadge.className =
        'inline-flex items-center gap-1 rounded-full border border-[#facc15]/30 bg-[#facc15]/10 px-2 py-0.5 text-[10px] font-medium text-[#facc15]';
    } else if (status === 'synced') {
      el.cloudSyncBadge.innerHTML =
        '<span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>Cloud Synced';
      el.cloudSyncBadge.className =
        'inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300';
    } else if (status === 'error') {
      el.cloudSyncBadge.innerHTML =
        '<span class="h-1.5 w-1.5 rounded-full bg-amber-400"></span>Local Only';
      el.cloudSyncBadge.className =
        'inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300';
    } else {
      el.cloudSyncBadge.innerHTML =
        '<span class="h-1.5 w-1.5 rounded-full bg-zinc-500"></span>Local';
      el.cloudSyncBadge.className =
        'inline-flex items-center gap-1 rounded-full border border-[#27272a] bg-[#1e1e22] px-2 py-0.5 text-[10px] font-medium text-zinc-400';
    }
  }

  function sanitizeChatsForStorage(chats) {
    return chats.map((chat) => ({
      id: chat.id,
      title: chat.title,
      updatedAt: chat.updatedAt,
      messages: (chat.messages || []).map((msg) => {
        const clean = {
          id: msg.id,
          role: msg.role,
          type: msg.type || 'text',
          content: msg.content || '',
          model: msg.model || '',
          createdAt: msg.createdAt || Date.now(),
        };

        // Keep URLs or tiny thumbnails; strip large inline base64 images to stay safely under KV/localStorage limits
        if (msg.imageUrl) {
          if (
            !msg.imageUrl.startsWith('data:') ||
            msg.imageUrl.length <= KV_MAX_INLINE_DATA_URL_LEN
          ) {
            clean.imageUrl = msg.imageUrl;
          } else {
            clean.imageOmitted = true;
          }
        }
        if (msg.attachmentName) {
          clean.attachmentName = msg.attachmentName;
        }
        if (msg.testMode) {
          clean.testMode = true;
        }
        return clean;
      }),
    }));
  }

  function loadLocalChats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalChats() {
    try {
      const compact = sanitizeChatsForStorage(state.chats);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Storage quota exceeded — ignore safely so the UI keeps working
    }
  }

  function scheduleCloudSync() {
    saveLocalChats();

    if (!state.isSignedIn || typeof puter === 'undefined') {
      setSyncBadge('local');
      return;
    }

    clearTimeout(state.syncTimer);
    setSyncBadge('syncing');
    state.syncTimer = setTimeout(() => {
      syncChatsToCloud();
    }, 350);
  }

  async function syncChatsToCloud() {
    if (!state.isSignedIn || typeof puter === 'undefined') return;
    try {
      const payload = JSON.stringify(sanitizeChatsForStorage(state.chats));
      await puter.kv.set(STORAGE_KEY, payload);
      setSyncBadge('synced');
    } catch (err) {
      setSyncBadge('error');
      console.warn('Cloud KV sync failed:', err);
    }
  }

  function mergeChats(localChats, cloudChats) {
    const byId = new Map();

    for (const chat of [...cloudChats, ...localChats]) {
      if (!chat || !chat.id) continue;
      const existing = byId.get(chat.id);
      if (!existing || (chat.updatedAt || 0) >= (existing.updatedAt || 0)) {
        byId.set(chat.id, chat);
      }
    }

    return Array.from(byId.values()).sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
    );
  }

  async function loadChatsFromCloud() {
    if (!state.isSignedIn || typeof puter === 'undefined') return;

    setSyncBadge('syncing');
    try {
      const raw = await puter.kv.get(STORAGE_KEY);
      if (raw) {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed)) {
          state.chats = mergeChats(state.chats, parsed);
          saveLocalChats();
          renderChatHistory();
        }
      }
      await syncChatsToCloud();
    } catch (err) {
      setSyncBadge('error');
      console.warn('Failed to load chats from Cloud KV:', err);
    }
  }

  function renderAuthUI() {
    if (state.isSignedIn && state.user) {
      const username = state.user.username || 'Puter User';
      el.authSignedOut.classList.add('hidden');
      el.authSignedIn.classList.remove('hidden');
      el.authUsername.textContent = username;
      el.authAvatar.textContent = username.slice(0, 1).toUpperCase();
    } else {
      el.authSignedOut.classList.remove('hidden');
      el.authSignedIn.classList.add('hidden');
      setSyncBadge('local');
    }
  }

  async function initAuthAndChats() {
    state.chats = loadLocalChats().sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
    );
    renderChatHistory();

    if (typeof puter === 'undefined') {
      showToast(
        'Puter.js failed to load. Check your internet connection and serve over HTTP (not file://).',
        'error',
        8000
      );
      return;
    }

    try {
      const signedIn = await puter.auth.isSignedIn();
      state.isSignedIn = Boolean(signedIn);
      if (state.isSignedIn) {
        state.user = await puter.auth.getUser();
        renderAuthUI();
        await loadChatsFromCloud();
      } else {
        renderAuthUI();
      }
    } catch {
      state.isSignedIn = false;
      state.user = null;
      renderAuthUI();
    }
  }

  async function handleSignIn() {
    if (typeof puter === 'undefined') {
      showToast('Puter.js SDK is not available.', 'error');
      return;
    }

    el.signInBtn.disabled = true;
    try {
      await puter.auth.signIn();
      const signedIn = await puter.auth.isSignedIn();
      if (signedIn) {
        state.isSignedIn = true;
        state.user = await puter.auth.getUser();
        renderAuthUI();
        showToast(
          `Signed in as ${state.user?.username || 'Puter User'}. Cloud sync active!`,
          'success'
        );
        await loadChatsFromCloud();
      }
    } catch (err) {
      showToast(formatPuterError(err), 'warning');
    } finally {
      el.signInBtn.disabled = false;
    }
  }

  async function handleSignOut() {
    try {
      if (typeof puter !== 'undefined') {
        await puter.auth.signOut();
      }
      state.isSignedIn = false;
      state.user = null;
      renderAuthUI();
      showToast('Signed out from Puter.', 'info');
    } catch (err) {
      showToast(formatPuterError(err), 'error');
    }
  }

  // --- Chat Session CRUD ---
  function getActiveChat() {
    return state.chats.find((c) => c.id === state.activeChatId) || null;
  }

  function ensureActiveChat(initialTitle = 'New Chat') {
    let chat = getActiveChat();
    if (!chat) {
      chat = {
        id: generateId(),
        title: initialTitle.slice(0, 46) || 'New Chat',
        updatedAt: Date.now(),
        messages: [],
      };
      state.chats.unshift(chat);
      state.activeChatId = chat.id;
    }
    return chat;
  }

  function startNewChat() {
    stopSpeech();
    if (state.isStreaming) {
      state.stopRequested = true;
    }
    state.activeChatId = null;
    clearAttachment();
    renderChatHistory();
    renderActiveConversation();
    el.promptInput.focus();
    closeMobileSidebar();
  }

  function selectChat(chatId) {
    stopSpeech();
    if (state.isStreaming) {
      state.stopRequested = true;
    }
    state.activeChatId = chatId;
    renderChatHistory();
    renderActiveConversation();
    closeMobileSidebar();
  }

  function deleteChat(chatId) {
    const idx = state.chats.findIndex((c) => c.id === chatId);
    if (idx === -1) return;

    state.chats.splice(idx, 1);
    if (state.activeChatId === chatId) {
      stopSpeech();
      state.activeChatId = null;
    }

    scheduleCloudSync();
    renderChatHistory();
    renderActiveConversation();
    showToast('Chat deleted.', 'info', 2500);
  }

  function renderChatHistory() {
    el.chatHistoryList.innerHTML = '';

    if (state.chats.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'px-3 py-6 text-center text-xs text-zinc-500';
      empty.textContent = 'Your conversations will appear here.';
      el.chatHistoryList.appendChild(empty);
      return;
    }

    for (const chat of state.chats) {
      const isActive = chat.id === state.activeChatId;
      const row = document.createElement('div');
      row.className = `group flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm transition cursor-pointer ${
        isActive
          ? 'bg-[#27272a] text-white'
          : 'text-zinc-300 hover:bg-[#1e1e22] hover:text-white'
      }`;

      const titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'flex-1 truncate text-left text-[13px] font-medium';
      titleBtn.textContent = chat.title || 'New Chat';
      titleBtn.title = chat.title || 'New Chat';
      titleBtn.addEventListener('click', () => selectChat(chat.id));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className =
        'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 opacity-70 transition hover:bg-zinc-700 hover:text-red-300 md:opacity-0 md:group-hover:opacity-100';
      deleteBtn.innerHTML = ICONS.trash;
      deleteBtn.setAttribute('aria-label', 'Delete chat');
      deleteBtn.setAttribute('title', 'Delete chat');
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteChat(chat.id);
      });

      row.appendChild(titleBtn);
      row.appendChild(deleteBtn);
      el.chatHistoryList.appendChild(row);
    }
  }

  // --- Message Rendering ---
  function createMessageElement(msg, { isStreaming = false } = {}) {
    const wrapper = document.createElement('article');
    wrapper.dataset.messageId = msg.id;

    if (msg.role === 'user') {
      wrapper.className = 'flex justify-end';
      const bubble = document.createElement('div');
      bubble.className =
        'max-w-[88%] rounded-2xl rounded-br-md border border-[#27272a] bg-[#1e1e22] px-4 py-3 text-[15px] leading-relaxed text-zinc-100 sm:max-w-[78%]';

      if (msg.imageUrl) {
        const img = document.createElement('img');
        img.src = msg.imageUrl;
        img.alt = msg.attachmentName || 'Uploaded image';
        img.className =
          'mb-2.5 max-h-56 w-auto rounded-xl border border-[#27272a] object-contain';
        bubble.appendChild(img);
      } else if (msg.imageOmitted) {
        const note = document.createElement('div');
        note.className =
          'mb-2 inline-flex items-center gap-1.5 rounded-lg border border-[#27272a] bg-[#17171a] px-2.5 py-1 text-xs text-zinc-400';
        note.textContent = `Attached image: ${msg.attachmentName || 'Image'} (not synced to KV)`;
        bubble.appendChild(note);
      }

      if (msg.content) {
        const text = document.createElement('div');
        text.className = 'whitespace-pre-wrap break-words';
        text.innerHTML = escapeHtml(msg.content);
        bubble.appendChild(text);
      }

      wrapper.appendChild(bubble);
      return wrapper;
    }

    // Assistant message
    wrapper.className = 'flex items-start gap-3.5';
    const avatar = document.createElement('div');
    avatar.className =
      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#facc15] text-[#0f0f11] shadow-sm';
    avatar.innerHTML = `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`;

    const bodyCol = document.createElement('div');
    bodyCol.className = 'min-w-0 flex-1 space-y-2.5';

    // Meta line (model label)
    if (msg.model) {
      const meta = document.createElement('div');
      meta.className = 'flex items-center gap-2 text-xs text-zinc-500';
      const modelLabel = document.createElement('span');
      modelLabel.className = 'font-medium text-zinc-400';
      modelLabel.textContent = msg.model;
      meta.appendChild(modelLabel);
      if (msg.testMode) {
        const badge = document.createElement('span');
        badge.className =
          'rounded-full border border-[#facc15]/30 bg-[#facc15]/10 px-2 py-0.5 text-[10px] font-medium text-[#facc15]';
        badge.textContent = 'Test Mode';
        meta.appendChild(badge);
      }
      bodyCol.appendChild(meta);
    }

    if (msg.type === 'image') {
      const card = document.createElement('div');
      card.className =
        'inline-block max-w-full overflow-hidden rounded-2xl border border-[#27272a] bg-[#17171a]';

      if (msg.imageUrl) {
        const img = document.createElement('img');
        img.src = msg.imageUrl;
        img.alt = msg.content || 'Generated image';
        img.className = 'block max-h-[520px] w-auto max-w-full object-contain';
        card.appendChild(img);

        const footer = document.createElement('div');
        footer.className =
          'flex items-center justify-between gap-3 border-t border-[#27272a] px-3.5 py-2.5';
        const caption = document.createElement('span');
        caption.className = 'truncate text-xs text-zinc-400';
        caption.textContent = msg.content || 'Generated image';

        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className =
          'inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#27272a] bg-[#1e1e22] px-3 text-xs font-medium text-zinc-100 transition hover:border-[#facc15]/60 hover:text-[#facc15]';
        dlBtn.innerHTML = `${ICONS.download}<span>Download PNG</span>`;
        dlBtn.addEventListener('click', () =>
          downloadImageAsPng(msg.imageUrl, msg.content)
        );

        footer.appendChild(caption);
        footer.appendChild(dlBtn);
        card.appendChild(footer);
      } else if (msg.imageOmitted) {
        card.className =
          'rounded-2xl border border-[#27272a] bg-[#17171a] px-4 py-3 text-sm text-zinc-400';
        card.textContent = `Generated image omitted from cloud history to save KV space. Prompt: "${msg.content}"`;
      } else {
        card.className =
          'flex items-center gap-3 rounded-2xl border border-[#27272a] bg-[#17171a] px-4 py-4 text-sm text-zinc-300';
        card.innerHTML = `${ICONS.spinner}<span>Generating image with ${escapeHtml(msg.model || 'AI')}...</span>`;
      }

      bodyCol.appendChild(card);
    } else {
      const contentDiv = document.createElement('div');
      contentDiv.className = `ai-markdown${isStreaming ? ' streaming-cursor' : ''}`;
      contentDiv.innerHTML = msg.content
        ? renderMarkdown(msg.content)
        : isStreaming
          ? ''
          : '<p class="text-zinc-500">No response text returned.</p>';
      bodyCol.appendChild(contentDiv);

      // Action toolbar (Copy + Read Aloud)
      if (!isStreaming && msg.content) {
        const actions = document.createElement('div');
        actions.className = 'flex items-center gap-1 pt-0.5';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className =
          'inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-400 transition hover:bg-[#1e1e22] hover:text-zinc-100';
        copyBtn.innerHTML = `${ICONS.copy}<span>Copy</span>`;
        copyBtn.title = 'Copy response';
        copyBtn.addEventListener('click', () => copyText(msg.content, copyBtn));

        const ttsBtn = document.createElement('button');
        ttsBtn.type = 'button';
        ttsBtn.dataset.ttsMessageId = msg.id;
        ttsBtn.className =
          'inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-400 transition hover:bg-[#1e1e22] hover:text-[#facc15]';
        const isPlayingThis = state.activeTtsMessageId === msg.id;
        ttsBtn.innerHTML = isPlayingThis
          ? `${ICONS.stop}<span>Stop</span>`
          : `${ICONS.speaker}<span>Read Aloud</span>`;
        ttsBtn.title = 'Read aloud with Puter AI';
        ttsBtn.addEventListener('click', () =>
          toggleReadAloud(msg.id, msg.content, ttsBtn)
        );

        actions.appendChild(copyBtn);
        actions.appendChild(ttsBtn);
        bodyCol.appendChild(actions);
      }
    }

    wrapper.appendChild(avatar);
    wrapper.appendChild(bodyCol);
    return wrapper;
  }

  function renderActiveConversation() {
    const chat = getActiveChat();
    if (!chat || !chat.messages || chat.messages.length === 0) {
      el.emptyState.classList.remove('hidden');
      el.messagesContainer.classList.add('hidden');
      el.messagesContainer.innerHTML = '';
      return;
    }

    el.emptyState.classList.add('hidden');
    el.messagesContainer.classList.remove('hidden');
    el.messagesContainer.innerHTML = '';

    for (const msg of chat.messages) {
      el.messagesContainer.appendChild(createMessageElement(msg));
    }
    scrollToBottom(true);
  }

  async function copyText(text, button) {
    try {
      await navigator.clipboard.writeText(text);
      const originalHtml = button.innerHTML;
      button.innerHTML = `${ICONS.check}<span>Copied</span>`;
      setTimeout(() => {
        button.innerHTML = originalHtml;
      }, 1500);
    } catch {
      showToast('Could not copy to clipboard.', 'warning');
    }
  }

  // =========================================================================
  // === 2. STREAMING CHAT & VISION ===
  // =========================================================================

  function extractResponseText(resp) {
    if (typeof resp === 'string') return resp;
    if (!resp) return '';

    if (typeof resp.text === 'string') return resp.text;

    const msgContent = resp?.message?.content;
    if (typeof msgContent === 'string') return msgContent;
    if (Array.isArray(msgContent)) {
      return msgContent
        .map((block) => {
          if (typeof block === 'string') return block;
          if (typeof block?.text === 'string') return block.text;
          return '';
        })
        .join('');
    }

    if (typeof resp.content === 'string') return resp.content;
    if (Array.isArray(resp.content)) {
      return resp.content
        .map((block) => (typeof block === 'string' ? block : block?.text || ''))
        .join('');
    }

    return String(resp);
  }

  function isAsyncIterable(value) {
    return (
      value !== null &&
      typeof value === 'object' &&
      typeof value[Symbol.asyncIterator] === 'function'
    );
  }

  function getSelectedModelLabel() {
    const opt = el.modelSelect.options[el.modelSelect.selectedIndex];
    return opt ? opt.text : el.modelSelect.value;
  }

  function handleFileSelection(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      state.attachedImage = {
        name: file.name,
        dataUrl: String(reader.result || ''),
      };
      el.attachmentThumb.src = state.attachedImage.dataUrl;
      el.attachmentName.textContent = file.name;
      el.attachmentPreview.classList.remove('hidden');

      // Automatically exit Image Generation mode when attaching an image for Vision
      if (state.isImageMode) {
        setImageMode(false);
      }
      el.promptInput.focus();
    };
    reader.onerror = () => {
      showToast('Failed to read the selected image.', 'error');
    };
    reader.readAsDataURL(file);
  }

  function clearAttachment() {
    state.attachedImage = null;
    el.attachmentThumb.src = '';
    el.attachmentName.textContent = '';
    el.attachmentPreview.classList.add('hidden');
    el.imageFileInput.value = '';
  }

  function buildConversationPayload(chat) {
    return (chat.messages || [])
      .filter((m) => m.type !== 'image' && m.content)
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }));
  }

  async function sendChatOrVisionMessage(promptText) {
    if (typeof puter === 'undefined') {
      showToast('Puter.js SDK is not loaded.', 'error');
      return;
    }

    const modelId = el.modelSelect.value;
    const modelLabel = getSelectedModelLabel();
    const attachment = state.attachedImage
      ? { ...state.attachedImage }
      : null;
    const effectivePrompt =
      promptText.trim() || (attachment ? 'Analyze this image.' : '');

    if (!effectivePrompt) return;

    const chat = ensureActiveChat(effectivePrompt);
    chat.updatedAt = Date.now();

    const userMsg = {
      id: generateId(),
      role: 'user',
      type: 'text',
      content: effectivePrompt,
      createdAt: Date.now(),
    };
    if (attachment) {
      userMsg.imageUrl = attachment.dataUrl;
      userMsg.attachmentName = attachment.name;
    }

    chat.messages.push(userMsg);
    if (chat.messages.length === 1) {
      chat.title = effectivePrompt.slice(0, 46);
    }

    const assistantMsg = {
      id: generateId(),
      role: 'assistant',
      type: 'text',
      content: '',
      model: modelLabel,
      createdAt: Date.now(),
    };
    chat.messages.push(assistantMsg);

    // Clear composer right away
    el.promptInput.value = '';
    autoResizeTextarea();
    clearAttachment();

    el.emptyState.classList.add('hidden');
    el.messagesContainer.classList.remove('hidden');
    renderChatHistory();

    el.messagesContainer.appendChild(createMessageElement(userMsg));
    const assistantEl = createMessageElement(assistantMsg, {
      isStreaming: true,
    });
    el.messagesContainer.appendChild(assistantEl);
    const contentDiv = assistantEl.querySelector('.ai-markdown');
    scrollToBottom(true);

    state.isStreaming = true;
    state.isBusy = true;
    state.stopRequested = false;
    updateComposerButton();

    try {
      let resp;
      if (attachment) {
        // Vision / OCR call with attached Base64 Data URL
        resp = await puter.ai.chat(effectivePrompt, attachment.dataUrl, {
          model: modelId,
        });
      } else {
        // Standard multi-turn streaming chat
        const historyPayload = buildConversationPayload(chat);
        resp = await puter.ai.chat(historyPayload, {
          model: modelId,
          stream: true,
        });
      }

      if (isAsyncIterable(resp)) {
        for await (const part of resp) {
          if (state.stopRequested) break;
          const chunk =
            typeof part === 'string'
              ? part
              : part?.text ?? part?.delta?.text ?? '';
          if (chunk) {
            assistantMsg.content += chunk;
            contentDiv.innerHTML = renderMarkdown(assistantMsg.content);
            scrollToBottom(false);
          }
        }
      } else {
        // Safe fallback for non-streamed ChatResponse objects (common in Vision)
        assistantMsg.content = extractResponseText(resp);
        contentDiv.innerHTML = renderMarkdown(assistantMsg.content);
      }

      if (state.stopRequested && !assistantMsg.content) {
        assistantMsg.content = '*(Generation stopped)*';
      }
    } catch (err) {
      const friendly = formatPuterError(err);
      showToast(friendly, 'error');
      if (!assistantMsg.content) {
        assistantMsg.content = `**Error:** ${friendly}`;
      }
    } finally {
      state.isStreaming = false;
      state.isBusy = false;
      state.stopRequested = false;
      chat.updatedAt = Date.now();
      updateComposerButton();

      // Replace streaming node with finalized node (including Copy + Read Aloud buttons)
      const finalizedEl = createMessageElement(assistantMsg, {
        isStreaming: false,
      });
      if (assistantEl.parentNode) {
        assistantEl.replaceWith(finalizedEl);
      }
      scrollToBottom(false);
      scheduleCloudSync();
    }
  }

  // =========================================================================
  // === 3. IMAGE GENERATION ===
  // =========================================================================

  function setImageMode(enabled) {
    state.isImageMode = Boolean(enabled);
    el.imageModeBtn.setAttribute('aria-pressed', String(state.isImageMode));

    if (state.isImageMode) {
      clearAttachment();
      el.imageModeBar.classList.remove('hidden');
      el.imageModeBar.classList.add('flex');
      el.imageModeBtn.className =
        'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#facc15] bg-[#facc15] px-3.5 text-xs font-semibold text-[#0f0f11] transition hover:bg-[#fde047]';
      el.promptInput.placeholder = 'Describe the image you want to generate...';
    } else {
      el.imageModeBar.classList.add('hidden');
      el.imageModeBar.classList.remove('flex');
      el.imageModeBtn.className =
        'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#27272a] bg-[#17171a] px-3.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:text-white';
      el.promptInput.placeholder =
        'Message ZeroKey AI... (Shift+Enter for new line)';
    }
  }

  function getSelectedImageModelLabel() {
    const opt = el.imageModelSelect.options[el.imageModelSelect.selectedIndex];
    return opt ? opt.text : el.imageModelSelect.value;
  }

  async function generateImage(promptText) {
    if (typeof puter === 'undefined') {
      showToast('Puter.js SDK is not loaded.', 'error');
      return;
    }

    const cleanPrompt = promptText.trim();
    if (!cleanPrompt) {
      showToast('Enter a prompt to generate an image.', 'warning');
      return;
    }

    const imageModel = el.imageModelSelect.value;
    const imageModelLabel = getSelectedImageModelLabel();
    const useTestMode = Boolean(el.imageTestMode.checked);

    const chat = ensureActiveChat(cleanPrompt);
    chat.updatedAt = Date.now();

    const userMsg = {
      id: generateId(),
      role: 'user',
      type: 'text',
      content: cleanPrompt,
      createdAt: Date.now(),
    };
    chat.messages.push(userMsg);
    if (chat.messages.length === 1) {
      chat.title = `Image: ${cleanPrompt.slice(0, 38)}`;
    }

    const assistantMsg = {
      id: generateId(),
      role: 'assistant',
      type: 'image',
      content: cleanPrompt,
      imageUrl: '',
      model: imageModelLabel,
      testMode: useTestMode,
      createdAt: Date.now(),
    };
    chat.messages.push(assistantMsg);

    el.promptInput.value = '';
    autoResizeTextarea();

    el.emptyState.classList.add('hidden');
    el.messagesContainer.classList.remove('hidden');
    renderChatHistory();

    el.messagesContainer.appendChild(createMessageElement(userMsg));
    const placeholderEl = createMessageElement(assistantMsg);
    el.messagesContainer.appendChild(placeholderEl);
    scrollToBottom(true);

    state.isBusy = true;
    updateComposerButton();

    try {
      // CRITICAL: Never pass a hardcoded `quality` option (Gemini rejects unsupported tiers with bad_request).
      const options = { model: imageModel };
      if (useTestMode) {
        options.test_mode = true;
      }

      const result = await puter.ai.txt2img(cleanPrompt, options);
      const imageSrc =
        typeof result === 'string'
          ? result
          : result?.src || result?.url || '';

      if (!imageSrc) {
        throw new Error('Image model returned an empty image response.');
      }

      assistantMsg.imageUrl = imageSrc;
      const finalizedEl = createMessageElement(assistantMsg);
      if (placeholderEl.parentNode) {
        placeholderEl.replaceWith(finalizedEl);
      }
      scrollToBottom(true);
    } catch (err) {
      const friendly = formatPuterError(err);
      showToast(friendly, 'error');

      // Convert failed placeholder into a readable error message
      assistantMsg.type = 'text';
      assistantMsg.content = `**Image generation error:** ${friendly}`;
      const errorEl = createMessageElement(assistantMsg);
      if (placeholderEl.parentNode) {
        placeholderEl.replaceWith(errorEl);
      }
    } finally {
      state.isBusy = false;
      chat.updatedAt = Date.now();
      updateComposerButton();
      scheduleCloudSync();
    }
  }

  async function downloadImageAsPng(src, promptLabel = 'zerokey-image') {
    const slug = String(promptLabel)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const filename = `${slug || 'zerokey-image'}.png`;

    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      // Fallback for cross-origin URLs that disallow fetch()
      const a = document.createElement('a');
      a.href = src;
      a.download = filename;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  // =========================================================================
  // === 4. TEXT TO SPEECH ===
  // =========================================================================

  function stopSpeech() {
    if (state.activeAudio) {
      try {
        state.activeAudio.pause();
        state.activeAudio.currentTime = 0;
      } catch {
        // Ignore playback stop errors
      }
      state.activeAudio = null;
    }

    if (state.activeTtsBtn) {
      state.activeTtsBtn.innerHTML = `${ICONS.speaker}<span>Read Aloud</span>`;
      state.activeTtsBtn.disabled = false;
      state.activeTtsBtn = null;
    }
    state.activeTtsMessageId = null;
  }

  async function toggleReadAloud(messageId, markdownText, button) {
    if (typeof puter === 'undefined') {
      showToast('Puter.js SDK is not loaded.', 'error');
      return;
    }

    // If clicking the currently playing message button, stop playback
    if (state.activeTtsMessageId === messageId) {
      stopSpeech();
      return;
    }

    stopSpeech();

    const plainText = stripMarkdownForSpeech(markdownText);
    if (!plainText) {
      showToast('Nothing to read aloud.', 'warning');
      return;
    }

    state.activeTtsMessageId = messageId;
    state.activeTtsBtn = button;
    button.disabled = true;
    button.innerHTML = `${ICONS.spinner}<span>Generating...</span>`;

    try {
      const audio = await puter.ai.txt2speech(plainText);

      // User may have stopped or switched messages while generating
      if (state.activeTtsMessageId !== messageId) {
        if (audio && typeof audio.pause === 'function') audio.pause();
        return;
      }

      state.activeAudio = audio;
      button.disabled = false;
      button.innerHTML = `${ICONS.stop}<span>Stop</span>`;

      audio.addEventListener('ended', () => {
        if (state.activeTtsMessageId === messageId) {
          stopSpeech();
        }
      });
      audio.addEventListener('error', () => {
        if (state.activeTtsMessageId === messageId) {
          stopSpeech();
          showToast('Audio playback failed.', 'error');
        }
      });

      await audio.play();
    } catch (err) {
      stopSpeech();
      showToast(formatPuterError(err), 'error');
    }
  }

  // --- Sidebar & Modal Controls ---
  function toggleSidebar() {
    if (window.innerWidth < 768) {
      const isOpen = el.sidebar.classList.toggle('sidebar-open');
      el.sidebarBackdrop.classList.toggle('hidden', !isOpen);
    } else {
      el.sidebar.classList.toggle('sidebar-collapsed');
    }
  }

  function closeMobileSidebar() {
    el.sidebar.classList.remove('sidebar-open');
    el.sidebarBackdrop.classList.add('hidden');
  }

  function openModal() {
    el.howFreeModal.classList.remove('hidden');
    el.howFreeModal.classList.add('flex');
  }

  function closeModal() {
    el.howFreeModal.classList.add('hidden');
    el.howFreeModal.classList.remove('flex');
  }

  // --- Unified Submit Handler ---
  async function handleSubmit() {
    if (state.isStreaming) {
      state.stopRequested = true;
      return;
    }
    if (state.isBusy) return;

    const promptText = el.promptInput.value.trim();
    if (!promptText && !state.attachedImage) return;

    if (state.isImageMode) {
      await generateImage(promptText);
    } else {
      await sendChatOrVisionMessage(promptText);
    }
  }

  // --- Event Listeners ---
  function bindEvents() {
    el.sidebarToggleBtn.addEventListener('click', toggleSidebar);
    el.sidebarCloseBtn.addEventListener('click', closeMobileSidebar);
    el.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    el.newChatBtn.addEventListener('click', startNewChat);
    el.signInBtn.addEventListener('click', handleSignIn);
    el.signOutBtn.addEventListener('click', handleSignOut);

    el.howFreeBtn.addEventListener('click', openModal);
    el.zeroKeyBadge.addEventListener('click', openModal);
    el.closeModalBtn.addEventListener('click', closeModal);
    el.modalOkBtn.addEventListener('click', closeModal);
    el.howFreeModal.addEventListener('click', (e) => {
      if (e.target === el.howFreeModal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.howFreeModal.classList.contains('hidden')) {
        closeModal();
      }
    });

    // Composer events
    el.promptInput.addEventListener('input', autoResizeTextarea);
    el.promptInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    });
    el.sendBtn.addEventListener('click', handleSubmit);

    // Attachment events
    el.attachBtn.addEventListener('click', () => el.imageFileInput.click());
    el.imageFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleFileSelection(file);
    });
    el.removeAttachmentBtn.addEventListener('click', clearAttachment);

    // Image mode toggle
    el.imageModeBtn.addEventListener('click', () => {
      setImageMode(!state.isImageMode);
      el.promptInput.focus();
    });

    // Delegated Copy Code button handler inside rendered Markdown
    el.messagesContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.copy-code-btn');
      if (!btn) return;
      const codeEl = btn.closest('.code-block-wrapper')?.querySelector('code');
      if (!codeEl) return;
      navigator.clipboard
        .writeText(codeEl.innerText)
        .then(() => {
          btn.textContent = 'Copied!';
          setTimeout(() => {
            btn.textContent = 'Copy code';
          }, 1500);
        })
        .catch(() => showToast('Could not copy code.', 'warning'));
    });

    // Starter cards
    document.querySelectorAll('.starter-card').forEach((card) => {
      card.addEventListener('click', () => {
        const prompt = card.dataset.prompt || '';
        const mode = card.dataset.mode || 'chat';
        if (mode === 'image') {
          setImageMode(true);
        } else {
          setImageMode(false);
        }
        el.promptInput.value = prompt;
        autoResizeTextarea();
        handleSubmit();
      });
    });
  }

  // --- Bootstrap ---
  function init() {
    configureMarked();
    bindEvents();
    updateComposerButton();

    if (window.location.protocol === 'file:') {
      showToast(
        'Open this app via an HTTP server (like VS Code Live Server), not file://, so Puter.js auth & KV work properly.',
        'warning',
        0
      );
    }

    initAuthAndChats();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
