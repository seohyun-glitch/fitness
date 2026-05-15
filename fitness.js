class FitnessApp {
    constructor() {
        this.workouts = JSON.parse(localStorage.getItem('fittrack_workouts')) || [];
        this.editingId = null;
        this.charts = {};

        if (this.workouts.length === 0) this.loadSampleData();

        this.initElements();
        this.bindEvents();
        this.showSection('dashboard');
    }

    // ─── Sample Data ───
    loadSampleData() {
        const types = ['running','cycling','swimming','weight_training','yoga','hiking'];
        const now = new Date();
        const samples = [];
        for (let i = 0; i < 25; i++) {
            const d = new Date(now);
            d.setDate(d.getDate() - Math.floor(i * 1.3));
            const type = types[Math.floor(Math.random() * types.length)];
            samples.push({
                id: Date.now().toString() + i,
                type,
                date: d.toISOString().split('T')[0],
                duration: 20 + Math.floor(Math.random() * 70),
                calories: 100 + Math.floor(Math.random() * 500),
                intensity: ['low','medium','high'][Math.floor(Math.random() * 3)],
                notes: ''
            });
        }
        this.workouts = samples;
        this.saveData();
    }

    // ─── Constants ───
    typeLabels = { running:'러닝', cycling:'사이클링', swimming:'수영', weight_training:'웨이트', yoga:'요가', hiking:'등산', other:'기타' };
    typeIcons = { running:'🏃', cycling:'🚴', swimming:'🏊', weight_training:'🏋️', yoga:'🧘', hiking:'🥾', other:'⚡' };
    intensityLabels = { low:'낮음', medium:'보통', high:'높음' };

    // ─── Init ───
    initElements() {
        this.sections = { dashboard: document.getElementById('sectionDashboard'), log: document.getElementById('sectionLog'), insights: document.getElementById('sectionInsights') };
        this.navItems = document.querySelectorAll('.nav-item[data-section]');
        this.modal = document.getElementById('workoutModal');
        this.form = document.getElementById('workoutForm');
        this.sidebar = document.querySelector('.sidebar');
        this.sidebarOverlay = document.getElementById('sidebarOverlay');
    }

    bindEvents() {
        // Navigation
        this.navItems.forEach(btn => btn.addEventListener('click', () => this.showSection(btn.dataset.section)));
        document.getElementById('viewAllLogBtn').addEventListener('click', () => this.showSection('log'));

        // Modal
        document.getElementById('addWorkoutBtn').addEventListener('click', () => this.openModal());
        document.getElementById('closeModalBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelModalBtn').addEventListener('click', () => this.closeModal());
        this.modal.addEventListener('click', e => { if (e.target === this.modal) this.closeModal(); });
        this.form.addEventListener('submit', e => this.handleSubmit(e));

        // Filters
        ['filterType','filterIntensity','filterDateFrom','filterDateTo','sortBy'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => this.renderLog());
        });

        // Chart period
        document.querySelectorAll('.period-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderCalorieChart(btn.dataset.period);
            });
        });

        // Reset
        document.getElementById('resetDataBtn').addEventListener('click', () => {
            if (confirm('모든 운동 데이터를 삭제하시겠습니까?')) {
                this.workouts = [];
                this.saveData();
                this.loadSampleData();
                this.refreshAll();
            }
        });

        // Mobile menu
        document.getElementById('mobileMenuBtn').addEventListener('click', () => this.toggleMobileMenu());
        this.sidebarOverlay.addEventListener('click', () => this.toggleMobileMenu());
    }

    // ─── Navigation ───
    showSection(name) {
        Object.values(this.sections).forEach(s => s.classList.remove('active-section'));
        this.sections[name].classList.add('active-section');
        this.navItems.forEach(n => n.classList.toggle('active', n.dataset.section === name));

        const titles = { dashboard: ['대시보드','운동 현황을 한눈에 확인하세요'], log: ['운동 기록','모든 운동 기록을 관리하세요'], insights: ['인사이트','운동 데이터에서 얻은 분석 결과'] };
        document.getElementById('pageTitle').textContent = titles[name][0];
        document.getElementById('pageSubtitle').textContent = titles[name][1];

        if (name === 'dashboard') this.renderDashboard();
        else if (name === 'log') this.renderLog();
        else if (name === 'insights') this.renderInsights();

        // Close mobile menu
        this.sidebar.classList.remove('open');
        this.sidebarOverlay.classList.add('hidden');
    }

    toggleMobileMenu() {
        this.sidebar.classList.toggle('open');
        this.sidebarOverlay.classList.toggle('hidden');
    }

    // ─── Data ───
    saveData() { localStorage.setItem('fittrack_workouts', JSON.stringify(this.workouts)); }

    refreshAll() {
        const active = document.querySelector('.nav-item.active');
        if (active) this.showSection(active.dataset.section);
    }

    // ─── Modal ───
    openModal(id = null) {
        this.editingId = id;
        document.getElementById('modalTitle').textContent = id ? '운동 수정' : '운동 기록하기';
        this.form.reset();
        document.querySelector('input[name="intensity"][value="medium"]').checked = true;
        document.getElementById('inputDate').value = new Date().toISOString().split('T')[0];

        if (id) {
            const w = this.workouts.find(x => x.id === id);
            if (w) {
                document.getElementById('inputType').value = w.type;
                document.getElementById('inputDate').value = w.date;
                document.getElementById('inputDuration').value = w.duration;
                document.getElementById('inputCalories').value = w.calories;
                document.getElementById('inputNotes').value = w.notes || '';
                const radio = document.querySelector(`input[name="intensity"][value="${w.intensity}"]`);
                if (radio) radio.checked = true;
            }
        }
        this.modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    closeModal() {
        this.modal.classList.add('hidden');
        document.body.style.overflow = '';
        this.editingId = null;
    }

    handleSubmit(e) {
        e.preventDefault();
        const data = {
            type: document.getElementById('inputType').value,
            date: document.getElementById('inputDate').value,
            duration: parseInt(document.getElementById('inputDuration').value),
            calories: parseInt(document.getElementById('inputCalories').value) || 0,
            intensity: document.querySelector('input[name="intensity"]:checked').value,
            notes: document.getElementById('inputNotes').value.trim()
        };

        if (this.editingId) {
            const idx = this.workouts.findIndex(w => w.id === this.editingId);
            if (idx !== -1) this.workouts[idx] = { ...this.workouts[idx], ...data };
        } else {
            this.workouts.push({ id: Date.now().toString(), ...data });
        }

        this.saveData();
        this.closeModal();
        this.refreshAll();
    }

    deleteWorkout(id) {
        if (confirm('이 운동 기록을 삭제하시겠습니까?')) {
            this.workouts = this.workouts.filter(w => w.id !== id);
            this.saveData();
            this.refreshAll();
        }
    }

    // ─── Dashboard ───
    renderDashboard() {
        this.renderStats();
        this.renderCalorieChart('week');
        this.renderTypeChart();
        this.renderRecentList();
    }

    renderStats() {
        const total = this.workouts.length;
        const totalCal = this.workouts.reduce((s, w) => s + w.calories, 0);
        const avgDur = total ? Math.round(this.workouts.reduce((s, w) => s + w.duration, 0) / total) : 0;

        document.getElementById('valTotalWorkouts').textContent = total;
        document.getElementById('valTotalCalories').innerHTML = `${totalCal.toLocaleString()} <small>kcal</small>`;
        document.getElementById('valAvgDuration').innerHTML = `${avgDur} <small>분</small>`;
        document.getElementById('valStreak').innerHTML = `${this.calcStreak()} <small>일</small>`;
    }

    calcStreak() {
        if (!this.workouts.length) return 0;
        const dates = [...new Set(this.workouts.map(w => w.date))].sort().reverse();
        let streak = 0;
        const today = new Date(); today.setHours(0,0,0,0);

        for (let i = 0; i < dates.length; i++) {
            const check = new Date(today);
            check.setDate(check.getDate() - i);
            const checkStr = check.toISOString().split('T')[0];
            if (dates.includes(checkStr)) streak++;
            else break;
        }
        return streak;
    }

    renderCalorieChart(period) {
        const ctx = document.getElementById('calorieChart').getContext('2d');
        if (this.charts.calorie) this.charts.calorie.destroy();

        const days = period === 'week' ? 7 : 30;
        const labels = [];
        const data = [];
        const today = new Date(); today.setHours(0,0,0,0);

        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const dayLabel = d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
            labels.push(dayLabel);
            const dayCal = this.workouts.filter(w => w.date === dateStr).reduce((s, w) => s + w.calories, 0);
            data.push(dayCal);
        }

        const gradient = ctx.createLinearGradient(0, 0, 0, 260);
        gradient.addColorStop(0, 'rgba(124, 92, 252, 0.3)');
        gradient.addColorStop(1, 'rgba(124, 92, 252, 0)');

        this.charts.calorie = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: '칼로리 (kcal)',
                    data,
                    borderColor: '#7c5cfc',
                    backgroundColor: gradient,
                    fill: true,
                    tension: 0.4,
                    pointRadius: period === 'week' ? 5 : 2,
                    pointBackgroundColor: '#7c5cfc',
                    pointBorderColor: '#0f1117',
                    pointBorderWidth: 2,
                    borderWidth: 2.5
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a5f73', font: { size: 11 }, maxTicksLimit: period === 'week' ? 7 : 10 } },
                    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a5f73', font: { size: 11 } }, beginAtZero: true }
                }
            }
        });
    }

    renderTypeChart() {
        const ctx = document.getElementById('typeChart').getContext('2d');
        if (this.charts.type) this.charts.type.destroy();

        const counts = {};
        this.workouts.forEach(w => { counts[w.type] = (counts[w.type] || 0) + 1; });

        const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const colors = ['#7c5cfc','#22d3ee','#ff8c42','#34d399','#f472b6','#fbbf24','#a78bfa'];

        this.charts.type = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: entries.map(([k]) => this.typeLabels[k] || k),
                datasets: [{ data: entries.map(([,v]) => v), backgroundColor: colors.slice(0, entries.length), borderColor: '#1a1d2e', borderWidth: 3 }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '65%',
                plugins: { legend: { position: 'bottom', labels: { color: '#8b8fa3', padding: 14, font: { size: 12 }, usePointStyle: true, pointStyleWidth: 10 } } }
            }
        });
    }

    renderRecentList() {
        const container = document.getElementById('recentWorkoutsList');
        const sorted = [...this.workouts].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

        if (!sorted.length) {
            container.innerHTML = '<div class="empty-state"><p>최근 운동 기록이 없습니다.</p></div>';
            return;
        }

        container.innerHTML = sorted.map(w => `
            <div class="recent-item">
                <div class="recent-type-icon">${this.typeIcons[w.type] || '⚡'}</div>
                <div class="recent-info">
                    <div class="recent-title">${this.typeLabels[w.type] || w.type}</div>
                    <div class="recent-meta">${w.date} · ${w.duration}분</div>
                </div>
                <div class="recent-cal">${w.calories} kcal</div>
            </div>
        `).join('');
    }

    // ─── Workout Log ───
    renderLog() {
        let filtered = [...this.workouts];
        const fType = document.getElementById('filterType').value;
        const fIntensity = document.getElementById('filterIntensity').value;
        const fFrom = document.getElementById('filterDateFrom').value;
        const fTo = document.getElementById('filterDateTo').value;
        const sort = document.getElementById('sortBy').value;

        if (fType !== 'all') filtered = filtered.filter(w => w.type === fType);
        if (fIntensity !== 'all') filtered = filtered.filter(w => w.intensity === fIntensity);
        if (fFrom) filtered = filtered.filter(w => w.date >= fFrom);
        if (fTo) filtered = filtered.filter(w => w.date <= fTo);

        if (sort === 'date_desc') filtered.sort((a, b) => b.date.localeCompare(a.date));
        else if (sort === 'date_asc') filtered.sort((a, b) => a.date.localeCompare(b.date));
        else if (sort === 'calories_desc') filtered.sort((a, b) => b.calories - a.calories);
        else if (sort === 'duration_desc') filtered.sort((a, b) => b.duration - a.duration);

        const tbody = document.getElementById('logTableBody');
        const empty = document.getElementById('logEmpty');
        const table = document.getElementById('logTable');

        if (!filtered.length) {
            tbody.innerHTML = '';
            table.style.display = 'none';
            empty.classList.remove('hidden');
            return;
        }

        table.style.display = '';
        empty.classList.add('hidden');

        tbody.innerHTML = filtered.map(w => `
            <tr>
                <td>${w.date}</td>
                <td><span class="type-badge">${this.typeIcons[w.type] || ''} ${this.typeLabels[w.type] || w.type}</span></td>
                <td>${w.duration}분</td>
                <td style="font-weight:700;color:var(--orange)">${w.calories} kcal</td>
                <td><span class="intensity-dot ${w.intensity}"></span>${this.intensityLabels[w.intensity]}</td>
                <td style="color:var(--text-secondary);max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${w.notes || '-'}</td>
                <td>
                    <div class="log-actions">
                        <button onclick="app.openModal('${w.id}')" title="수정">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="delete-btn" onclick="app.deleteWorkout('${w.id}')" title="삭제">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // ─── Insights ───
    renderInsights() {
        const grid = document.getElementById('insightsGrid');
        const empty = document.getElementById('insightsEmpty');
        const chartCard = document.getElementById('insightChartCard');

        if (this.workouts.length < 3) {
            grid.innerHTML = '';
            empty.classList.remove('hidden');
            chartCard.style.display = 'none';
            return;
        }

        empty.classList.add('hidden');
        chartCard.style.display = '';

        const insights = this.generateInsights();
        grid.innerHTML = insights.map(ins => `
            <div class="insight-card">
                <div class="insight-icon">${ins.icon}</div>
                <div class="insight-title">${ins.title}</div>
                <div class="insight-value">${ins.value}</div>
                <div class="insight-desc">${ins.desc}</div>
            </div>
        `).join('');

        this.renderWeeklyCompare();
    }

    generateInsights() {
        const w = this.workouts;
        const totalCal = w.reduce((s, x) => s + x.calories, 0);
        const avgCal = Math.round(totalCal / w.length);
        const avgDur = Math.round(w.reduce((s, x) => s + x.duration, 0) / w.length);

        // Most frequent type
        const typeCounts = {};
        w.forEach(x => typeCounts[x.type] = (typeCounts[x.type] || 0) + 1);
        const topType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0];

        // Best day
        const dayCals = {};
        w.forEach(x => { dayCals[x.date] = (dayCals[x.date] || 0) + x.calories; });
        const bestDay = Object.entries(dayCals).sort((a, b) => b[1] - a[1])[0];

        // This week vs last week
        const today = new Date(); today.setHours(0,0,0,0);
        const dayOfWeek = today.getDay() || 7;
        const thisWeekStart = new Date(today); thisWeekStart.setDate(today.getDate() - dayOfWeek + 1);
        const lastWeekStart = new Date(thisWeekStart); lastWeekStart.setDate(thisWeekStart.getDate() - 7);

        const thisWeek = w.filter(x => x.date >= thisWeekStart.toISOString().split('T')[0] && x.date < new Date(thisWeekStart.getTime() + 7*86400000).toISOString().split('T')[0]);
        const lastWeek = w.filter(x => x.date >= lastWeekStart.toISOString().split('T')[0] && x.date < thisWeekStart.toISOString().split('T')[0]);

        const thisWeekCal = thisWeek.reduce((s, x) => s + x.calories, 0);
        const lastWeekCal = lastWeek.reduce((s, x) => s + x.calories, 0);
        const calDiff = thisWeekCal - lastWeekCal;

        // High intensity ratio
        const highCount = w.filter(x => x.intensity === 'high').length;
        const highRatio = Math.round((highCount / w.length) * 100);

        return [
            { icon: '🔥', title: '평균 칼로리 소모', value: `${avgCal} kcal`, desc: `운동당 평균 ${avgCal}kcal을 소모하고 있습니다. 총 ${totalCal.toLocaleString()}kcal을 소모했어요.` },
            { icon: '⏱️', title: '평균 운동 시간', value: `${avgDur}분`, desc: `한 번 운동할 때 평균 ${avgDur}분 동안 운동합니다.` },
            { icon: '🏆', title: '가장 많이 한 운동', value: this.typeLabels[topType[0]], desc: `${this.typeLabels[topType[0]]}을(를) ${topType[1]}회 기록했습니다. 전체의 ${Math.round(topType[1]/w.length*100)}%를 차지해요.` },
            { icon: '📅', title: '최고 기록일', value: bestDay[0], desc: `이 날 총 ${bestDay[1]}kcal을 소모하며 가장 활발하게 운동했습니다.` },
            { icon: calDiff >= 0 ? '📈' : '📉', title: '주간 칼로리 변화', value: `${calDiff >= 0 ? '+' : ''}${calDiff} kcal`, desc: `이번 주 ${thisWeekCal}kcal vs 지난 주 ${lastWeekCal}kcal. ${calDiff >= 0 ? '좋은 추세를 유지하고 있어요!' : '더 분발해보세요!'}` },
            { icon: '💪', title: '고강도 운동 비율', value: `${highRatio}%`, desc: `전체 ${w.length}회 중 ${highCount}회가 고강도 운동입니다.` },
        ];
    }

    renderWeeklyCompare() {
        const ctx = document.getElementById('weeklyCompareChart').getContext('2d');
        if (this.charts.weeklyCompare) this.charts.weeklyCompare.destroy();

        const today = new Date(); today.setHours(0,0,0,0);
        const dayOfWeek = today.getDay() || 7;
        const thisWeekStart = new Date(today); thisWeekStart.setDate(today.getDate() - dayOfWeek + 1);
        const lastWeekStart = new Date(thisWeekStart); lastWeekStart.setDate(thisWeekStart.getDate() - 7);

        const dayNames = ['월','화','수','목','금','토','일'];
        const thisData = [], lastData = [];

        for (let i = 0; i < 7; i++) {
            const d1 = new Date(thisWeekStart); d1.setDate(d1.getDate() + i);
            const d2 = new Date(lastWeekStart); d2.setDate(d2.getDate() + i);
            const s1 = d1.toISOString().split('T')[0];
            const s2 = d2.toISOString().split('T')[0];
            thisData.push(this.workouts.filter(w => w.date === s1).reduce((s, w) => s + w.calories, 0));
            lastData.push(this.workouts.filter(w => w.date === s2).reduce((s, w) => s + w.calories, 0));
        }

        this.charts.weeklyCompare = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: dayNames,
                datasets: [
                    { label: '이번 주', data: thisData, backgroundColor: 'rgba(124,92,252,0.7)', borderRadius: 6, borderSkipped: false },
                    { label: '지난 주', data: lastData, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 6, borderSkipped: false }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#8b8fa3', font: { size: 12 }, usePointStyle: true, pointStyleWidth: 10 } } },
                scales: {
                    x: { grid: { display: false }, ticks: { color: '#5a5f73' } },
                    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5a5f73' }, beginAtZero: true }
                }
            }
        });
    }
}

// Global instance
const app = new FitnessApp();
