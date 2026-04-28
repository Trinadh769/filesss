// ============================================================
//  KL DESK — Full Stack Script (upgraded)
// ============================================================

// ========================
//  1. DATA INITIALIZATION
// ========================
function initializeData() {
    if (!localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify([
            { username: "student", pass: "123", role: "student", joinedClasses: ["KL-1234"], bio: "Engineering student @ KLU" },
            { username: "admin",   pass: "123", role: "admin",   bio: "FSAD Professor @ KLU" },
            { username: "sarah",   pass: "123", role: "student", joinedClasses: [], bio: "Loves React & DSA" },
            { username: "rajan",   pass: "123", role: "student", joinedClasses: [], bio: "Mobile dev enthusiast" }
        ]));
    }
    if (!localStorage.getItem('classrooms')) {
        localStorage.setItem('classrooms', JSON.stringify([{
            classCode: "KL-1234",
            className: "FSAD Section A",
            adminName: "admin",
            students: ["student"],
            requests: [],
            posts: [
                { id: 1, type: "announcement", title: "Peer reviews due this Friday — submit your GitHub links!", time: "1 day ago" },
                { id: 2, type: "project", title: "Build a REST API with Node.js + MongoDB", time: "2 days ago", submissions: [{ user: "student", link: "https://github.com/student/rest-api" }] }
            ]
        }]));
    }
    if (!localStorage.getItem('projects')) {
        localStorage.setItem('projects', JSON.stringify([
            { id: 1, author: "sarah", role: "student", timestamp: Date.now() - 7200000, title: "React Native UI Kit", desc: "Built a reusable component library for mobile apps. Need feedback on accessibility and color contrast. Took me 2 weeks!", tags: ["ReactJS", "MobileApp", "UIDesign"], comments: [], likes: ["rajan"] },
            { id: 2, author: "rajan", role: "student", timestamp: Date.now() - 3600000, title: "DSA Visualizer Tool", desc: "Interactive visualizer for sorting algorithms — Bubble, Merge, Quick sort animated in real-time. Looking for collab to add more algorithms!", tags: ["DSA", "WebDev"], comments: [{ user: "sarah", text: "This looks amazing! The animations are so smooth.", timestamp: Date.now() - 1800000 }], likes: ["sarah", "student"] },
            { id: 3, author: "student", role: "student", timestamp: Date.now() - 900000, title: "AI Attendance System", desc: "Using OpenCV + Python for face recognition based attendance marking. Need help with the Flask backend!", tags: ["Python", "AI/ML"], comments: [], likes: [] }
        ]));
    }
    if (!localStorage.getItem('collabRequests')) {
        localStorage.setItem('collabRequests', JSON.stringify([
            { id: 101, from: "sarah", to: "student", projectTitle: "React Native UI Kit", status: "accepted" },
            { id: 102, from: "rajan", to: "admin", projectTitle: "DSA Visualizer Tool", status: "pending" }
        ]));
    }
    if (!localStorage.getItem('messages')) {
        localStorage.setItem('messages', JSON.stringify([
            { id: 1, from: "sarah", to: "student", text: "Hey! Thanks for accepting the collab request 🎉", time: "Yesterday" },
            { id: 2, from: "student", to: "sarah", text: "Of course! Your UI kit looks incredible. Let's sync up!", time: "Yesterday" }
        ]));
    }
    if (!localStorage.getItem('activity')) {
        localStorage.setItem('activity', JSON.stringify([
            { text: "sarah posted React Native UI Kit", time: "2h ago" },
            { text: "rajan liked your project", time: "3h ago" },
            { text: "New collab request from rajan", time: "4h ago" }
        ]));
    }
}

initializeData();

// Global state
let activeClassCode = null;
let currentChatUser = null;
let activeTagFilter = null;
let selectedPostTags = [];
let composeExpanded = false;
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
let sessionTimerId = null;
let activityListenersAttached = false;

// ========================
//  2. TOAST NOTIFICATIONS
// ========================
function showToast(message, type = 'success', duration = 3200) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || '✓'}</span>
        <span class="toast-text">${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">×</button>`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-hide');
        setTimeout(() => toast.remove(), 350);
    }, duration);
}

// ========================
//  3. CONFIRM MODAL
// ========================
function showConfirm(message, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-message').innerText = message;
    modal.classList.remove('hidden');

    document.getElementById('confirm-ok').onclick = () => {
        modal.classList.add('hidden');
        onConfirm();
    };
    document.getElementById('confirm-cancel').onclick = () => {
        modal.classList.add('hidden');
    };
}

// ========================
//  4. AUTH & ROUTING
// ========================
window.onload = function () {
    initRippleEffect();
    checkAuth();

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            closeAuth();
            document.getElementById('confirm-modal').classList.add('hidden');
        }
    });

    // Click outside modals to close
    document.getElementById('auth-modal').addEventListener('click', function (e) {
        if (e.target === this) closeAuth();
    });
    document.getElementById('confirm-modal').addEventListener('click', function (e) {
        if (e.target === this) this.classList.add('hidden');
    });
};

