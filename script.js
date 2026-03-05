// --- STATE MANAGEMENT (Local Storage) ---
let playerState = JSON.parse(localStorage.getItem('cs2_player_state')) || {
    xp: 0,
    aimCleared: false,
    utilCleared: false,
    streak: 0,
    lastLogin: null
};

const ranks = [
    { name: "Silver I", minXp: 0 },
    { name: "Gold Nova", minXp: 500 },
    { name: "Master Guardian", minXp: 1500 },
    { name: "Global Elite", minXp: 3000 }
];

function saveState() {
    localStorage.setItem('cs2_player_state', JSON.stringify(playerState));
    updateDashboard();
}

// --- INITIALIZATION ---
window.onload = () => {
    checkDailyStreak();
    updateDashboard();
};

function checkDailyStreak() {
    const today = new Date().toDateString();
    if (playerState.lastLogin !== today) {
        if (playerState.lastLogin === new Date(Date.now() - 86400000).toDateString()) {
            playerState.streak++; // Đăng nhập ngày hôm sau
        } else {
            playerState.streak = 1; // Mất chuỗi
        }
        playerState.lastLogin = today;
        saveState();
    }
}

function updateDashboard() {
    // Cập nhật Rank
    let currentRank = ranks[0].name;
    for (let r of ranks) {
        if (playerState.xp >= r.minXp) currentRank = r.name;
    }
    
    document.getElementById('user-rank').innerText = currentRank;
    document.getElementById('lb-your-rank').innerText = currentRank;
    document.getElementById('user-xp').innerText = playerState.xp;
    document.getElementById('user-streak').innerText = playerState.streak;

    // Cập nhật hệ thống Khóa (Locks)
    if (playerState.aimCleared) {
        document.getElementById('lock-util').style.display = 'none';
        document.getElementById('mission-status').innerText = "✅ Đã hoàn thành Aim Drill!";
        document.getElementById('mission-status').style.color = "#00ff00";
    }
    if (playerState.utilCleared) {
        document.getElementById('lock-strat').style.display = 'none';
    }
}

// --- TABS NAVIGATION ---
function showTab(tabId) {
    if (tabId === 'utility-exam' && !playerState.aimCleared) {
        alert("🔒 Bạn phải vượt qua Aim Drill (>90% chính xác) để mở khóa bài này!");
        return;
    }
    if (tabId === 'strategy-board' && !playerState.utilCleared) {
        alert("🔒 Bạn phải vượt qua Utility Exam để mở khóa chiến thuật IGL!");
        return;
    }

    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
}

// --- 1. AIM DRILL LOGIC ---
let aimCount = 0;
let aimHits = 0;
let aimMisses = 0;
let aimTimer;
const aimArena = document.getElementById('aim-arena');
const target = document.getElementById('target');

document.getElementById('start-aim-btn').addEventListener('click', () => {
    aimCount = 0; aimHits = 0; aimMisses = 0;
    document.getElementById('aim-stats').style.display = 'block';
    nextTarget();
});

aimArena.addEventListener('mousedown', (e) => {
    if (e.target.id !== 'target') {
        aimMisses++;
        updateAimStats();
    }
});

target.addEventListener('mousedown', (e) => {
    aimHits++;
    aimCount++;
    updateAimStats();
    if (aimCount >= 50) {
        endAimDrill();
    } else {
        nextTarget();
    }
});

function nextTarget() {
    target.style.display = 'block';
    // Random vị trí
    const maxX = aimArena.clientWidth - 30;
    const maxY = aimArena.clientHeight - 30;
    target.style.left = Math.random() * maxX + 'px';
    target.style.top = Math.random() * maxY + 'px';
}

function updateAimStats() {
    const totalClicks = aimHits + aimMisses;
    const acc = totalClicks === 0 ? 100 : Math.round((aimHits / totalClicks) * 100);
    document.getElementById('aim-count').innerText = aimCount;
    document.getElementById('aim-acc').innerText = acc;
}

function endAimDrill() {
    target.style.display = 'none';
    const totalClicks = aimHits + aimMisses;
    const acc = Math.round((aimHits / totalClicks) * 100);
    
    if (acc >= 90) {
        alert(`Chúc mừng! Độ chính xác: ${acc}%. Bạn được cộng 500 XP và mở khóa Utility Exam!`);
        playerState.aimCleared = true;
        playerState.xp += 500;
        saveState();
    } else {
        alert(`Thất bại! Độ chính xác của bạn là ${acc}%. Phải đạt >90% mới qua màn. Hãy làm lại!`);
    }
}

// --- 2. UTILITY EXAM LOGIC ---
const utilArena = document.getElementById('util-arena');
const utilTarget = document.getElementById('util-target');

utilArena.addEventListener('click', (e) => {
    // Kiểm tra xem click có trúng mục tiêu (ẩn) không
    const rect = utilTarget.getBoundingClientRect();
    const clickX = e.clientX;
    const clickY = e.clientY;

    // Cho phép sai số 5 pixel xung quanh mục tiêu
    const margin = 5;
    
    if (clickX >= rect.left - margin && clickX <= rect.right + margin &&
        clickY >= rect.top - margin && clickY <= rect.bottom + margin) {
        document.getElementById('util-result').innerText = "✅ Chính xác! Smoke đã che kín cửa sổ. (+300 XP)";
        document.getElementById('util-result').style.color = "#00ff00";
        if(!playerState.utilCleared) {
            playerState.utilCleared = true;
            playerState.xp += 300;
            saveState();
        }
    } else {
        document.getElementById('util-result').innerText = "❌ Thất bại, click lệch pixel! Đồng đội bạn đã chết vì Smoke hở!";
        document.getElementById('util-result').style.color = "#ff4655";
    }
});

// --- 3. STRATEGY BOARD LOGIC (Drag & Drop) ---
const smokeIcon = document.getElementById('smoke-icon');
const dropZone = document.getElementById('drop-zone');

smokeIcon.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', 'smoke');
});

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault(); // Cho phép thả
    dropZone.style.backgroundColor = "rgba(0, 255, 0, 0.3)"; // Hiệu ứng hover
});

dropZone.addEventListener('dragleave', () => {
    dropZone.style.backgroundColor = "rgba(0, 150, 255, 0.2)";
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('text/plain');
    if (data === 'smoke') {
        dropZone.appendChild(smokeIcon);
        smokeIcon.style.margin = "0";
        document.getElementById('strat-result').innerHTML = "✅ IGL Call cực hay! Bạn đã khóa mõm AWP địch ở Jungle. <strong>(+1000 XP)</strong>";
        document.getElementById('strat-result').style.color = "#00ff00";
        playerState.xp += 1000;
        saveState();
    }
});
