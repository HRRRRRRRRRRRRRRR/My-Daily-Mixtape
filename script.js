// [1] 데이터 초기화 및 상태 관리
let allData = JSON.parse(localStorage.getItem('mixtape_all_data')) || {};
let currentNavDate = new Date();
let selectedDate = '';
let tracks = [];

const themes = {
    green: { main: '#1DB954', accent: '#1DB954' },
    purple: { main: '#9D4EDD', accent: '#9D4EDD' },
    blue: { main: '#4169E1', accent: '#4169E1' },
    pink: { main: '#FF6584', accent: '#FF6584' }
};

// [2] 유틸리티 함수: 날짜 키 생성 (중요: 형식을 하나로 통일)
const formatDateKey = (year, month, day) => `${year}-${month}-${day}`;

// [3] 초기 설정 및 테마 적용
const applySettings = () => {
    const mode = localStorage.getItem('mixtape_mode') || 'dark';
    const themeName = localStorage.getItem('mixtape_theme') || 'green';
    document.documentElement.setAttribute('data-mode', mode);
    document.getElementById('mode-toggle-btn').textContent = mode === 'dark' ? '☀️' : '🌙';
    
    const theme = themes[themeName];
    document.documentElement.style.setProperty('--main-color', theme.main);
    document.documentElement.style.setProperty('--accent-color', theme.accent);
    
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === themeName);
    });
};

// [4] 캘린더 렌더링
const renderCalendar = () => {
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';
    const year = currentNavDate.getFullYear();
    const month = currentNavDate.getMonth();
    document.getElementById('month-title').textContent = `${year}년 ${month + 1}월`;

    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();

    // 빈 칸 생성
    for (let i = 0; i < firstDay; i++) {
        grid.innerHTML += `<li class="day empty"></li>`;
    }

    // 날짜 생성
    for (let i = 1; i <= lastDate; i++) {
        const dateStr = formatDateKey(year, month + 1, i);
        const dayData = allData[dateStr] || [];
        const isComp = dayData.length > 0 && dayData.every(t => t.completed);
        const hasImp = dayData.some(t => t.important);
        
        const li = document.createElement('li');
        li.className = `day ${dayData.length > 0 ? (isComp ? 'completed' : 'partial') : ''}`;
        
        // 오늘 날짜 표시
        const today = new Date();
        if(year === today.getFullYear() && month === today.getMonth() && i === today.getDate()) {
            li.classList.add('today');
        }

        li.innerHTML = `${i} ${hasImp ? '<span class="star-marker">★</span>' : ''}`;
        li.onclick = () => openTodo(dateStr, i, year, month + 1);
        grid.appendChild(li);
    }
    updateUncompletedBadge();
};

// [5] 할 일 페이지 열기 및 플레이어 렌더링
const openTodo = (dateStr, day, year, month) => {
    selectedDate = dateStr;
    tracks = allData[dateStr] || [];
    document.getElementById('current-date').textContent = `${year}년 ${month}월 ${day}일`;
    document.getElementById('calendar-view').classList.add('hidden');
    document.getElementById('todo-view').classList.remove('hidden');
    renderPlayer();
};

const renderPlayer = () => {
    const list = document.getElementById('playlist');
    list.innerHTML = '';
    let completedCount = 0;

    tracks.forEach((t, i) => {
        if (t.completed) completedCount++;
        const li = document.createElement('li');
        li.className = `track ${t.completed ? 'checked' : ''}`;
        li.innerHTML = `
            <button class="play-btn" onclick="handleToggleTrack(${i})"></button>
            <span class="track-title">${t.text}</span>
            <button class="star-btn" onclick="handleToggleImportant(${i})">${t.important ? '⭐' : '☆'}</button>
            <button class="delete-btn" onclick="handleDeleteTrack(${i})">✕</button>
        `;
        list.appendChild(li);
    });

    const progress = tracks.length ? Math.round((completedCount / tracks.length) * 100) : 0;
    document.getElementById('progress-fill').style.width = progress + '%';
    
    allData[selectedDate] = tracks;
    saveData();
    document.getElementById('empty-state').classList.toggle('hidden', tracks.length > 0);
    updateUncompletedBadge();
};