function checkAuth() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const hero = document.getElementById('hero-section');
    const nav = document.getElementById('top-nav');
    const app = document.getElementById('app-layout');

    if (user) {
        hero.style.display = 'none';
        nav.style.display = 'none';
        app.classList.remove('hidden');

        const grad = getAvatarGradient(user.username);
        const letter = user.username.charAt(0).toUpperCase();

        document.getElementById('display-user').innerText = '@' + user.username;
        document.getElementById('display-role').innerText = user.role === 'admin' ? 'TEACHER' : 'STUDENT';

        const navAvatar = document.getElementById('nav-avatar');
        navAvatar.innerText = letter;
        navAvatar.style.background = grad;

        const composeAvatar = document.getElementById('compose-avatar');
        if (composeAvatar) { composeAvatar.innerText = letter; composeAvatar.style.background = grad; }

        ensureActivityListeners();
        startSessionTimer();
        switchTab('explore');
        checkNotifications();
        updateRightPanel();
    } else {
        stopSessionTimer();
        hero.style.display = '';
        nav.style.display = '';
        app.classList.add('hidden');
    }
}

function switchTab(tab) {
    document.querySelectorAll('.side-link').forEach(el => el.classList.remove('active-link'));
    const navItem = document.getElementById(`nav-${tab}`);
    if (navItem) navItem.classList.add('active-link');

    document.querySelectorAll('.feed-view').forEach(el => el.classList.add('hidden'));
    const viewItem = document.getElementById(`view-${tab}`);
    if (viewItem) viewItem.classList.remove('hidden');

    if (tab === 'explore') renderExploreFeed();
    if (tab === 'classroom') renderClassroomsList();
    if (tab === 'collabs') { renderCollabs(); checkNotifications(); }
    if (tab === 'messages') renderMessages();
}

function checkNotifications() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) return;
    const reqs = JSON.parse(localStorage.getItem('collabRequests')) || [];
    const pending = reqs.filter(r => r.to === user.username && r.status === 'pending').length;
    const badge = document.getElementById('collab-badge');
    if (pending > 0) { badge.classList.remove('hidden'); badge.innerText = pending; }
    else badge.classList.add('hidden');
}

// ========================
//  5. AVATAR / TIME UTILS
// ========================
function getAvatarGradient(username) {
    const gradients = [
        'linear-gradient(135deg, #0071e3, #42a1f5)',
        'linear-gradient(135deg, #f093fb, #f5576c)',
        'linear-gradient(135deg, #4facfe, #00f2fe)',
        'linear-gradient(135deg, #43e97b, #38f9d7)',
        'linear-gradient(135deg, #fa709a, #fee140)',
        'linear-gradient(135deg, #a18cd1, #fbc2eb)',
        'linear-gradient(135deg, #fd7043, #f8bbd0)',
        'linear-gradient(135deg, #26c6da, #00bcd4)',
    ];
    let hash = 0;
    for (let c of username) hash = (hash * 31 + c.charCodeAt(0)) % gradients.length;
    return gradients[Math.abs(hash) % gradients.length];
}

function formatTime(timestamp) {
    if (typeof timestamp === 'string') return timestamp;
    const diff = Date.now() - timestamp;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
}

