
const API = 'http://localhost:3000/pedidos';

const $ = id => document.getElementById(id);

function showToast(msg, t = 2500) { 
    const el = $('toast'); 
    el.textContent = msg; el.style.display = 'block'; 
    setTimeout(() => el.style.display = 'none', t) 
};

async function enviar() {
    const nome = $('nome').value.trim();
    const marmita = $('marmita').value.trim();
    const observacao = $('observacao').value.trim();
    const email = $('email') ? $('email').value.trim() : '';
    const phone = $('phone') ? $('phone').value.trim() : '';
    if (!nome) { showToast('Preencha seu nome'); return };
    if (!marmita) { showToast('Escolha uma marmita'); return };

    const btn = $('enviar'); 
    btn.disabled = true; 
    btn.textContent = 'Enviando...';

    try {
        const res = await fetch(API, { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, marmita, observacao, email, phone }) 
        });

        if (!res.ok) throw new Error('Erro ao enviar');

        showToast('Pedido enviado com sucesso');

    $('nome').value = ''; 
        $('marmita').value = '';
         $('observacao').value = '';
    if ($('phone')) $('phone').value = '';
    } catch (e) { showToast(e.message || 'Erro'); 
        console.error(e) }
    finally { 
        btn.disabled = false; 
        btn.textContent = 'Enviar pedido' 
    }
}

$('enviar').addEventListener('click', enviar);
