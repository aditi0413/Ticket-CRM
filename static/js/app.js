/**
 * SupportDesk — Ticket Management System
 * Frontend JavaScript (Vanilla JS + Fetch API)
 */

'use strict';

// ─── State ────────────────────────────────────────────────────────────────────
const state = {
  tickets:          [],
  filterPriority:   '',
  filterStatus:     '',
  searchQuery:      '',
  pendingStatusId:  null,
};

// ─── DOM References ───────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

const els = {
  ticketBody:        $('ticketBody'),
  searchInput:       $('searchInput'),
  priorityFilter:    $('priorityFilter'),
  statusFilter:      $('statusFilter'),
  resultCount:       $('resultCount'),
  clearFiltersBtn:   $('clearFiltersBtn'),
  emptyState:        $('emptyState'),
  statTotal:         $('statTotal'),
  statPending:       $('statPending'),
  statInProgress:    $('statInProgress'),
  statResolved:      $('statResolved'),

  // Ticket form modal
  modalOverlay:      $('modalOverlay'),
  ticketModal:       $('ticketModal'),
  openFormBtn:       $('openFormBtn'),
  cancelFormBtn:     $('cancelFormBtn'),
  modalCloseBtn:     $('modalCloseBtn'),
  emptyCreateBtn:    $('emptyCreateBtn'),
  ticketForm:        $('ticketForm'),
  submitBtn:         $('submitBtn'),
  customerName:      $('customerName'),
  customerEmail:     $('customerEmail'),
  priority:          $('priority'),
  category:          $('category'),
  issueDesc:         $('issueDesc'),
  charCount:         $('charCount'),
  nameError:         $('nameError'),
  priorityError:     $('priorityError'),
  issueError:        $('issueError'),

  // Status modal
  statusModalOverlay: $('statusModalOverlay'),
  statusModal:        $('statusModal'),
  statusModalClose:   $('statusModalClose'),
  statusTicketId:     $('statusTicketId'),
  statusTicketName:   $('statusTicketName'),
  statusOptions:      $('statusOptions'),

  toast:             $('toast'),
};

// ─── Utilities ────────────────────────────────────────────────────────────────

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr.replace(' ', 'T'));
  const date = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${date}<br><span style="font-size:10.5px;color:var(--text-3)">${time}</span>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str || ''));
  return div.innerHTML;
}

function statusClass(status) {
  return {
    'Pending':     'status-pending',
    'In Progress': 'status-in-progress',
    'Resolved':    'status-resolved',
  }[status] || 'status-pending';
}

// ─── Toast ────────────────────────────────────────────────────────────────────
let toastTimer = null;

function showToast(msg, type = 'info') {
  clearTimeout(toastTimer);
  els.toast.textContent = msg;
  els.toast.className   = `toast ${type}`;
  // Force reflow
  void els.toast.offsetWidth;
  els.toast.classList.add('show');
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3500);
}

// ─── Modal helpers ────────────────────────────────────────────────────────────
function openModal(overlay) {
  overlay.classList.add('visible');
  document.body.style.overflow = 'hidden';
}

function closeModal(overlay) {
  overlay.classList.remove('visible');
  document.body.style.overflow = '';
}

// ─── Fetch Tickets ────────────────────────────────────────────────────────────
async function fetchTickets() {
  const params = new URLSearchParams();
  if (state.filterPriority) params.set('priority', state.filterPriority);
  if (state.filterStatus)   params.set('status',   state.filterStatus);
  if (state.searchQuery)    params.set('search',   state.searchQuery);

  try {
    const res  = await fetch(`/tickets?${params}`);
    const data = await res.json();

    if (!data.success) throw new Error('Failed to load tickets');

    state.tickets = data.tickets;
    renderTickets(data.tickets);
    updateStats(data.stats);
    els.resultCount.textContent = `${data.count} ticket${data.count !== 1 ? 's' : ''} shown`;
  } catch (err) {
    console.error(err);
    els.ticketBody.innerHTML = `
      <tr><td colspan="7" style="text-align:center;padding:40px;color:var(--high);font-family:var(--font-mono);font-size:13px;">
        ⚠ Could not load tickets. Is the server running?
      </td></tr>`;
  }
}