// ========================
//  6. EXPLORE FEED
// ========================
function renderExploreFeed(filterTag = activeTagFilter, searchTerm = '') {
    const feed = document.getElementById('explore-feed');
    let projects = JSON.parse(localStorage.getItem('projects')) || [];
    const user = JSON.parse(localStorage.getItem('currentUser'));

    if (filterTag) projects = projects.filter(p => p.tags && p.tags.includes(filterTag));
    if (searchTerm) {
        const q = searchTerm.toLowerCase();
        projects = projects.filter(p =>
            p.title.toLowerCase().includes(q) ||
            p.desc.toLowerCase().includes(q) ||
            p.author.toLowerCase().includes(q) ||
            (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
        );
    }

    feed.innerHTML = '';

    if (projects.length === 0) {
        feed.innerHTML = `<div class="empty-state">
            <div class="empty-icon">🔭</div>
            <p>No projects found</p>
            <small>Try a different tag or search term</small>
        </div>`;
        return;
    }

    projects.slice().reverse().forEach((p, i) => {
        const grad = getAvatarGradient(p.author);
        const letter = p.author.charAt(0).toUpperCase();
        const likes = p.likes || [];
        const isLiked = user && likes.includes(user.username);
        const commentsArr = p.comments || [];

        const tagsHTML = (p.tags || []).map(t =>
            `<span class="post-tag" onclick="filterByTagFromPost('${t}')">#${t}</span>`
        ).join('');

        const commentsHTML = commentsArr.map(c => {
            const cGrad = getAvatarGradient(c.user);
            return `<div class="comment-item">
                <strong>@${c.user}</strong> &nbsp;${c.text}
            </div>`;
        }).join('');

        const card = document.createElement('div');
        card.className = 'post-card';
        card.style.animationDelay = `${i * 0.05}s`;
        card.innerHTML = `
            <div class="post-header">
                <div class="avatar-md" style="background:${grad}">${letter}</div>
                <div class="post-author-info">
                    <div class="post-author-name">@${p.author}</div>
                    <div class="post-meta">${formatTime(p.timestamp)} · ${p.role === 'admin' ? '👨‍🏫 Teacher' : '🎓 Student'}</div>
                </div>
            </div>
            <div class="post-title">${p.title}</div>
            <div class="post-desc">${p.desc}</div>
            ${tagsHTML ? `<div class="post-tags">${tagsHTML}</div>` : ''}
            <div class="post-actions">
                <button class="action-btn like-btn ${isLiked ? 'liked' : ''}" onclick="toggleLike(${p.id}, this)">
                    <span class="action-icon">${isLiked ? '❤️' : '🤍'}</span>
                    <span class="like-count">${likes.length}</span>
                </button>
                <button class="action-btn" onclick="toggleComments(${p.id})">
                    <span class="action-icon">💬</span>
                    <span>${commentsArr.length} ${commentsArr.length === 1 ? 'Review' : 'Reviews'}</span>
                </button>
                <button class="action-btn collab-btn" onclick="sendCollabRequest('${p.author}', '${p.title}')">
                    <span class="action-icon">🤝</span>
                    <span>Collaborate</span>
                </button>
            </div>
            <div id="comments-${p.id}" class="comments-section hidden">
                <div id="comment-list-${p.id}">${commentsHTML || '<p style="color:var(--text-muted); font-size:13px; text-align:center; padding:10px 0;">No reviews yet. Be the first!</p>'}</div>
                <div class="comment-input-row">
                    <input type="text" id="comment-input-${p.id}" class="light-input" placeholder="Write a constructive review..." onkeydown="if(event.key==='Enter') addComment(${p.id})" style="margin-bottom:0;">
                    <button class="primary-btn" onclick="addComment(${p.id})">Post</button>
                </div>
            </div>`;

        feed.appendChild(card);
    });
}

function filterFeed() {
    const q = document.getElementById('explore-search').value;
    renderExploreFeed(activeTagFilter, q);
}

function filterByTag(tag, btn) {
    activeTagFilter = tag;
    document.querySelectorAll('.tag-pill').forEach(b => b.classList.remove('active-pill'));
    if (btn) btn.classList.add('active-pill');
    renderExploreFeed(tag, document.getElementById('explore-search').value);
}

function filterByTagFromPost(tag) {
    activeTagFilter = tag;
    document.querySelectorAll('.tag-pill').forEach(b => {
        b.classList.toggle('active-pill', b.textContent.trim() === '#' + tag);
    });
    renderExploreFeed(tag, '');
}

function expandCompose() {
    if (composeExpanded) return;
    composeExpanded = true;
    document.getElementById('compose-expanded').classList.remove('hidden');
}

function collapseCompose() {
    composeExpanded = false;
    document.getElementById('compose-expanded').classList.add('hidden');
    document.getElementById('new-project-title').value = '';
    document.getElementById('new-project-desc').value = '';
    selectedPostTags = [];
    document.querySelectorAll('.tag-opt').forEach(b => b.classList.remove('selected'));
}

function toggleTag(btn, tag) {
    if (selectedPostTags.includes(tag)) {
        selectedPostTags = selectedPostTags.filter(t => t !== tag);
        btn.classList.remove('selected');
    } else {
        if (selectedPostTags.length >= 4) { showToast('Max 4 tags per post', 'warning'); return; }
        selectedPostTags.push(tag);
        btn.classList.add('selected');
    }
}

function postProject() {
    const title = document.getElementById('new-project-title').value.trim();
    const desc = document.getElementById('new-project-desc').value.trim();
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!title) { showToast('Please add a project title', 'error'); return; }
    if (!desc) { showToast('Please add a description', 'error'); return; }

    let projects = JSON.parse(localStorage.getItem('projects')) || [];
    const newProject = {
        id: Date.now(),
        author: user.username,
        role: user.role,
        timestamp: Date.now(),
        title, desc,
        tags: [...selectedPostTags],
        comments: [],
        likes: []
    };
    projects.push(newProject);
    localStorage.setItem('projects', JSON.stringify(projects));

    logActivity(`<strong>@${user.username}</strong> posted "${title}"`);
    collapseCompose();
    updateRightPanel();
    renderExploreFeed();
    showToast('Project posted to Explore Feed! 🚀', 'success');
}

function toggleComments(id) {
    const el = document.getElementById(`comments-${id}`);
    if (el) el.classList.toggle('hidden');
}

function addComment(projectId) {
    const input = document.getElementById(`comment-input-${projectId}`);
    const text = input.value.trim();
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!text) return;

    let projects = JSON.parse(localStorage.getItem('projects'));
    let project = projects.find(p => p.id === projectId);
    if (!project.comments) project.comments = [];
    project.comments.push({ user: user.username, text, timestamp: Date.now() });

    localStorage.setItem('projects', JSON.stringify(projects));
    logActivity(`<strong>@${user.username}</strong> reviewed "${project.title}"`);
    renderExploreFeed(activeTagFilter, document.getElementById('explore-search').value);
    setTimeout(() => {
        const el = document.getElementById(`comments-${projectId}`);
        if (el) el.classList.remove('hidden');
    }, 10);
    showToast('Review posted!', 'success');
}

function toggleLike(projectId, btn) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    let projects = JSON.parse(localStorage.getItem('projects'));
    let project = projects.find(p => p.id === projectId);
    if (!project.likes) project.likes = [];

    const liked = project.likes.includes(user.username);
    if (liked) {
        project.likes = project.likes.filter(u => u !== user.username);
    } else {
        project.likes.push(user.username);
    }

    localStorage.setItem('projects', JSON.stringify(projects));
    const icon = btn.querySelector('.action-icon');
    const count = btn.querySelector('.like-count');
    icon.textContent = liked ? '🤍' : '❤️';
    count.textContent = project.likes.length;
    btn.classList.toggle('liked', !liked);

    if (!liked) {
        icon.style.animation = 'none';
        requestAnimationFrame(() => { icon.style.animation = 'heartBeat 0.45s ease'; });
    }
}

// ========================
//  7. COLLAB REQUESTS
// ========================
function sendCollabRequest(toUser, projectTitle) {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (user.username === toUser) { showToast("You can't collab with yourself! 😄", 'warning'); return; }
    let reqs = JSON.parse(localStorage.getItem('collabRequests')) || [];
    if (reqs.find(r => r.from === user.username && r.to === toUser && r.projectTitle === projectTitle)) {
        showToast('Request already sent!', 'info'); return;
    }
    reqs.push({ id: Date.now(), from: user.username, to: toUser, projectTitle, status: 'pending' });
    localStorage.setItem('collabRequests', JSON.stringify(reqs));
    logActivity(`<strong>@${user.username}</strong> sent a collab request to @${toUser}`);
    checkNotifications();
    showToast(`Collab request sent to @${toUser}! 🤝`, 'success');
}

