const API = '/api/todos';
let todos = [];
let filter = 'all';
let query = '';

const $ = (id) => document.getElementById(id);
const form = $('todo-form');

/* ---------- theme ---------- */
$('theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
});

/* ---------- helpers ---------- */
let toastTimer;
function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

async function request(url, options) {
    try {
        const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
        if (!res.ok) throw new Error('Request failed (' + res.status + ')');
        $('error').classList.add('hidden');
        return res.status === 204 ? null : res.json();
    } catch (e) {
        const el = $('error');
        el.textContent = e.message;
        el.classList.remove('hidden');
        throw e;
    }
}

async function load() {
    todos = await request(API);
    render();
}

/* ---------- rendering ---------- */
function buildItem(t) {
    const li = document.createElement('li');
    li.className = 'todo' + (t.completed ? ' done' : '');
    li.dataset.id = t.id;

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = t.completed;
    cb.addEventListener('change', () => toggle(t));

    const body = document.createElement('div');
    body.className = 'todo-body';
    const row = document.createElement('div');
    row.className = 'todo-title-row';
    const title = document.createElement('span');
    title.className = 'todo-title';
    title.textContent = t.title;
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = t.completed ? '✓ Completed' : '⏳ Pending';
    row.append(title, badge);
    body.appendChild(row);
    if (t.description) {
        const d = document.createElement('div');
        d.className = 'todo-desc';
        d.textContent = t.description;
        body.appendChild(d);
    }

    const actions = document.createElement('div');
    actions.className = 'actions';
    const edit = document.createElement('button');
    edit.className = 'icon-btn';
    edit.title = 'Edit';
    edit.textContent = '✏️';
    edit.addEventListener('click', () => startEdit(t));
    const del = document.createElement('button');
    del.className = 'icon-btn';
    del.title = 'Delete';
    del.textContent = '🗑️';
    del.addEventListener('click', () => remove(t, li));
    actions.append(edit, del);

    li.append(cb, body, actions);
    return li;
}

function buildGroup(label, cls, items) {
    const frag = document.createDocumentFragment();
    const h = document.createElement('div');
    h.className = 'group-title ' + cls;
    const dot = document.createElement('span');
    dot.className = 'dot';
    h.append(dot, document.createTextNode(label + ' (' + items.length + ')'));
    const ul = document.createElement('ul');
    ul.className = 'todo-list';
    items.forEach(t => ul.appendChild(buildItem(t)));
    frag.append(h, ul);
    return frag;
}

function render() {
    const total = todos.length;
    const done = todos.filter(t => t.completed).length;
    const pending = total - done;

    $('stat-total').textContent = total;
    $('stat-pending').textContent = pending;
    $('stat-completed').textContent = done;
    $('c-all').textContent = total;
    $('c-active').textContent = pending;
    $('c-completed').textContent = done;
    const pct = total ? Math.round(done / total * 100) : 0;
    $('progress-bar').style.width = pct + '%';
    $('subtitle').textContent = total === 0 ? 'No todos yet'
        : pct === 100 ? 'All done — great job! 🎉'
        : done + ' of ' + total + ' completed (' + pct + '%)';

    const q = query.toLowerCase();
    const matches = todos.filter(t =>
        !q || t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q));
    const pendingItems = matches.filter(t => !t.completed);
    const doneItems = matches.filter(t => t.completed);

    const lists = $('lists');
    lists.innerHTML = '';
    if (filter !== 'completed' && pendingItems.length) lists.appendChild(buildGroup('Pending', 'pending', pendingItems));
    if (filter !== 'active' && doneItems.length) lists.appendChild(buildGroup('Completed', 'done', doneItems));

    $('empty').classList.toggle('hidden', lists.children.length > 0);
}

/* ---------- actions ---------- */
async function toggle(t) {
    await request(API + '/' + t.id, {
        method: 'PUT',
        body: JSON.stringify({ ...t, completed: !t.completed })
    });
    toast(t.completed ? 'Marked as pending' : 'Marked as completed ✓');
    await load();
}

async function remove(t, li) {
    if (!confirm('Delete "' + t.title + '"?')) return;
    await request(API + '/' + t.id, { method: 'DELETE' });
    li.classList.add('removing');
    setTimeout(load, 250);
    toast('Todo deleted');
}

function startEdit(t) {
    $('todo-id').value = t.id;
    $('title').value = t.title;
    $('description').value = t.description || '';
    $('submit-btn').textContent = 'Save Changes';
    $('cancel-btn').classList.remove('hidden');
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('title').focus();
}

function resetForm() {
    form.reset();
    $('todo-id').value = '';
    $('submit-btn').textContent = 'Add Todo';
    $('cancel-btn').classList.add('hidden');
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('todo-id').value;
    const title = $('title').value.trim();
    if (!title) return;
    const description = $('description').value.trim();

    if (id) {
        const existing = todos.find(t => String(t.id) === id);
        await request(API + '/' + id, {
            method: 'PUT',
            body: JSON.stringify({ title, description, completed: existing ? existing.completed : false })
        });
        toast('Todo updated');
    } else {
        await request(API, {
            method: 'POST',
            body: JSON.stringify({ title, description, completed: false })
        });
        toast('Todo added');
    }
    resetForm();
    await load();
});

$('cancel-btn').addEventListener('click', resetForm);

$('filters').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter');
    if (!btn) return;
    filter = btn.dataset.filter;
    document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b === btn));
    render();
});

$('search').addEventListener('input', (e) => {
    query = e.target.value.trim();
    render();
});

load().catch(() => {});