// ─── Render Tickets ───────────────────────────────────────────────────────────
function renderTickets(tickets) {
  const tableWrap  = document.querySelector('.table-wrap');
  const emptyState = els.emptyState;

  if (tickets.length === 0) {
    tableWrap.style.display  = 'none';
    emptyState.style.display = 'block';
    return;
  }

  tableWrap.style.display  = '';
  emptyState.style.display = 'none';

  els.ticketBody.innerHTML = tickets.map(t => `
    <tr class="ticket-row" data-id="${t.id}">
      <td>
        <span class="ticket-id">#${String(t.id).padStart(4, '0')}</span>
      </td>
      <td>
        <div class="customer-cell">
          <span class="customer-name">${escapeHtml(t.name)}</span>
          ${t.email ? `<span class="customer-email">${escapeHtml(t.email)}</span>` : ''}
        </div>
      </td>
      <td>
        <div class="issue-text" title="${escapeHtml(t.issue)}">${escapeHtml(t.issue)}</div>
        ${t.category && t.category !== 'General'
          ? `<span style="font-size:10.5px;color:var(--text-3);font-family:var(--font-mono)">${escapeHtml(t.category)}</span>`
          : ''}
      </td>
      <td>
        <span class="badge badge-${t.priority.toLowerCase()}">${t.priority}</span>
      </td>
      <td>
        <span class="status-badge ${statusClass(t.status)}">${t.status}</span>
      </td>
      <td>
        <span class="timestamp">${formatDate(t.created_at)}</span>
      </td>
      <td>
        <div class="action-group">
          <button class="btn-action" onclick="openStatusModal(${t.id})">
            Update
          </button>
          <button class="btn-action delete" onclick="deleteTicket(${t.id})">
            Delete
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─── Update Stats ─────────────────────────────────────────────────────────────
function updateStats(stats) {
  if (!stats) return;
  els.statTotal.textContent      = stats.total      ?? 0;
  els.statPending.textContent    = stats.pending     ?? 0;
  els.statInProgress.textContent = stats.in_progress ?? 0;
  els.statResolved.textContent   = stats.resolved    ?? 0;
}

// ─── Create Ticket ────────────────────────────────────────────────────────────
async function submitTicket(e) {
  e.preventDefault();

  // Clear previous errors
  els.nameError.textContent     = '';
  els.priorityError.textContent = '';
  els.issueError.textContent    = '';
  els.customerName.classList.remove('error');
  els.priority.classList.remove('error');
  els.issueDesc.classList.remove('error');

  const name     = els.customerName.value.trim();
  const email    = els.customerEmail.value.trim();
  const priority = els.priority.value;
  const category = els.category.value;
  const issue    = els.issueDesc.value.trim();

  // Client-side validation
  let valid = true;
  if (!name) {
    els.nameError.textContent = 'Customer name is required.';
    els.customerName.classList.add('error');
    valid = false;
  }
  if (!priority) {
    els.priorityError.textContent = 'Please select a priority.';
    els.priority.classList.add('error');
    valid = false;
  }
  if (!issue) {
    els.issueError.textContent = 'Issue description is required.';
    els.issueDesc.classList.add('error');
    valid = false;
  }
  if (!valid) return;

  // Disable submit button
  els.submitBtn.disabled = true;
  els.submitBtn.querySelector('.btn-text').style.display   = 'none';
  els.submitBtn.querySelector('.btn-loader').style.display = 'inline';

  try {
    const res  = await fetch('/add_ticket', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name, email, priority, category, issue }),
    });
    const data = await res.json();

    if (!data.success) {
      const msgs = data.errors || [data.error || 'Unknown error'];
      showToast('Error: ' + msgs.join(' '), 'error');
      return;
    }

    showToast(`✓ ${data.message}`, 'success');
    closeModal(els.modalOverlay);
    els.ticketForm.reset();
    els.charCount.textContent = '0';
    await fetchTickets();

    // Highlight the new row
    const newRow = document.querySelector(`tr[data-id="${data.ticket.id}"]`);
    if (newRow) {
      newRow.classList.add('ticket-row-new');
      newRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } catch (err) {
    console.error(err);
    showToast('Network error. Is the server running?', 'error');
  } finally {
    els.submitBtn.disabled = false;
    els.submitBtn.querySelector('.btn-text').style.display   = 'inline';
    els.submitBtn.querySelector('.btn-loader').style.display = 'none';
  }
}

// ─── Status Update Modal ──────────────────────────────────────────────────────
function openStatusModal(ticketId) {
  const ticket = state.tickets.find(t => t.id === ticketId);
  if (!ticket) return;

  state.pendingStatusId = ticketId;
  els.statusTicketId.textContent   = `#${String(ticketId).padStart(4, '0')}`;
  els.statusTicketName.textContent = ticket.name;

  // Highlight current status
  els.statusOptions.querySelectorAll('.status-opt').forEach(btn => {
    btn.style.borderColor = '';
    btn.style.background  = '';
    if (btn.dataset.status === ticket.status) {
      btn.style.borderColor = 'var(--amber)';
      btn.style.background  = 'var(--amber-glow)';
    }
  });

  openModal(els.statusModalOverlay);
}

async function applyStatusUpdate(newStatus) {
  const id = state.pendingStatusId;
  if (!id) return;

  try {
    const res  = await fetch('/update_status', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ id, status: newStatus }),
    });
    const data = await res.json();

    if (!data.success) {
      showToast('Error: ' + (data.error || 'Unknown error'), 'error');
      return;
    }

    showToast(`✓ ${data.message}`, 'success');
    closeModal(els.statusModalOverlay);
    await fetchTickets();
  } catch (err) {
    console.error(err);
    showToast('Network error.', 'error');
  }
}