function renderCollabs() {
    const feed = document.getElementById('collabs-feed');
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const reqs = JSON.parse(localStorage.getItem('collabRequests')) || [];
    const myReqs = reqs.filter(r => r.to === user.username);

    if (myReqs.length === 0) {
        feed.innerHTML = `<div class="empty-state">
            <div class="empty-icon">🤝</div>
            <p>No collab requests yet</p>
            <small>Browse the Explore Feed and send collab requests!</small>
        </div>`;
        return;
    }

    feed.innerHTML = '';
    myReqs.slice().reverse().forEach(req => {
        const grad = getAvatarGradient(req.from);
        let actionHTML = '';
        if (req.status === 'pending') {
            actionHTML = `<div class="collab-action-row">
                <button class="primary-btn" onclick="handleCollab(${req.id}, 'accepted')">✅ Accept</button>
                <button class="outline-btn" onclick="handleCollab(${req.id}, 'rejected')">Decline</button>
            </div>`;
        } else if (req.status === 'accepted') {
            actionHTML = `<div class="status-accepted">✅ Collaborating — chat in Messages!</div>`;
        } else {
            actionHTML = `<div class="status-rejected">❌ Request declined</div>`;
        }

        feed.innerHTML += `
            <div class="collab-card">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px;">
                    <div class="avatar-md" style="background:${grad}">${req.from.charAt(0).toUpperCase()}</div>
                    <div>
                        <div class="collab-from"><strong>@${req.from}</strong> wants to collaborate</div>
                        <div class="collab-project">${req.projectTitle}</div>
                    </div>
                </div>
                ${actionHTML}
            </div>`;
    });
    checkNotifications();
}

function handleCollab(reqId, newStatus) {
    let reqs = JSON.parse(localStorage.getItem('collabRequests'));
    let req = reqs.find(r => r.id === reqId);
    if (req) req.status = newStatus;
    localStorage.setItem('collabRequests', JSON.stringify(reqs));

    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (newStatus === 'accepted') {
        logActivity(`<strong>@${user.username}</strong> accepted collab from @${req.from}`);
        showToast(`You're now collaborating with @${req.from}! Check Messages 💬`, 'success', 4000);
    } else {
        showToast('Request declined', 'info');
    }

    renderCollabs();
}

// ========================
//  8. CHAT / MESSAGES
// ========================
function renderMessages() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const reqs = JSON.parse(localStorage.getItem('collabRequests')) || [];

    let collaborators = new Set();
    reqs.forEach(r => {
        if (r.status === 'accepted') {
            if (r.from === user.username) collaborators.add(r.to);
            if (r.to === user.username) collaborators.add(r.from);
        }
    });

    const sidebar = document.getElementById('chat-contacts');
    sidebar.innerHTML = '<div class="chat-sidebar-header">Direct Messages</div>';

    if (collaborators.size === 0) {
        sidebar.innerHTML += `<div style="padding:20px 16px; font-size:13px; color:var(--text-muted); line-height:1.6;">
            No active collabs yet.<br>Accept a request to chat!
        </div>`;
        return;
    }

    collaborators.forEach(contact => {
        const grad = getAvatarGradient(contact);
        const isActive = currentChatUser === contact ? 'active-contact' : '';
        sidebar.innerHTML += `
            <div class="contact-item ${isActive}" onclick="openChat('${contact}')">
                <div class="avatar-sm" style="background:${grad}">${contact.charAt(0).toUpperCase()}</div>
                <span>@${contact}</span>
            </div>`;
    });
}

function openChat(contactName) {
    currentChatUser = contactName;
    const grad = getAvatarGradient(contactName);

    document.getElementById('chat-placeholder').classList.add('hidden');
    document.getElementById('chat-window').classList.remove('hidden');
    document.getElementById('chat-with-name').innerText = `@${contactName}`;

    const headerAvatar = document.getElementById('chat-header-avatar');
    headerAvatar.innerText = contactName.charAt(0).toUpperCase();
    headerAvatar.style.background = grad;

    renderMessages();
    renderChatHistory();

    // Fake typing indicator
    setTimeout(() => {
        const typing = document.getElementById('typing-indicator');
        typing.classList.remove('hidden');
        setTimeout(() => typing.classList.add('hidden'), 2000);
    }, 600);
}

function renderChatHistory() {
    if (!currentChatUser) return;
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const allMsgs = JSON.parse(localStorage.getItem('messages')) || [];
    const historyDiv = document.getElementById('chat-history');

    const chatMsgs = allMsgs.filter(m =>
        (m.from === user.username && m.to === currentChatUser) ||
        (m.to === user.username && m.from === currentChatUser)
    );

    historyDiv.innerHTML = '';
    if (chatMsgs.length === 0) {
        historyDiv.innerHTML = `<div class="empty-state" style="padding:30px 20px;">
            <div class="empty-icon">👋</div>
            <p>Start the conversation!</p>
            <small>This is your collab space with @${currentChatUser}</small>
        </div>`;
        return;
    }

    chatMsgs.forEach(m => {
        const isSent = m.from === user.username;
        historyDiv.innerHTML += `<div class="chat-bubble ${isSent ? 'chat-sent' : 'chat-received'}">${m.text}</div>`;
    });
    historyDiv.scrollTop = historyDiv.scrollHeight;
}

