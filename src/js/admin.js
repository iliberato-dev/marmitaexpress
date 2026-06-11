const API = 'http://localhost:3000/pedidos';

const $ = id => document.getElementById(id);

function showToast(msg, isError = false, t = 2500){
    let el = document.getElementById('toast');
    if(!el){ el = document.createElement('div'); el.id = 'toast'; el.style.position='fixed'; el.style.right='20px'; el.style.bottom='20px'; el.style.padding='8px 12px'; el.style.borderRadius='8px'; el.style.color='#fff'; el.style.zIndex=9999; document.body.appendChild(el); }
    el.style.background = isError ? '#c0392b' : '#111';
    el.textContent = msg; el.style.display = 'block';
    setTimeout(()=> el.style.display = 'none', t);
}

function escapeHtml(str) {
    if (!str && str !== 0) return '';
    return String(str).replace(/[&<>\"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' }[s]));
}

function showWhatsAppModal(message, waLink) {
    // criar modal simples
    let modal = document.getElementById('wa-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'wa-modal';
    modal.style.position = 'fixed';
    modal.style.left = '0';
    modal.style.top = '0';
    modal.style.right = '0';
    modal.style.bottom = '0';
    modal.style.background = 'rgba(0,0,0,0.5)';
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.zIndex = 10000;

    const box = document.createElement('div');
    box.style.background = '#fff';
    box.style.padding = '16px';
    box.style.borderRadius = '8px';
    box.style.maxWidth = '420px';
    box.style.width = '90%';
    box.style.boxShadow = '0 6px 18px rgba(0,0,0,0.2)';

    const h = document.createElement('h3'); h.textContent = 'Enviar via WhatsApp'; h.style.marginTop = '0';
    const p = document.createElement('p'); p.textContent = 'Mensagem pronta (copie e cole no WhatsApp):';
    const ta = document.createElement('textarea'); ta.readOnly = true; ta.style.width = '100%'; ta.style.height = '80px'; ta.value = message;

    const linkLabel = document.createElement('p'); linkLabel.textContent = 'Link rápido (wa.me):';
    const linkInput = document.createElement('input'); linkInput.type = 'text'; linkInput.readOnly = true; linkInput.style.width = '100%'; linkInput.value = waLink;

    const actions = document.createElement('div'); actions.style.marginTop = '10px'; actions.style.textAlign = 'right';
    const btnCopyMsg = document.createElement('button'); btnCopyMsg.textContent = 'Copiar mensagem'; btnCopyMsg.style.marginRight = '8px';
    const btnCopyLink = document.createElement('button'); btnCopyLink.textContent = 'Copiar link'; btnCopyLink.style.marginRight = '8px';
    const btnOpenApp = document.createElement('button'); btnOpenApp.textContent = 'Abrir no app (se instalado)'; btnOpenApp.style.marginRight = '8px';
    const btnClose = document.createElement('button'); btnClose.textContent = 'Fechar';

    btnCopyMsg.onclick = async () => {
        try { await navigator.clipboard.writeText(message); showToast('Mensagem copiada'); } catch(e){ showToast('Falha ao copiar', true) }
    };
    btnCopyLink.onclick = async () => {
        try { await navigator.clipboard.writeText(waLink); showToast('Link copiado'); } catch(e){ showToast('Falha ao copiar', true) }
    };
    btnOpenApp.onclick = () => {
        // tenta abrir o app nativo do WhatsApp
        try {
            const appUrl = waLink.startsWith('https://api.whatsapp.com') ? waLink.replace('https://api.whatsapp.com/send', 'whatsapp://send') : waLink.replace('https://wa.me', 'whatsapp://send');
            // usa location.href para tentar abrir app
            window.location.href = appUrl;
        } catch (e) {
            showToast('Não foi possível abrir o app do WhatsApp', true);
        }
    };
    btnClose.onclick = () => modal.remove();

    actions.appendChild(btnCopyMsg); actions.appendChild(btnCopyLink); actions.appendChild(btnOpenApp); actions.appendChild(btnClose);

    const qrNote = document.createElement('p'); qrNote.style.fontSize='12px'; qrNote.style.color='#666'; qrNote.textContent = 'Se preferir, escaneie o QR no celular (opção utiliza Google Chart API)';
    const qrImg = document.createElement('img'); qrImg.style.display='none'; qrImg.style.marginTop='8px'; qrImg.style.maxWidth='100%';

    const toggleQr = document.createElement('button'); toggleQr.textContent = 'Mostrar QR (opcional)'; toggleQr.style.marginTop='8px';
    toggleQr.onclick = () => {
        if (qrImg.style.display === 'none') {
            // gerar QR via Google Chart - atenção: pode ser bloqueado pela rede
            qrImg.src = `https://chart.googleapis.com/chart?cht=qr&chs=300x300&chl=${encodeURIComponent(waLink)}`;
            qrImg.style.display = 'block';
            toggleQr.textContent = 'Ocultar QR';
        } else {
            qrImg.style.display = 'none';
            toggleQr.textContent = 'Mostrar QR (opcional)';
        }
    };

    box.appendChild(h); box.appendChild(p); box.appendChild(ta); box.appendChild(linkLabel); box.appendChild(linkInput);
    box.appendChild(actions); box.appendChild(qrNote); box.appendChild(toggleQr); box.appendChild(qrImg);
    modal.appendChild(box);
    document.body.appendChild(modal);
}

// helper: exportar CSV de pedidos com status 'Pronto'
async function exportReadyCSV(){
    try{
        const res = await fetch(API);
        if(!res.ok) throw new Error('Falha ao carregar pedidos');
        const dados = await res.json();
        const ready = dados.filter(p => (p.status || '').toLowerCase() === 'pronto');
        if(ready.length === 0){ showToast('Nenhum pedido com status Pronto'); return }
        const rows = [['nome','phone','marmita','observacao','mensagem']];
        ready.forEach(p => {
            const message = `Olá ${p.nome}, seu pedido de ${p.marmita} está pronto.`;
            rows.push([p.nome || '', p.phone || '', p.marmita || '', p.observacao || '', message]);
        });
        const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g,'""') + '"').join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'pedidos_prontos.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
        showToast('CSV gerado');
    }catch(e){ console.error(e); showToast('Erro gerando CSV', true) }
}

// adicionar botão Exportar CSV ao lado do botão de refresh (se existir)
document.addEventListener('DOMContentLoaded', ()=>{
    const refresh = $('btn-refresh');
    if(refresh && refresh.parentNode){
        const btn = document.createElement('button'); btn.id = 'btn-export-csv'; btn.textContent = 'Exportar CSV (Prontos)'; btn.style.marginLeft = '8px';
        btn.onclick = exportReadyCSV;
        refresh.parentNode.insertBefore(btn, refresh.nextSibling);
    }
});

async function carregar() {
    const lista = $('lista');
    lista.innerHTML = '';
    $('contador').textContent = 'Carregando...';

    try {
        const res = await fetch(API);

        if (!res.ok) throw new Error('Não foi possível carregar');

        const dados = await res.json();

        $('contador').textContent = `${dados.length} pedido(s)`;

        if (dados.length === 0) {
            $('empty').style.display = 'block';
            return
        } else {
            $('empty').style.display = 'none'
        };

        dados.slice().reverse().forEach(p => {

            const d = document.createElement('div');
            d.className = 'pedido';
            d.innerHTML = `<strong>${escapeHtml(p.nome)}</strong> <span class="status" style="float:right;font-size:13px;color:#666">${escapeHtml(p.status || 'Em preparo')}</span>`;
            const phoneInfo = p.phone ? ` — Tel/WA: ${p.phone}` : '';
            const meta = document.createElement('div'); meta.className = 'meta'; meta.textContent = `Marmita: ${p.marmita} — Obs: ${p.observacao || 'Nenhuma'}${phoneInfo}`;
            const controls = document.createElement('div'); controls.style.marginTop = '8px';

            const btnPronto = document.createElement('button');
            btnPronto.textContent = p.status === 'Pronto' ? 'Pronto' : 'Marcar Pronto';
            if (p.status === 'Pronto') { btnPronto.disabled = true; btnPronto.style.opacity = '0.7' }

            btnPronto.onclick = async () => {
                if (btnPronto.disabled) return;
                btnPronto.disabled = true; const prevText = btnPronto.textContent; btnPronto.textContent = '...';
                try {
                    const r = await fetch(`${API}/${p.id}`, { 
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status: 'Pronto' })
                    });

                    if (!r.ok) throw new Error('Falha');

                    // atualizar apenas o status no DOM
                    const statusEl = d.querySelector('.status');

                    if (statusEl) statusEl.textContent = 'Pronto';

                    btnPronto.textContent = 'Pronto';

                    btnPronto.disabled = true; btnPronto.style.opacity = '0.7';

                } catch (e) {
                    showToast(e.message || 'Erro', true);
                    btnPronto.disabled = false;
                    btnPronto.textContent = prevText;
                }
            };

            controls.appendChild(btnPronto);
            // botão deletar
            const btnDeletar = document.createElement('button');
            btnDeletar.textContent = 'Deletar';
            btnDeletar.style.marginLeft = '8px';
            btnDeletar.style.background = '#c0392b';
            btnDeletar.onclick = async () => {
                if(!confirm('Confirma deleção deste pedido?')) return;
                btnDeletar.disabled = true; const prev = btnDeletar.textContent; btnDeletar.textContent = '...';
                try{
                    const r = await fetch(`${API}/${p.id}`, { method: 'DELETE' });
                    if(!r.ok) throw new Error('Falha ao deletar');
                    // remover do DOM
                    d.remove();
                    showToast('Pedido deletado. Cliente será avisado.');
                    // aqui poderia chamar um serviço real de notificação (SMS/email/push)
                }catch(e){ showToast(e.message||'Erro', true); btnDeletar.disabled=false; btnDeletar.textContent=prev }
            };
            controls.appendChild(btnDeletar);
            // botão Editar (abre pequeno prompt para editar telefone)
            const btnEditar = document.createElement('button');
            btnEditar.textContent = 'Editar';
            btnEditar.style.marginLeft = '8px';
            btnEditar.onclick = async () => {
                const novo = prompt('Editar telefone (inclua código do país, ex: +55...):', p.phone || '');
                if (novo === null) return; // cancel
                try{
                    const r = await fetch(`${API}/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: novo }) });
                    if(!r.ok) throw new Error('Falha ao salvar');
                    showToast('Telefone atualizado');
                    // atualizar visualmente
                    p.phone = novo;
                    const meta = d.querySelector('.meta'); if(meta) meta.textContent = `Marmita: ${p.marmita} — Obs: ${p.observacao || 'Nenhuma'}${p.phone ? ' — Tel/WA: ' + p.phone : ''}`;
                }catch(e){ showToast('Erro ao salvar', true) }
            };
            controls.appendChild(btnEditar);
            // botão WhatsApp (abre wa.me)
            const btnWhats = document.createElement('button');
            btnWhats.textContent = 'WhatsApp';
            btnWhats.style.marginLeft = '8px';
            btnWhats.style.background = '#25D366';
            btnWhats.style.color = '#fff';
            btnWhats.onclick = async () => {
                // abre o WhatsApp Web/APP com mensagem pré-preenchida
                const phone = p.phone || '';
                // remover ponto final final que pode confundir em alguns casos
                let message = `Olá ${p.nome}, seu pedido de ${p.marmita} está com status: ${p.status || 'Em preparo'}`;
                const encoded = encodeURIComponent(message);
                try {
                    if (phone) {
                        const digits = phone.replace(/[^0-9]/g, '');
                        // api.whatsapp.com aceita phone param e funciona melhor em mobile/desktop
                        const url = `https://api.whatsapp.com/send?phone=${digits}&text=${encoded}`;
                        const w = window.open(url, '_blank');
                        if (!w) throw new Error('popup-blocked');
                    } else {
                        const url = `https://api.whatsapp.com/send?text=${encoded}`;
                        const w = window.open(url, '_blank');
                        if (!w) throw new Error('popup-blocked');
                    }
                } catch (err) {
                    // fallback: copiar mensagem para área de transferência e avisar
                    try {
                        await navigator.clipboard.writeText(message);
                        showToast('Não foi possível abrir WhatsApp. Mensagem copiada para área de transferência.');
                    } catch (e) {
                        showToast('Não foi possível abrir WhatsApp e copiar mensagem automaticamente.', true);
                    }
                }
            };
            controls.appendChild(btnWhats);
            d.appendChild(meta);
            d.appendChild(controls);
            lista.appendChild(d);
        });

    } catch (e) {
        $('contador').textContent = 'Erro';
        $('empty').style.display = 'block';
        $('empty').textContent = 'Erro ao carregar pedidos';
        console.error(e);
    }
}

$('btn-refresh').addEventListener('click', carregar);
carregar();