// ─── Delete Ticket ────────────────────────────────────────────────────────────
async function deleteTicket(id) {
  if (!confirm(`Are you sure you want to permanently delete Ticket #${String(id).padStart(4,'0')}?`)) return;

  try {
    const res  = await fetch(`/delete_ticket/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (!data.success) {
      showToast('Error: ' + (data.error || 'Unknown error'), 'error');
      return;
    }

    showToast(`✓ ${data.message}`, 'success');
    // Animate row out
    const row = document.querySelector(`tr[data-id="${id}"]`);
    if (row) {
      row.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      row.style.opacity    = '0';
      row.style.transform  = 'translateX(20px)';
      setTimeout(() => fetchTickets(), 300);
    } else {
      await fetchTickets();
    }
  } catch (err) {
    console.error(err);
    showToast('Network error.', 'error');
  }
}

// ─── Filters ──────────────────────────────────────────────────────────────────
function setupPriorityFilter() {
  els.priorityFilter.querySelectorAll('.pill').forEach(btn => {
    btn.addEventListener('click', () => {
      els.priorityFilter.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      state.filterPriority = btn.dataset.priority;
      fetchTickets();
    });
  });
}

function setupStatusFilter() {
  els.statusFilter.querySelectorAll('.pill').forEach(btn => {
    btn.addEventListener('click', () => {
      els.statusFilter.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      state.filterStatus = btn.dataset.status;
      fetchTickets();
    });
  });
}

function setupStatCards() {
  document.querySelectorAll('.stat-card[data-filter]').forEach(card => {
    card.addEventListener('click', () => {
      const filter = card.dataset.filter;
      document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('active-filter'));
      card.classList.add('active-filter');

      // Sync the status filter pills
      state.filterStatus = filter;
      els.statusFilter.querySelectorAll('.pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.status === filter);
      });
      fetchTickets();
    });
  });
}

function clearFilters() {
  state.filterPriority = '';
  state.filterStatus   = '';
  state.searchQuery    = '';
  els.searchInput.value = '';

  els.priorityFilter.querySelectorAll('.pill').forEach((p, i) => p.classList.toggle('active', i === 0));
  els.statusFilter.querySelectorAll('.pill').forEach((p, i)   => p.classList.toggle('active', i === 0));
  document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('active-filter'));

  fetchTickets();
}

// ─── Search (debounced) ───────────────────────────────────────────────────────
let searchTimer = null;

function setupSearch() {
  els.searchInput.addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.searchQuery = e.target.value.trim();
      fetchTickets();
    }, 300);
  });
}

// ─── Keyboard shortcuts ───────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  // ⌘K / Ctrl+K → focus search
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault();
    els.searchInput.focus();
  }
  // Escape → close modals
  if (e.key === 'Escape') {
    closeModal(els.modalOverlay);
    closeModal(els.statusModalOverlay);
  }
  // ⌘N / Ctrl+N → open new ticket
  if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
    e.preventDefault();
    openModal(els.modalOverlay);
    els.customerName.focus();
  }
});

// ─── Character counter ────────────────────────────────────────────────────────
els.issueDesc.addEventListener('input', () => {
  els.charCount.textContent = els.issueDesc.value.length;
});

// ─── Event Listeners ──────────────────────────────────────────────────────────
els.openFormBtn.addEventListener('click',  () => { openModal(els.modalOverlay); els.customerName.focus(); });
els.emptyCreateBtn.addEventListener('click', () => { openModal(els.modalOverlay); els.customerName.focus(); });
els.cancelFormBtn.addEventListener('click', () => closeModal(els.modalOverlay));
els.modalCloseBtn.addEventListener('click', () => closeModal(els.modalOverlay));

els.modalOverlay.addEventListener('click', e => {
  if (e.target === els.modalOverlay) closeModal(els.modalOverlay);
});

els.statusModalClose.addEventListener('click', () => closeModal(els.statusModalOverlay));
els.statusModalOverlay.addEventListener('click', e => {
  if (e.target === els.statusModalOverlay) closeModal(els.statusModalOverlay);
});

els.statusOptions.querySelectorAll('.status-opt').forEach(btn => {
  btn.addEventListener('click', () => applyStatusUpdate(btn.dataset.status));
});

els.clearFiltersBtn.addEventListener('click', clearFilters);
els.ticketForm.addEventListener('submit', submitTicket);

// Expose deleteTicket and openStatusModal to global scope (called from inline onclick)
window.deleteTicket    = deleteTicket;
window.openStatusModal = openStatusModal;

// ─── Init ─────────────────────────────────────────────────────────────────────
(function init() {
  setupPriorityFilter();
  setupStatusFilter();
  setupStatCards();
  setupSearch();
  fetchTickets();

  // Poll for updates every 30 seconds
  setInterval(fetchTickets, 30_000);
})();