function sendMessage() {
    if (!currentChatUser) return;
    const input = document.getElementById('chat-message-input');
    const text = input.value.trim();
    if (!text) return;

    const user = JSON.parse(localStorage.getItem('currentUser'));
    let allMsgs = JSON.parse(localStorage.getItem('messages')) || [];
    allMsgs.push({ id: Date.now(), from: user.username, to: currentChatUser, text, time: 'Just now' });
    localStorage.setItem('messages', JSON.stringify(allMsgs));
    input.value = '';
    renderChatHistory();
}

// ========================
//  9. CLASSROOM
// ========================
function renderClassroomsList() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const classrooms = JSON.parse(localStorage.getItem('classrooms')) || [];

    document.getElementById('admin-single-class-view').classList.add('hidden');
    document.getElementById('student-single-class-view').classList.add('hidden');

    if (user.role === 'admin') {
        document.getElementById('admin-classroom-hub').classList.remove('hidden');
        document.getElementById('student-classroom-hub').classList.add('hidden');
        document.getElementById('admin-class-list-view').classList.remove('hidden');

        const myClasses = classrooms.filter(c => c.adminName === user.username);
        const listDiv = document.getElementById('admin-active-classes');
        listDiv.innerHTML = myClasses.length ? '' : `<div class="empty-state"><div class="empty-icon">🏫</div><p>No classrooms yet</p><small>Create your first classroom above!</small></div>`;

        myClasses.forEach(c => {
            const stuCount = c.students ? c.students.length : 0;
            const reqCount = c.requests ? c.requests.length : 0;
            listDiv.innerHTML += `
                <div class="class-card" onclick="openSingleClass('${c.classCode}', 'admin')">
                    <div class="class-card-title">${c.className}</div>
                    <div class="class-card-meta">Code: <strong>${c.classCode}</strong> &nbsp;·&nbsp; ${stuCount} students ${reqCount > 0 ? `&nbsp;·&nbsp; <span style="color:var(--danger); font-weight:700;">${reqCount} pending request${reqCount > 1 ? 's' : ''}</span>` : ''}</div>
                </div>`;
        });
    } else {
        document.getElementById('student-classroom-hub').classList.remove('hidden');
        document.getElementById('admin-classroom-hub').classList.add('hidden');
        document.getElementById('student-class-list-view').classList.remove('hidden');

        const listDiv = document.getElementById('student-active-classes');
        const joined = user.joinedClasses || [];

        listDiv.innerHTML = joined.length ? '' : `<div class="empty-state"><div class="empty-icon">🏫</div><p>No classrooms joined</p><small>Use a class code from your teacher to join!</small></div>`;

        joined.forEach(code => {
            const cls = classrooms.find(c => c.classCode === code);
            if (cls && cls.students && cls.students.includes(user.username)) {
                listDiv.innerHTML += `
                    <div class="class-card" onclick="openSingleClass('${cls.classCode}', 'student')">
                        <div class="class-card-title">${cls.className}</div>
                        <div class="class-card-meta">Teacher: @${cls.adminName} &nbsp;·&nbsp; ${cls.posts ? cls.posts.length : 0} posts</div>
                    </div>`;
            }
        });
    }
}

function openSingleClass(code, role) {
    activeClassCode = code;
    const cls = JSON.parse(localStorage.getItem('classrooms')).find(c => c.classCode === code);

    if (role === 'admin') {
        document.getElementById('admin-class-list-view').classList.add('hidden');
        document.getElementById('admin-single-class-view').classList.remove('hidden');
        document.getElementById('single-class-title').innerText = cls.className;
        document.getElementById('single-class-code').innerText = cls.classCode;
        renderAdminClassData(cls);
    } else {
        document.getElementById('student-class-list-view').classList.add('hidden');
        document.getElementById('student-single-class-view').classList.remove('hidden');
        document.getElementById('student-class-title').innerText = cls.className;
        renderStudentClassFeed(cls);
    }
}

function closeSingleClass() { activeClassCode = null; renderClassroomsList(); }

function copyCode() {
    const code = document.getElementById('single-class-code').innerText;
    navigator.clipboard.writeText(code).then(() => {
        showToast(`Class code "${code}" copied to clipboard! 📋`, 'success');
    }).catch(() => {
        showToast(`Code: ${code} — copy manually`, 'info');
    });
}

function createClass() {
    const name = document.getElementById('new-class-name').value.trim();
    if (!name) { showToast('Please enter a classroom name', 'error'); return; }
    const user = JSON.parse(localStorage.getItem('currentUser'));
    let classrooms = JSON.parse(localStorage.getItem('classrooms')) || [];
    const code = "KL-" + Math.floor(1000 + Math.random() * 9000);
    classrooms.push({ classCode: code, className: name, adminName: user.username, students: [], requests: [], posts: [] });
    localStorage.setItem('classrooms', JSON.stringify(classrooms));
    document.getElementById('new-class-name').value = '';
    renderClassroomsList();
    showToast(`Classroom "${name}" created! Code: ${code} 🏫`, 'success', 4500);
}

function toggleAdminTabs(tab, btn) {
    document.querySelectorAll('.class-tab-content').forEach(el => el.classList.add('hidden'));
    document.getElementById(`tab-${tab}`).classList.remove('hidden');
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active-tab'));
    if (btn) btn.classList.add('active-tab');
}