// [6] 아카이브(중요/미완료) 렌더링
const renderArchive = (type) => {
    const container = document.getElementById('archive-list-container');
    const emptyState = document.getElementById('archive-empty-state');
    const title = document.getElementById('archive-title');
    
    container.innerHTML = '';
    title.textContent = type === 'imp' ? 'Important Tracks' : 'Uncompleted Tracks';
    
    let found = false;
    const sortedDates = Object.keys(allData).sort((a, b) => new Date(a) - new Date(b));

    sortedDates.forEach(date => {
        const filtered = allData[date]
            .map((t, i) => ({...t, originIdx: i}))
            .filter(t => type === 'imp' ? t.important : !t.completed);

        if(filtered.length > 0) {
            found = true;
            const group = document.createElement('div');
            group.className = 'archive-group';
            group.innerHTML = `<h3 style="color:var(--main-color); margin:20px 0 10px; font-size:14px; border-bottom:1px solid var(--border-color); padding-bottom:5px;">${date}</h3>`;
            
            filtered.forEach(t => {
                const item = document.createElement('div');
                item.className = `track ${t.completed ? 'checked' : ''}`;
                item.innerHTML = `
                    <button class="play-btn" onclick="handleToggleArchiveItem('${date}', ${t.originIdx}, '${type}')"></button>
                    <span class="track-title">${t.important ? '⭐' : ''} ${t.text}</span>
                `;
                group.appendChild(item);
            });
            container.appendChild(group);
        }
    });
    
    emptyState.classList.toggle('hidden', found);
    emptyState.innerHTML = found ? '' : `<p>트랙이 비어있습니다. 🎵</p>`;
};

// [7] 이벤트 핸들러 (포트폴리오용 전문 용어 사용)
window.handleToggleTrack = (i) => {
    tracks[i].completed = !tracks[i].completed;
    renderPlayer();
    if(tracks.length > 0 && tracks.every(t => t.completed)) shootConfetti();
};

window.handleToggleImportant = (i) => {
    tracks[i].important = !tracks[i].important;
    renderPlayer();
};

window.handleDeleteTrack = (i) => {
    if(confirm('이 트랙을 삭제할까요?')) {
        tracks.splice(i, 1);
        renderPlayer();
    }
};

window.handleToggleArchiveItem = (date, idx, type) => {
    allData[date][idx].completed = !allData[date][idx].completed;
    saveData();
    renderArchive(type);
    if(allData[date].every(t => t.completed)) shootConfetti();
};

const updateUncompletedBadge = () => {
    let total = 0;
    Object.values(allData).forEach(dayTasks => {
        total += dayTasks.filter(t => !t.completed).length;
    });
    const badge = document.getElementById('uncompleted-badge');
    if (total > 0) {
        badge.textContent = total > 99 ? '99+' : total;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
};

const saveData = () => {
    localStorage.setItem('mixtape_all_data', JSON.stringify(allData));
};

const shootConfetti = () => {
    const colors = ['#1DB954', '#FF6584', '#FFD700', '#00D0FF', '#FFFFFF', '#9D4EDD'];
    for (let i = 0; i < 40; i++) {
        const c = document.createElement('div');
        c.className = 'confetti';
        c.style.left = Math.random() * 100 + 'vw';
        c.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        c.style.animationDuration = (Math.random() * 2 + 1) + 's';
        document.body.appendChild(c);
        setTimeout(() => c.remove(), 3000);
    }
};

// [8] 초기화 이벤트 바인딩
const initEvents = () => {
    document.getElementById('track-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAddTrack();
    });
    
    document.getElementById('add-btn').onclick = () => handleAddTrack();

    const handleAddTrack = () => {
        const input = document.getElementById('track-input');
        const val = input.value.trim();
        if(!val) return;
        tracks.push({text: val, completed: false, important: false});
        input.value = '';
        renderPlayer();
    };

    document.getElementById('mode-toggle-btn').onclick = () => {
        const m = localStorage.getItem('mixtape_mode') === 'light' ? 'dark' : 'light';
        localStorage.setItem('mixtape_mode', m);
        applySettings();
    };

    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.onclick = () => {
            localStorage.setItem('mixtape_theme', btn.dataset.theme);
            applySettings();
        };
    });

    // 화면 전환 이벤트
    document.getElementById('back-btn').onclick = () => {
        document.getElementById('todo-view').classList.add('hidden');
        document.getElementById('calendar-view').classList.remove('hidden');
        renderCalendar();
    };

    document.getElementById('back-from-archive-btn').onclick = () => {
        document.getElementById('archive-view').classList.add('hidden');
        document.getElementById('calendar-view').classList.remove('hidden');
        renderCalendar();
    };

    document.getElementById('view-uncompleted-btn').onclick = () => {
        document.getElementById('calendar-view').classList.add('hidden');
        document.getElementById('archive-view').classList.remove('hidden');
        renderArchive('un');
    };

    document.getElementById('view-important-btn').onclick = () => {
        document.getElementById('calendar-view').classList.add('hidden');
        document.getElementById('archive-view').classList.remove('hidden');
        renderArchive('imp');
    };

    document.getElementById('prev-month-btn').onclick = () => {
        currentNavDate.setMonth(currentNavDate.getMonth() - 1);
        renderCalendar();
    };

    document.getElementById('next-month-btn').onclick = () => {
        currentNavDate.setMonth(currentNavDate.getMonth() + 1);
        renderCalendar();
    };
};

// 실행
applySettings();
initEvents();
renderCalendar();