document.addEventListener('DOMContentLoaded', () => {
    // ====================
    // DOM要素の取得
    // ====================
    const nameInput = document.getElementById('name-input');
    const addMemberButton = document.getElementById('add-member-button');
    const memberList = document.getElementById('member-list');

    const paidBySelect = document.getElementById('paid-by-select');
    const participantsCheckboxes = document.getElementById('participants-checkboxes');
    const paymentAmountInput = document.getElementById('payment-amount-input');
    const paymentDescriptionInput = document.getElementById('payment-description-input');
    const addPaymentButton = document.getElementById('add-payment-button');
    const paymentList = document.getElementById('payment-list');

    const transferFromSelect = document.getElementById('transfer-from-select');
    const transferToSelect = document.getElementById('transfer-to-select');
    const transferAmountInput = document.getElementById('transfer-amount-input');
    const transferDescriptionInput = document.getElementById('transfer-description-input');
    const addTransferButton = document.getElementById('add-transfer-button');
    const transferList = document.getElementById('transfer-list');

    const editModal = document.getElementById('edit-modal');
    const editPaidBySelect = document.getElementById('edit-paid-by-select');
    const editParticipantsCheckboxes = document.getElementById('edit-participants-checkboxes');
    const editPaymentAmountInput = document.getElementById('edit-payment-amount-input');
    const editPaymentDescriptionInput = document.getElementById('edit-payment-description-input');
    const saveEditButton = document.getElementById('save-edit-button');
    const cancelEditModalButton = document.getElementById('cancel-edit-modal-button');

    const calculateButton = document.getElementById('calculate-button');
    const resultSummary = document.getElementById('result-summary');
    const resultDetails = document.getElementById('result-details');

    // ====================
    // データストア
    // ====================
    let members = [];
    let payments = [];
    let transfers = []; // 送金情報を保存
    let editingPaymentIndex = null;

    // ====================
    // メンバー管理
    // ====================
    function renderMembers() {
        memberList.innerHTML = '';
        members.forEach((member, index) => {
            const li = document.createElement('li');
            li.textContent = member;
            const deleteButton = document.createElement('button');
            deleteButton.textContent = '×';
            deleteButton.className = 'delete-member-button';
            deleteButton.onclick = () => deleteMember(index);
            li.appendChild(deleteButton);
            memberList.appendChild(li);
        });
        updateAllForms();
        clearResults();
    }

    function addMember() {
        const name = nameInput.value.trim();
        if (name && !members.includes(name)) {
            members.push(name);
            nameInput.value = '';
            renderMembers();
        } else if (members.includes(name)) {
            alert('同じ名前のメンバーが既に存在します。');
        }
    }

    function deleteMember(index) {
        const memberName = members[index];
        if (confirm(`メンバー「${memberName}」を削除しますか？\n関連する支払い・送金情報が不正確になる可能性があります。`)) {
            members.splice(index, 1);
            renderMembers();
            renderPayments();
            renderTransfers();
        }
    }

    // ====================
    // 全フォームの動的更新
    // ====================
    function updateAllForms() {
        const selects = [paidBySelect, editPaidBySelect, transferFromSelect, transferToSelect];
        selects.forEach(select => {
            select.innerHTML = '';
            members.forEach(member => {
                const option = document.createElement('option');
                option.value = option.textContent = member;
                select.appendChild(option);
            });
        });

        participantsCheckboxes.innerHTML = '';
        members.forEach(member => {
            const label = document.createElement('label');
            label.className = 'participant-label';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = member;
            checkbox.checked = true;
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(member));
            participantsCheckboxes.appendChild(label);
        });
    }

    // ====================
    // 支払い管理
    // ====================
    function renderPayments() {
        paymentList.innerHTML = '';
        payments.forEach((payment, index) => {
            const li = document.createElement('li');
            const info = document.createElement('div');
            info.className = 'payment-info';
            info.innerHTML = `<strong>${payment.description}</strong> (${payment.amount.toLocaleString()}円) <br> <small>支払った人: ${payment.paidBy} | 参加者: ${payment.participants.join(', ')}</small>`;
            const editBtn = document.createElement('button');
            editBtn.textContent = '編集';
            editBtn.className = 'edit-payment-button';
            editBtn.onclick = () => openEditModal(index);
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = '削除';
            deleteBtn.className = 'delete-payment-button';
            deleteBtn.onclick = () => deletePayment(index);
            li.appendChild(info);
            li.appendChild(editBtn);
            li.appendChild(deleteBtn);
            paymentList.appendChild(li);
        });
        clearResults();
    }

    function addPayment() {
        const paidBy = paidBySelect.value;
        const amount = parseFloat(paymentAmountInput.value);
        const description = paymentDescriptionInput.value.trim() || '（内容未入力）';
        const participants = [...participantsCheckboxes.querySelectorAll('input:checked')].map(cb => cb.value);
        if (!paidBy) { alert('メンバーを登録してください。'); return; }
        if (isNaN(amount) || amount <= 0) { alert('有効な金額を入力してください。'); return; }
        if (participants.length === 0) { alert('参加者を1人以上選択してください。'); return; }
        payments.push({ paidBy, amount, description, participants });
        renderPayments();
        paymentAmountInput.value = '';
        paymentDescriptionInput.value = '';
    }

    function deletePayment(index) {
        if (confirm('この支払いを削除しますか？')) {
            payments.splice(index, 1);
            renderPayments();
        }
    }

    // ====================
    // 送金管理
    // ====================
    function renderTransfers() {
        transferList.innerHTML = '';
        transfers.forEach((transfer, index) => {
            const li = document.createElement('li');
            const info = document.createElement('div');
            info.className = 'transfer-info';
            info.innerHTML = `<strong>${transfer.description}</strong> (${transfer.amount.toLocaleString()}円) <br> <small>${transfer.from} → ${transfer.to}</small>`;
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = '削除';
            deleteBtn.className = 'delete-payment-button';
            deleteBtn.onclick = () => deleteTransfer(index);
            li.appendChild(info);
            li.appendChild(deleteBtn);
            transferList.appendChild(li);
        });
        clearResults();
    }

    function addTransfer() {
        const from = transferFromSelect.value;
        const to = transferToSelect.value;
        const amount = parseFloat(transferAmountInput.value);
        const description = transferDescriptionInput.value.trim() || '中間精算';
        if (!from || !to) { alert('メンバーを登録してください。'); return; }
        if (from === to) { alert('送金元と送金先を違うメンバーにしてください。'); return; }
        if (isNaN(amount) || amount <= 0) { alert('有効な金額を入力してください。'); return; }
        transfers.push({ from, to, amount, description });
        renderTransfers();
        transferAmountInput.value = '';
        transferDescriptionInput.value = '';
    }

    function deleteTransfer(index) {
        if (confirm('この送金を削除しますか？')) {
            transfers.splice(index, 1);
            renderTransfers();
        }
    }

    // ====================
    // 編集モーダル機能
    // ====================
    function openEditModal(index) {
        editingPaymentIndex = index;
        const payment = payments[index];
        editPaidBySelect.value = payment.paidBy;
        editPaymentAmountInput.value = payment.amount;
        editPaymentDescriptionInput.value = payment.description;
        editParticipantsCheckboxes.innerHTML = '';
        members.forEach(member => {
            const label = document.createElement('label');
            label.className = 'participant-label';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = member;
            checkbox.checked = payment.participants.includes(member);
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(member));
            editParticipantsCheckboxes.appendChild(label);
        });
        editModal.classList.add('visible');
    }

    function closeEditModal() {
        editingPaymentIndex = null;
        editModal.classList.remove('visible');
    }

    function savePaymentChanges() {
        if (editingPaymentIndex === null) return;
        const amount = parseFloat(editPaymentAmountInput.value);
        const participants = [...editParticipantsCheckboxes.querySelectorAll('input:checked')].map(cb => cb.value);
        if (isNaN(amount) || amount <= 0) { alert('有効な金額を入力してください。'); return; }
        if (participants.length === 0) { alert('参加者を1人以上選択してください。'); return; }
        payments[editingPaymentIndex] = {
            paidBy: editPaidBySelect.value,
            amount: amount,
            description: editPaymentDescriptionInput.value.trim() || '（内容未入力）',
            participants: participants
        };
        renderPayments();
        closeEditModal();
    }

    // ====================
    // 精算機能
    // ====================
    function clearResults() {
        resultSummary.innerHTML = '';
        resultDetails.innerHTML = '';
    }

    function executeCalculation() {
        if (members.length === 0) { alert('メンバーがいません。'); return; }
        if (payments.length === 0 && transfers.length === 0) { alert('精算する支払いや送金がありません。'); return; }

        const balances = {};
        members.forEach(member => balances[member] = 0);

        // 支払いを計算
        payments.forEach(payment => {
            if (payment.participants.length === 0) return;
            if (balances[payment.paidBy] !== undefined) {
                balances[payment.paidBy] += payment.amount;
            }
            const share = payment.amount / payment.participants.length;
            payment.participants.forEach(participant => {
                if (balances[participant] !== undefined) {
                    balances[participant] -= share;
                }
            });
        });

        // 送金を計算
        transfers.forEach(transfer => {
            if (balances[transfer.from] !== undefined) {
                balances[transfer.from] += transfer.amount; // 送金した人はプラス
            }
            if (balances[transfer.to] !== undefined) {
                balances[transfer.to] -= transfer.amount;   // 受け取った人はマイナス
            }
        });

        // ... (以降の精算結果表示ロジックは変更なし)
        resultSummary.innerHTML = '<h4>各メンバーの収支:</h4>';
        Object.entries(balances).forEach(([member, balance]) => {
            const div = document.createElement('div');
            const balanceStr = Math.abs(balance).toLocaleString(undefined, { maximumFractionDigits: 0 });
            if (balance > 0.01) {
                div.className = 'summary-plus';
                div.textContent = `${member}: +${balanceStr}円 (受け取り)`;
            } else if (balance < -0.01) {
                div.className = 'summary-minus';
                div.textContent = `${member}: -${balanceStr}円 (支払い)`;
            } else {
                div.className = 'summary-zero';
                div.textContent = `${member}: ±0円 (精算なし)`;
            }
            resultSummary.appendChild(div);
        });

        const debtors = Object.entries(balances).filter(([,b]) => b < -0.01).map(([p,a]) => ({person: p, amount: -a}));
        const creditors = Object.entries(balances).filter(([,b]) => b > 0.01).map(([p,a]) => ({person: p, amount: a}));
        debtors.sort((a, b) => a.amount - b.amount);
        creditors.sort((a, b) => a.amount - b.amount);
        const transactions = [];

        let i = 0, j = 0;
        while (i < debtors.length && j < creditors.length) {
            const debtor = debtors[i];
            const creditor = creditors[j];
            const transferAmount = Math.min(debtor.amount, creditor.amount);

            if (transferAmount > 0.01) {
                 transactions.push(`${debtor.person} は ${creditor.person} に ${transferAmount.toLocaleString(undefined, {maximumFractionDigits: 0})}円支払う`);
                debtor.amount -= transferAmount;
                creditor.amount -= transferAmount;
            }

            if (debtor.amount < 0.01) i++;
            if (creditor.amount < 0.01) j++;
        }

        resultDetails.innerHTML = '<h4>具体的な精算方法:</h4>';
        if (transactions.length === 0) {
            resultDetails.innerHTML += '<p>精算の必要はありません。</p>';
        } else {
            const ul = document.createElement('ul');
            transactions.forEach(t => {
                const li = document.createElement('li');
                li.textContent = t;
                ul.appendChild(li);
            });
            resultDetails.appendChild(ul);
        }
    }

    // ====================
    // イベントリスナー設定
    // ====================
    addMemberButton.addEventListener('click', addMember);
    nameInput.addEventListener('keypress', e => e.key === 'Enter' && addMember());
    addPaymentButton.addEventListener('click', addPayment);
    addTransferButton.addEventListener('click', addTransfer);
    calculateButton.addEventListener('click', executeCalculation);
    saveEditButton.addEventListener('click', savePaymentChanges);
    cancelEditModalButton.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', e => {
        if (e.target === editModal) { 
            closeEditModal();
        }
    });

    // ====================
    // 初期化
    // ====================
    renderMembers();
});