function renderAdminClassData(cls) {
    const reqs = cls.requests || [];
    const stus = cls.students || [];
    const posts = cls.posts || [];

    // Requests
    const reqList = document.getElementById('admin-request-list');
    reqList.innerHTML = reqs.length ? '' : '<li style="background:transparent; border:none; color:var(--text-muted); text-align:center; padding:20px 0;">No pending requests</li>';
    reqs.forEach(req => {
        reqList.innerHTML += `<li>
            <span>@${req}</span>
            <div style="display:flex; gap:6px;">
                <button class="btn-small btn-accept" onclick="acceptStudent('${req}')">✓ Accept</button>
                <button class="btn-small btn-remove" onclick="denyStudent('${req}')">✕ Deny</button>
            </div>
        </li>`;
    });

    // Students
    const stuList = document.getElementById('admin-student-list');
    stuList.innerHTML = stus.length ? '' : '<li style="background:transparent; border:none; color:var(--text-muted); text-align:center; padding:20px 0;">No students enrolled yet</li>';
    stus.forEach(stu => {
        const grad = getAvatarGradient(stu);
        stuList.innerHTML += `<li>
            <div style="display:flex; align-items:center; gap:10px;">
                <div class="avatar-sm" style="background:${grad}; width:30px; height:30px; font-size:13px;">${stu.charAt(0).toUpperCase()}</div>
                <span>@${stu}</span>
            </div>
            <button class="btn-small btn-remove" onclick="removeStudent('${stu}')">Remove</button>
        </li>`;
    });

    // Posts feed
    const feedDiv = document.getElementById('admin-class-feed');
    feedDiv.innerHTML = posts.length ? '' : '<div class="empty-state" style="padding:30px 0;"><div class="empty-icon">📋</div><p>No posts yet</p></div>';
    posts.slice().reverse().forEach(post => {
        const isAnnounce = post.type === 'announcement';
        let subHTML = '';
        if (!isAnnounce) {
            const subs = post.submissions || [];
            const submittedUsers = subs.map(s => s.user);
            const notSubmitted = stus.filter(s => !submittedUsers.includes(s));
            let subList = subs.map(s => `<div class="sub-item"><span>@${s.user}</span> <a href="${s.link}" target="_blank" style="color:var(--primary);">View ↗</a></div>`).join('') || '<p style="font-size:13px; color:var(--text-muted);">None yet</p>';
            let notSubList = notSubmitted.map(u => `<div class="sub-item" style="color:var(--danger);">@${u}</div>`).join('') || '<p style="font-size:13px; color:var(--text-muted);">All submitted!</p>';
            subHTML = `<div class="submission-split hidden" id="post-details-${post.id}">
                <div class="sub-col"><h4 style="margin-bottom:8px; color:var(--success);">✅ Submitted (${subs.length})</h4>${subList}</div>
                <div class="sub-col"><h4 style="margin-bottom:8px; color:var(--danger);">❌ Pending (${notSubmitted.length})</h4>${notSubList}</div>
            </div>`;
        }
        feedDiv.innerHTML += `
            <div class="class-post-card ${isAnnounce ? 'announcement' : 'assignment'}" onclick="${isAnnounce ? '' : `toggleDetails(${post.id})`}">
                <div class="class-post-type">${isAnnounce ? '📢 Announcement' : '📝 Assignment'} · ${post.time || 'Just now'}</div>
                <div class="class-post-title">${post.title}</div>
                ${subHTML}
            </div>`;
    });
}

function acceptStudent(username) {
    let classrooms = JSON.parse(localStorage.getItem('classrooms'));
    let cls = classrooms.find(c => c.classCode === activeClassCode);
    cls.requests = cls.requests.filter(u => u !== username);
    cls.students.push(username);

    let users = JSON.parse(localStorage.getItem('users'));
    let dbUser = users.find(u => u.username === username);
    if (dbUser) {
        if (!dbUser.joinedClasses) dbUser.joinedClasses = [];
        if (!dbUser.joinedClasses.includes(activeClassCode)) dbUser.joinedClasses.push(activeClassCode);
    }

    localStorage.setItem('classrooms', JSON.stringify(classrooms));
    localStorage.setItem('users', JSON.stringify(users));
    showToast(`@${username} added to class! ✅`, 'success');
    openSingleClass(activeClassCode, 'admin');
}

function denyStudent(username) {
    let classrooms = JSON.parse(localStorage.getItem('classrooms'));
    let cls = classrooms.find(c => c.classCode === activeClassCode);
    cls.requests = cls.requests.filter(u => u !== username);
    localStorage.setItem('classrooms', JSON.stringify(classrooms));
    showToast(`Request from @${username} denied`, 'info');
    openSingleClass(activeClassCode, 'admin');
}

function removeStudent(username) {
    showConfirm(`Remove @${username} from this classroom?`, () => {
        let classrooms = JSON.parse(localStorage.getItem('classrooms'));
        let cls = classrooms.find(c => c.classCode === activeClassCode);
        cls.students = cls.students.filter(u => u !== username);
        localStorage.setItem('classrooms', JSON.stringify(classrooms));
        showToast(`@${username} removed from class`, 'info');
        openSingleClass(activeClassCode, 'admin');
    });
}

function createClassPost() {
    const title = document.getElementById('class-post-title').value.trim();
    const type = document.getElementById('post-type').value;
    if (!title) { showToast('Please enter a post title', 'error'); return; }

    let classrooms = JSON.parse(localStorage.getItem('classrooms'));
    let cls = classrooms.find(c => c.classCode === activeClassCode);
    if (!cls.posts) cls.posts = [];
    cls.posts.push({ id: Date.now(), type, title, time: 'Just now', submissions: [] });
    localStorage.setItem('classrooms', JSON.stringify(classrooms));
    document.getElementById('class-post-title').value = '';
    showToast(`${type === 'announcement' ? 'Announcement' : 'Assignment'} posted to class! 📢`, 'success');
    openSingleClass(activeClassCode, 'admin');
}

function toggleDetails(postId) {
    const el = document.getElementById(`post-details-${postId}`);
    if (el) el.classList.toggle('hidden');
}

function requestJoinClass() {
    const code = document.getElementById('join-class-code').value.trim().toUpperCase();
    const user = JSON.parse(localStorage.getItem('currentUser'));
    let classrooms = JSON.parse(localStorage.getItem('classrooms')) || [];
    let cls = classrooms.find(c => c.classCode === code);

    if (!cls) { showToast('Invalid class code. Check with your teacher!', 'error'); return; }
    if (!cls.students) cls.students = [];
    if (!cls.requests) cls.requests = [];
    if (cls.students.includes(user.username)) { showToast("You're already in this class!", 'warning'); return; }
    if (cls.requests.includes(user.username)) { showToast('Request already sent. Waiting for approval!', 'info'); return; }

    cls.requests.push(user.username);
    let allUsers = JSON.parse(localStorage.getItem('users'));
    let dbUser = allUsers.find(u => u.username === user.username);
    if (!dbUser.joinedClasses) dbUser.joinedClasses = [];
    if (!dbUser.joinedClasses.includes(code)) dbUser.joinedClasses.push(code);
    if (!user.joinedClasses) user.joinedClasses = [];
    if (!user.joinedClasses.includes(code)) user.joinedClasses.push(code);

    localStorage.setItem('classrooms', JSON.stringify(classrooms));
    localStorage.setItem('users', JSON.stringify(allUsers));
    localStorage.setItem('currentUser', JSON.stringify(user));
    document.getElementById('join-class-code').value = '';
    showToast(`Join request sent to ${cls.className}! Waiting for teacher approval 📩`, 'success', 4000);
    renderClassroomsList();
}

function renderStudentClassFeed(cls) {
    const feed = document.getElementById('student-class-feed');
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const posts = cls.posts || [];

    feed.innerHTML = posts.length ? '' : `<div class="empty-state"><div class="empty-icon">📋</div><p>No posts yet</p><small>Your teacher hasn't posted anything yet</small></div>`;

    posts.slice().reverse().forEach(post => {
        if (post.type === 'announcement') {
            feed.innerHTML += `<div class="class-post-card announcement">
                <div class="class-post-type">📢 Announcement · ${post.time || 'Just now'}</div>
                <div class="class-post-title">${post.title}</div>
            </div>`;
        } else {
            const subs = post.submissions || [];
            const mySubmission = subs.find(s => s.user === user.username);
            let actionHTML = mySubmission
                ? `<div style="margin-top:12px; padding-top:12px; border-top:1px solid var(--border);">
                     <span style="color:var(--success); font-weight:700; font-size:13px;">✅ Submitted:</span>
                     <a href="${mySubmission.link}" target="_blank" style="color:var(--primary); font-size:13px; margin-left:8px;">${mySubmission.link}</a>
                   </div>`
                : `<div style="margin-top:12px; padding-top:12px; border-top:1px solid var(--border);" onclick="event.stopPropagation()">
                     <p style="font-size:13px; color:var(--text-muted); margin-bottom:8px;">Submit your GitHub / deployment link:</p>
                     <div style="display:flex; gap:10px;">
                         <input type="url" id="sub-link-${post.id}" maxlength="100" class="light-input" placeholder="https://github.com/..." style="margin-bottom:0;">
                         <button class="primary-btn" onclick="submitProjectLink(${post.id})">Submit</button>
                     </div>
                   </div>`;

            feed.innerHTML += `<div class="class-post-card assignment">
                <div class="class-post-type">📝 Assignment · ${post.time || 'Just now'}</div>
                <div class="class-post-title">${post.title}</div>
                ${actionHTML}
            </div>`;
        }
    });
}

function submitProjectLink(postId) {
    const link = document.getElementById(`sub-link-${postId}`).value.trim();
    if (!link) { showToast('Please paste your project link', 'error'); return; }
    if (link.length > 100) { showToast('Link must be under 100 characters', 'warning'); return; }
    if (!link.startsWith('http')) { showToast('Please enter a valid URL starting with http', 'warning'); return; }

    const user = JSON.parse(localStorage.getItem('currentUser'));
    let classrooms = JSON.parse(localStorage.getItem('classrooms'));
    let cls = classrooms.find(c => c.classCode === activeClassCode);
    let post = cls.posts.find(p => p.id === postId);
    if (!post.submissions) post.submissions = [];
    post.submissions.push({ user: user.username, link });
    localStorage.setItem('classrooms', JSON.stringify(classrooms));
    logActivity(`<strong>@${user.username}</strong> submitted "${post.title}"`);
    showToast('Project submitted successfully! 🎉', 'success');
    openSingleClass(activeClassCode, 'student');
}

// ========================
//  10. RIGHT PANEL
// ========================
function updateRightPanel() {
    const projects = JSON.parse(localStorage.getItem('projects')) || [];

    // Trending tags
    const tagCount = {};
    projects.forEach(p => (p.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; }));
    const sortedTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 6);

    const trendingDiv = document.getElementById('trending-tags');
    if (sortedTags.length === 0) {
        trendingDiv.innerHTML = '<p class="muted-text" style="font-size:13px;">No tags yet. Post a project!</p>';
    } else {
        trendingDiv.innerHTML = sortedTags.map(([tag, count], i) =>
            `<div class="trending-item" onclick="filterByTagFromPost('${tag}')">
                <span class="trending-tag">#${tag}</span>
                <span class="trending-count">${count} post${count > 1 ? 's' : ''}</span>
            </div>`
        ).join('');
    }

    // Activity
    renderActivity();
}

function logActivity(htmlText) {
    let activity = JSON.parse(localStorage.getItem('activity')) || [];
    activity.unshift({ text: htmlText, time: 'just now' });
    activity = activity.slice(0, 8);
    localStorage.setItem('activity', JSON.stringify(activity));
    renderActivity();
}

function renderActivity() {
    const actDiv = document.getElementById('activity-feed');
    if (!actDiv) return;
    const activity = JSON.parse(localStorage.getItem('activity')) || [];
    if (activity.length === 0) {
        actDiv.innerHTML = '<p class="muted-text" style="font-size:13px;">No recent activity.</p>';
        return;
    }
    actDiv.innerHTML = activity.slice(0, 5).map(a =>
        `<div class="activity-item">${a.text} <span style="float:right; color:var(--text-muted); font-size:11px;">${a.time}</span></div>`
    ).join('');
}

// ========================
//  11. SESSION MANAGEMENT
// ========================
function ensureActivityListeners() {
    if (activityListenersAttached) return;
    ['click', 'keydown', 'mousemove', 'scroll', 'touchstart'].forEach(e => {
        window.addEventListener(e, resetSessionTimer, { passive: true });
    });
    activityListenersAttached = true;
}

function startSessionTimer() { resetSessionTimer(); }
function stopSessionTimer() { if (sessionTimerId) { clearTimeout(sessionTimerId); sessionTimerId = null; } }
function resetSessionTimer() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user) { stopSessionTimer(); return; }
    stopSessionTimer();
    sessionTimerId = setTimeout(() => {
        localStorage.removeItem('currentUser');
        activeClassCode = null; currentChatUser = null;
        checkAuth();
        showToast('Session ended due to inactivity. Sign in again.', 'warning', 5000);
    }, SESSION_TIMEOUT_MS);
}

// ========================
//  12. AUTH
// ========================
function openAuth(type) {
    document.getElementById('auth-modal').classList.remove('hidden');
    const isLogin = type === 'login';
    document.getElementById('auth-title').innerText = isLogin ? 'Welcome Back' : 'Create Account';
    document.getElementById('auth-subtitle').innerText = isLogin
        ? 'Sign in to continue to KL DESK'
        : 'Join the student collaboration platform';
    document.getElementById('form-login').classList.toggle('hidden', !isLogin);
    document.getElementById('form-register').classList.toggle('hidden', isLogin);
    if (isLogin) {
        document.getElementById('login-username').value = 'student';
        document.getElementById('login-password').value = '123';
    }
}

function closeAuth() { document.getElementById('auth-modal').classList.add('hidden'); }

function loginUser() {
    const u = document.getElementById('login-username').value.trim();
    const p = document.getElementById('login-password').value.trim();
    if (!u || !p) { showToast('Please fill all fields', 'error'); return; }

    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(x => x.username === u && x.pass === p);
    if (user) {
        localStorage.setItem('currentUser', JSON.stringify(user));
        closeAuth();
        checkAuth();
        showToast(`Welcome back, @${user.username}! 👋`, 'success');
    } else {
        showToast('Invalid username or password', 'error');
        document.getElementById('login-password').value = '';
        document.getElementById('login-password').focus();
    }
}

function registerUser() {
    const u = document.getElementById('reg-username').value.trim();
    const p = document.getElementById('reg-password').value.trim();
    const r = document.getElementById('reg-role').value;
    if (!u || !p) { showToast('Please fill all fields', 'error'); return; }
    if (u.length < 3) { showToast('Username must be at least 3 characters', 'error'); return; }
    if (p.length < 3) { showToast('Password must be at least 3 characters', 'error'); return; }
    if (!/^[a-zA-Z0-9_]+$/.test(u)) { showToast('Username can only contain letters, numbers, and underscores', 'error'); return; }

    let users = JSON.parse(localStorage.getItem('users')) || [];
    if (users.find(x => x.username === u)) { showToast('Username already taken! Try another.', 'error'); return; }

    const newUser = { username: u, pass: p, role: r, joinedClasses: [], bio: '' };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    showToast('Account created! Sign in to get started 🎉', 'success');
    openAuth('login');
    document.getElementById('login-username').value = u;
    document.getElementById('login-password').value = '';
}

function logout() {
    showConfirm('Are you sure you want to sign out?', () => {
        localStorage.removeItem('currentUser');
        activeClassCode = null;
        currentChatUser = null;
        composeExpanded = false;
        selectedPostTags = [];
        checkAuth();
        showToast('Signed out. See you soon! 👋', 'info');
    });
}

function toggleProfileMenu() {
    const menu = document.getElementById('profile-menu');
    menu.classList.toggle('hidden');
    document.addEventListener('click', function closeMenu(e) {
        if (!document.getElementById('user-profile').contains(e.target)) {
            menu.classList.add('hidden');
            document.removeEventListener('click', closeMenu);
        }
    });
}

// ========================
//  13. RIPPLE EFFECT
// ========================
function initRippleEffect() {
    document.addEventListener('click', function (e) {
        const btn = e.target.closest('.primary-btn, .danger-btn');
        if (!btn) return;
        const ripple = document.createElement('span');
        ripple.className = 'ripple-effect';
        const rect = btn.getBoundingClientRect();
        ripple.style.left = `${e.clientX - rect.left - 6}px`;
        ripple.style.top = `${e.clientY - rect.top - 6}px`;
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    });
}
