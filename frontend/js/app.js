const API_URL = 'http://localhost:3000'
let todosProdutos = []
let todasCategorias = []
let todosEstoques = []
let todosPedidos = []
let todosUsuarios = []
let carrinho = JSON.parse(localStorage.getItem('carrinho')) || []
let chartVendasCategoria = null
let chartEstoqueProdutos = null

// ==========================================
// VÍDEO DE INTRODUÇÃO (FADE IN SÓ NO INÍCIO E FADE OUT SÓ NO FINAL)
// ==========================================
let intervaloAudio = null
let encerrandoIntro = false
let introJaIniciada = false

function comecarVideoComSom() {
    const intro = document.getElementById('intro-video')
    const video = document.getElementById('video-gol')
    const overlay = document.getElementById('overlay-play')
    if (!intro || !video || introJaIniciada) return

    introJaIniciada = true
    if (overlay) overlay.remove()

    video.muted = false
    video.volume = 0

    video.play().then(() => {
        // Fade-in visual e sonoro APENAS no início
        intro.classList.add('ativo')
        fadeAudio(video, 1, 3000)
    }).catch(() => {
        // Caso o navegador ainda restrinja, permite clicar novamente
        introJaIniciada = false
    })
}

function iniciarEfeitoIntro() {
    const video = document.getElementById('video-gol')
    if (!video) return

    // Monitora o tempo para iniciar o fade-out APENAS nos últimos 3 segundos (aos 27s)
    video.addEventListener('timeupdate', () => {
        const duracao = video.duration || 30
        if (introJaIniciada && !encerrandoIntro && video.currentTime >= duracao - 3) {
            fecharIntro()
        }
    })
}

function fadeAudio(video, volumeAlvo, duracaoMs = 2500) {
    clearInterval(intervaloAudio)
    const passos = 30
    const tempoPasso = duracaoMs / passos
    const diferenca = (volumeAlvo - video.volume) / passos

    intervaloAudio = setInterval(() => {
        const proximoVol = video.volume + diferenca
        if ((diferenca > 0 && proximoVol >= volumeAlvo) || (diferenca < 0 && proximoVol <= volumeAlvo)) {
            video.volume = Math.max(0, Math.min(1, volumeAlvo))
            clearInterval(intervaloAudio)
        } else {
            video.volume = Math.max(0, Math.min(1, proximoVol))
        }
    }, tempoPasso)
}

function ativarSom() {
    const video = document.getElementById('video-gol')
    if (!video) return
    // Apenas liga ou desliga o som sem refazer fade-in no meio do vídeo
    video.muted = !video.muted
    if (!video.muted && video.volume === 0) {
        video.volume = 1
    }
}

function fecharIntro() {
    const intro = document.getElementById('intro-video')
    const video = document.getElementById('video-gol')
    if (!intro || encerrandoIntro) return

    encerrandoIntro = true
    intro.classList.remove('ativo')
    intro.classList.add('saindo')

    // Fade-out de áudio APENAS no final do vídeo
    if (!video.muted && video.volume > 0) {
        fadeAudio(video, 0, 2000)
    }

    setTimeout(() => {
        video.pause()
        intro.remove()
    }, 2200)
}

document.addEventListener('DOMContentLoaded', iniciarEfeitoIntro)
// ==========================================
// INICIALIZAÇÃO E NAVEGAÇÃO
// ==========================================
window.onload = async () => {
    atualizarHeaderAuth()
    atualizarContadorCarrinho()
    await carregarCategorias()
    await carregarProdutos()
}

function mostrarSecao(secao) {
    document.querySelectorAll('.secao').forEach(el => el.classList.add('oculto'))
    document.getElementById(`sec-${secao}`).classList.remove('oculto')

    if (secao === 'carrinho') renderizarCarrinho()
    if (secao === 'meus-pedidos') carregarMeusPedidos()
    if (secao === 'perfil') carregarMeuPerfil()
    if (secao === 'admin') carregarDadosAdmin()
}

function mudarAbaAdmin(aba, btn) {
    document.querySelectorAll('.aba-admin').forEach(el => el.classList.add('oculto'))
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('ativo'))
    document.getElementById(`aba-${aba}`).classList.remove('oculto')
    btn.classList.add('ativo')

    if (aba === 'relatorios') {
        renderizarGraficosRelatorios()
    }
}

function atualizarHeaderAuth() {
    const token = localStorage.getItem('token')
    const nome = localStorage.getItem('nome')
    const perfil = localStorage.getItem('perfil')

    if (token) {
        document.getElementById('btn-login').classList.add('oculto')
        document.getElementById('btn-sair').classList.remove('oculto')
        document.getElementById('btn-meus-pedidos').classList.remove('oculto')
        document.getElementById('btn-perfil').classList.remove('oculto')
        document.getElementById('nome-usuario').innerText = nome || 'Usuário'
        if (perfil === 'ADMIN') {
            document.getElementById('btn-admin').classList.remove('oculto')
        }
    } else {
        document.getElementById('btn-login').classList.remove('oculto')
        document.getElementById('btn-sair').classList.add('oculto')
        document.getElementById('btn-meus-pedidos').classList.add('oculto')
        document.getElementById('btn-perfil').classList.add('oculto')
        document.getElementById('btn-admin').classList.add('oculto')
    }
}

function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('codUsuario')
    localStorage.removeItem('nome')
    localStorage.removeItem('perfil')
    atualizarHeaderAuth()
    mostrarSecao('vitrine')
}

// ==========================================
// VIACEP E VALIDAÇÃO DE CPF
// ==========================================
async function buscarCEP() {
    const cep = document.getElementById('cad-cep').value.replace(/\D/g, '')
    if (cep.length !== 8) return
    try {
        const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
        const data = await res.json()
        if (!data.erro) {
            document.getElementById('cad-rua').value = data.logradouro
            document.getElementById('cad-bairro').value = data.bairro
            document.getElementById('cad-cidade').value = data.localidade
            document.getElementById('cad-uf').value = data.uf
        }
    } catch (err) {
        console.error('Erro ao buscar CEP:', err)
    }
}

function validarCPF(cpf) {
    cpf = cpf.replace(/[^\d]+/g, '')
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false
    let soma = 0
    for (let i = 0; i < 9; i++) soma += parseInt(cpf.charAt(i)) * (10 - i)
    let resto = (soma * 10) % 11
    if (resto === 10 || resto === 11) resto = 0
    if (resto !== parseInt(cpf.charAt(9))) return false
    soma = 0
    for (let i = 0; i < 10; i++) soma += parseInt(cpf.charAt(i)) * (11 - i)
    resto = (soma * 10) % 11
    if (resto === 10 || resto === 11) resto = 0
    return resto === parseInt(cpf.charAt(10))
}

// ==========================================
// AUTENTICAÇÃO E PERFIL DO USUÁRIO
// ==========================================
document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault()
    const email = document.getElementById('login-email').value
    const senha = document.getElementById('login-senha').value

    const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha })
    })
    const data = await res.json()

    if (res.ok) {
        localStorage.setItem('token', data.token)
        localStorage.setItem('codUsuario', data.codUsuario)
        localStorage.setItem('nome', data.nome)
        localStorage.setItem('perfil', data.perfil)
        atualizarHeaderAuth()
        alert('Login realizado com sucesso!')
        mostrarSecao('vitrine')
    } else {
        alert(data.message || 'Erro ao entrar')
    }
})

document.getElementById('form-cadastro').addEventListener('submit', async (e) => {
    e.preventDefault()
    const cpf = document.getElementById('cad-cpf').value.replace(/\D/g, '')
    if (!validarCPF(cpf)) return alert('CPF inválido!')

    const payload = {
        nome: document.getElementById('cad-nome').value,
        email: document.getElementById('cad-email').value,
        senha: document.getElementById('cad-senha').value,
        cpf,
        telefone: document.getElementById('cad-telefone').value,
        cep: document.getElementById('cad-cep').value.replace(/\D/g, ''),
        rua: document.getElementById('cad-rua').value,
        numero: document.getElementById('cad-numero').value,
        complemento: document.getElementById('cad-complemento').value,
        bairro: document.getElementById('cad-bairro').value,
        cidade: document.getElementById('cad-cidade').value,
        uf: document.getElementById('cad-uf').value.toUpperCase(),
        perfil: 'CLIENTE'
    }

    const res = await fetch(`${API_URL}/usuario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    const data = await res.json()
    alert(data.message)
    if (res.ok) e.target.reset()
})

async function carregarMeuPerfil() {
    const token = localStorage.getItem('token')
    const codUsuario = localStorage.getItem('codUsuario')
    const res = await fetch(`${API_URL}/usuario/${codUsuario}`, {
        headers: { 'Authorization': token }
    })
    const user = await res.json()
    if (res.ok) {
        document.getElementById('perf-nome').value = user.nome
        document.getElementById('perf-email').value = user.email
        document.getElementById('perf-telefone').value = user.telefone
        document.getElementById('perf-cep').value = user.cep
        document.getElementById('perf-rua').value = user.rua
        document.getElementById('perf-numero').value = user.numero
        document.getElementById('perf-complemento').value = user.complemento || ''
        document.getElementById('perf-bairro').value = user.bairro
        document.getElementById('perf-cidade').value = user.cidade
        document.getElementById('perf-uf').value = user.uf
    }
}

document.getElementById('form-perfil').addEventListener('submit', async (e) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    const codUsuario = localStorage.getItem('codUsuario')

    const payload = {
        nome: document.getElementById('perf-nome').value,
        email: document.getElementById('perf-email').value,
        telefone: document.getElementById('perf-telefone').value,
        cep: document.getElementById('perf-cep').value,
        rua: document.getElementById('perf-rua').value,
        numero: document.getElementById('perf-numero').value,
        complemento: document.getElementById('perf-complemento').value,
        bairro: document.getElementById('perf-bairro').value,
        cidade: document.getElementById('perf-cidade').value,
        uf: document.getElementById('perf-uf').value.toUpperCase()
    }

    const res = await fetch(`${API_URL}/usuario/${codUsuario}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify(payload)
    })
    const data = await res.json()
    alert(data.message)
    if (res.ok) {
        localStorage.setItem('nome', payload.nome)
        atualizarHeaderAuth()
    }
})

async function excluirMinhaConta() {
    if (!confirm('Tem certeza que deseja excluir permanentemente sua conta?')) return
    const token = localStorage.getItem('token')
    const codUsuario = localStorage.getItem('codUsuario')

    const res = await fetch(`${API_URL}/usuario/${codUsuario}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message)
    if (res.ok) logout()
}

// ==========================================
// VITRINE DE PRODUTOS E CATEGORIAS
// ==========================================
async function carregarCategorias() {
    const res = await fetch(`${API_URL}/categorias`)
    todasCategorias = await res.json()

    const selectFiltro = document.getElementById('filtro-categoria')
    const selectAdmin = document.getElementById('prod-categoria')
    selectFiltro.innerHTML = '<option value="">Todas as Categorias</option>'
    selectAdmin.innerHTML = ''

    todasCategorias.forEach(cat => {
        selectFiltro.innerHTML += `<option value="${cat.codCategoria}">${cat.nome}</option>`
        selectAdmin.innerHTML += `<option value="${cat.codCategoria}">${cat.nome}</option>`
    })
    renderizarTabelaAdminCategorias()
}

async function carregarProdutos() {
    const res = await fetch(`${API_URL}/produtos`)
    const dados = await res.json()
    todosProdutos = Array.isArray(dados) ? dados : []
    renderizarProdutos(todosProdutos)
    renderizarTabelaAdminProdutos()

    const selectEst = document.getElementById('est-produto')
    if (selectEst) {
        selectEst.innerHTML = ''
        todosProdutos.forEach(p => {
            selectEst.innerHTML += `<option value="${p.codProduto}">${p.nome}</option>`
        })
    }
}

function gerarCamisaSVG(cor1, cor2, padrao) {
    let detalhe = ''
    if (padrao === 'LISTRAS') {
        detalhe = `<rect x="42" y="25" width="8" height="70" fill="${cor2}"/><rect x="58" y="25" width="8" height="70" fill="${cor2}"/>`
    } else if (padrao === 'FAIXAS') {
        detalhe = `<rect x="30" y="50" width="50" height="14" fill="${cor2}"/>`
    } else if (padrao === 'DIAGONAL') {
        detalhe = `<polygon points="30,30 80,75 80,90 30,45" fill="${cor2}"/>`
    } else if (padrao === 'METADES') {
        detalhe = `<rect x="55" y="20" width="25" height="75" fill="${cor2}"/>`
    }
    return `
        <svg viewBox="0 0 110 105">
            <path d="M30,20 L10,38 L22,50 L30,42 L30,95 L80,95 L80,42 L88,50 L100,38 L80,20 L65,25 Q55,32 45,25 Z" fill="${cor1}" stroke="#222" stroke-width="2"/>
            ${detalhe}
        </svg>
    `
}

function obterQtdDisponivel(prod, tamanho) {
    if (!Array.isArray(prod.estoque)) return 0
    const reg = prod.estoque.find(e => e.tamanho === tamanho)
    return reg ? Number(reg.quantidade) : 0
}

function renderizarProdutos(lista) {
    const container = document.getElementById('lista-produtos')
    container.innerHTML = ''

    lista.forEach(prod => {
        const svgPadrao = gerarCamisaSVG(prod.corPrimaria || '#1b4332', prod.corSecundaria || '#ffffff', prod.padrao)
        const visual = prod.imagemUrl
            ? `<img src="${prod.imagemUrl}" alt="${prod.nome}" onerror="this.outerHTML=\`${svgPadrao.replace(/"/g, '&quot;')}\`">`
            : svgPadrao

        const tamanhos = ['P', 'M', 'G', 'GG']
        const totalEstoque = tamanhos.reduce((acc, t) => acc + obterQtdDisponivel(prod, t), 0)
        const opcoesTamanho = tamanhos.map(t => {
            const qtd = obterQtdDisponivel(prod, t)
            return `<option value="${t}" ${qtd <= 0 ? 'disabled' : ''}>${t} (${qtd} disp.)</option>`
        }).join('')

        container.innerHTML += `
            <div class="card-produto">
                ${visual}
                <h3>${prod.nome}</h3>
                <small>${prod.time} • ${prod.temporada} ${prod.categoria ? `• ${prod.categoria.nome}` : ''}</small>
                ${prod.descricao ? `<p class="desc-card">${prod.descricao}</p>` : ''}
                <div class="preco">R$ ${Number(prod.preco).toFixed(2)}</div>
                <div style="font-size:0.8rem;margin-bottom:6px;color:${totalEstoque > 0 ? '#15803d' : '#b91c1c'};font-weight:600;">
                    ${totalEstoque > 0 ? `Em estoque: ${totalEstoque} un.` : 'Produto Esgotado (0 un.)'}
                </div>
                <div class="acoes-card">
                    <select id="tam-${prod.codProduto}">
                        ${opcoesTamanho}
                    </select>
                    <button class="btn-primario" onclick="adicionarCarrinho(${prod.codProduto})">Comprar</button>
                </div>
            </div>
        `
    })
}

function filtrarProdutos() {
    const termo = document.getElementById('busca-nome').value.toLowerCase()
    const cat = document.getElementById('filtro-categoria').value

    const filtrados = todosProdutos.filter(p => {
        const bateNome = p.nome.toLowerCase().includes(termo) || p.time.toLowerCase().includes(termo)
        const bateCat = cat === '' || String(p.idCategoria) === cat
        return bateNome && bateCat
    })
    renderizarProdutos(filtrados)
}

// ==========================================
// CARRINHO, DESCONTO, PEDIDOS E ENTREGAS
// ==========================================
function adicionarCarrinho(codProduto) {
    const prod = todosProdutos.find(p => p.codProduto === codProduto)
    if (!prod) return

    const tamanho = document.getElementById(`tam-${codProduto}`).value
    const qtdDisponivel = obterQtdDisponivel(prod, tamanho)

    if (qtdDisponivel <= 0) {
        alert(`Estoque esgotado para "${prod.nome}" no tamanho ${tamanho}!`)
        return
    }

    const existente = carrinho.find(i => i.codProduto === codProduto && i.tamanho === tamanho)
    const qtdNoCarrinho = existente ? existente.quantidade : 0

    if (qtdNoCarrinho + 1 > qtdDisponivel) {
        alert(`Quantidade máxima disponível em estoque para o tamanho ${tamanho}: ${qtdDisponivel} unidade(s).`)
        return
    }

    if (existente) {
        existente.quantidade++
    } else {
        carrinho.push({
            codProduto: prod.codProduto,
            nome: prod.nome,
            preco: Number(prod.preco),
            tamanho,
            quantidade: 1
        })
    }
    salvarCarrinho()
    alert(`${prod.nome} (${tamanho}) adicionado ao carrinho!`)
}

function removerCarrinho(index) {
    carrinho.splice(index, 1)
    salvarCarrinho()
    renderizarCarrinho()
}

function salvarCarrinho() {
    localStorage.setItem('carrinho', JSON.stringify(carrinho))
    atualizarContadorCarrinho()
}

function atualizarContadorCarrinho() {
    const total = carrinho.reduce((acc, item) => acc + item.quantidade, 0)
    document.getElementById('qtd-carrinho').innerText = total
}

function calcularTotaisCarrinho() {
    const subtotal = carrinho.reduce((acc, item) => acc + item.preco * item.quantidade, 0)
    const formaPagamento = document.getElementById('forma-pagamento')?.value || 'PIX'

    let percentualDesconto = 0
    if (subtotal >= 500) {
        percentualDesconto = 10
    } else if (formaPagamento === 'PIX' && subtotal > 0) {
        percentualDesconto = 5
    }

    const desconto = Number(((subtotal * percentualDesconto) / 100).toFixed(2))
    const total = Number((subtotal - desconto).toFixed(2))
    return { subtotal, percentualDesconto, desconto, total, formaPagamento }
}

function renderizarCarrinho() {
    const container = document.getElementById('itens-carrinho')
    container.innerHTML = ''

    carrinho.forEach((item, index) => {
        container.innerHTML += `
            <div class="item-carrinho">
                <div>
                    <strong>${item.nome}</strong> (Tam: ${item.tamanho})<br>
                    ${item.quantidade}x R$ ${item.preco.toFixed(2)}
                </div>
                <button class="btn-excluir" onclick="removerCarrinho(${index})">Remover</button>
            </div>
        `
    })

    const { subtotal, percentualDesconto, desconto, total } = calcularTotaisCarrinho()
    document.getElementById('subtotal-carrinho').innerText = subtotal.toFixed(2)
    document.getElementById('perc-desconto-carrinho').innerText = percentualDesconto
    document.getElementById('valor-desconto-carrinho').innerText = desconto.toFixed(2)
    document.getElementById('total-carrinho').innerText = total.toFixed(2)
}

async function finalizarPedido() {
    const token = localStorage.getItem('token')
    const codUsuario = localStorage.getItem('codUsuario')

    if (!token) {
        alert('Faça login para finalizar a compra!')
        return mostrarSecao('auth')
    }
    if (carrinho.length === 0) return alert('Seu carrinho está vazio!')

    const { subtotal, percentualDesconto, desconto, total, formaPagamento } = calcularTotaisCarrinho()

    try {
        const resPedido = await fetch(`${API_URL}/pedido`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': token },
            body: JSON.stringify({
                idUsuario: Number(codUsuario),
                subtotal,
                percentualDesconto,
                desconto,
                frete: 0,
                total,
                formaPagamento,
                itens: carrinho.map(item => ({
                    idProduto: item.codProduto,
                    tamanho: item.tamanho,
                    quantidade: item.quantidade,
                    precoUnit: item.preco
                }))
            })
        })

        const dataPedido = await resPedido.json()
        if (!resPedido.ok) return alert(dataPedido.message || 'Erro ao criar pedido.')

        const novoCodPedido = dataPedido.codPedido

        const resUser = await fetch(`${API_URL}/usuario/${codUsuario}`, {
            headers: { 'Authorization': token }
        })
        const user = await resUser.json()

        await fetch(`${API_URL}/entrega`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': token },
            body: JSON.stringify({
                idPedido: novoCodPedido,
                cep: user.cep,
                rua: user.rua,
                numero: user.numero,
                complemento: user.complemento,
                bairro: user.bairro,
                cidade: user.cidade,
                uf: user.uf
            })
        })

        carrinho = []
        salvarCarrinho()
        renderizarCarrinho()
        await carregarProdutos()
        alert('Pedido finalizado com sucesso!')
        mostrarSecao('meus-pedidos')
    } catch (err) {
        console.error(err)
        alert('Erro ao processar pedido.')
    }
}

async function carregarMeusPedidos() {
    const token = localStorage.getItem('token')
    const codUsuario = Number(localStorage.getItem('codUsuario'))
    const container = document.getElementById('lista-meus-pedidos')
    container.innerHTML = 'Carregando...'

    const res = await fetch(`${API_URL}/pedidos`, {
        headers: { 'Authorization': token }
    })
    const pedidos = await res.json()
    const meus = pedidos.filter(p => p.idUsuario === codUsuario)

    container.innerHTML = meus.length === 0 ? '<p>Você ainda não fez nenhum pedido.</p>' : ''
    meus.forEach(ped => {
        const itensHtml = (ped.itens || []).map(i => `• ${i.quantidade}x ${i.produto?.nome || 'Camisa'} (${i.tamanho})`).join('<br>')
        const entrega = ped.entrega
            ? `Status Entrega: <strong>${ped.entrega.status}</strong> | Rastreio: <strong>${ped.entrega.codigoRastreio || 'Aguardando postagem'}</strong>`
            : 'Entrega não gerada'

        container.innerHTML += `
            <div class="card-form">
                <h3>Pedido #${ped.codPedido} — <span class="badge">${ped.status}</span></h3>
                <p><strong>Subtotal:</strong> R$ ${Number(ped.subtotal).toFixed(2)} | <strong>Desconto:</strong> R$ ${Number(ped.desconto || 0).toFixed(2)}</p>
                <p><strong>Total Pago:</strong> R$ ${Number(ped.total).toFixed(2)} (${ped.formaPagamento})</p>
                <div><strong>Itens:</strong><br>${itensHtml}</div>
                <p style="font-size:0.85rem; color:#1b4332;">${entrega}</p>
            </div>
        `
    })
}

// ==========================================
// PAINEL ADMIN - CARREGAR TODOS OS DADOS
// ==========================================
async function carregarDadosAdmin() {
    const token = localStorage.getItem('token')
    await carregarCategorias()
    await carregarProdutos()

    const resEst = await fetch(`${API_URL}/estoques`, { headers: { 'Authorization': token } })
    todosEstoques = await resEst.json()
    renderizarTabelaAdminEstoques()

    const resPed = await fetch(`${API_URL}/pedidos`, { headers: { 'Authorization': token } })
    todosPedidos = await resPed.json()
    renderizarTabelaAdminPedidos()

    const resUser = await fetch(`${API_URL}/usuarios`, { headers: { 'Authorization': token } })
    todosUsuarios = await resUser.json()
    renderizarTabelaAdminUsuarios()

    renderizarGraficosRelatorios()
}

// ==========================================
// RELATÓRIOS GERENCIAIS (CHART.JS)
// ==========================================
function renderizarGraficosRelatorios() {
    const ctxCat = document.getElementById('grafico-vendas-categoria')
    const ctxEst = document.getElementById('grafico-estoque-produtos')
    if (!ctxCat || !ctxEst || typeof Chart === 'undefined') return

    // Gráfico 1: Vendas por Categoria (R$)
    const mapaVendasCat = {}
    todasCategorias.forEach(c => { mapaVendasCat[c.nome] = 0 })

    todosPedidos.filter(p => p.status !== 'CANCELADO').forEach(ped => {
        (ped.itens || []).forEach(item => {
            const prod = todosProdutos.find(pr => pr.codProduto === item.idProduto)
            const nomeCat = prod?.categoria?.nome || 'Outros'
            const valor = Number(item.quantidade) * Number(item.precoUnit)
            mapaVendasCat[nomeCat] = (mapaVendasCat[nomeCat] || 0) + valor
        })
    })

    if (chartVendasCategoria) chartVendasCategoria.destroy()
    chartVendasCategoria = new Chart(ctxCat, {
        type: 'bar',
        data: {
            labels: Object.keys(mapaVendasCat),
            datasets: [{
                label: 'Faturamento por Categoria (R$)',
                data: Object.values(mapaVendasCat),
                backgroundColor: ['#1b4332', '#2d6a4f', '#40916c', '#52b788', '#74c69d']
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } }
        }
    })

    // Gráfico 2: Estoque Total por Camisa (Unidades)
    const labelsProdutos = todosProdutos.map(p => p.nome)
    const qtdsProdutos = todosProdutos.map(p =>
        (p.estoque || []).reduce((acc, e) => acc + Number(e.quantidade), 0)
    )

    if (chartEstoqueProdutos) chartEstoqueProdutos.destroy()
    chartEstoqueProdutos = new Chart(ctxEst, {
        type: 'doughnut',
        data: {
            labels: labelsProdutos,
            datasets: [{
                label: 'Unidades em Estoque',
                data: qtdsProdutos,
                backgroundColor: ['#1b4332', '#d97706', '#0369a1', '#15803d', '#b91c1c', '#6d28d9']
            }]
        },
        options: { responsive: true }
    })
}

// ==========================================
// CONSULTAR POR ID E RENDERIZAÇÃO BONITA
// ==========================================
function formatarCardConsulta(recurso, dados) {
    const badge = (texto, cor = '#1b4332') =>
        `<span style="background:${cor};color:#fff;padding:3px 10px;border-radius:999px;font-size:0.78rem;font-weight:600;">${texto}</span>`

    const linha = (label, valor) =>
        `<div style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #e2e8f0;font-size:0.9rem;">
            <span style="color:#64748b;font-weight:600;">${label}</span>
            <span style="color:#0f172a;text-align:right;font-weight:500;">${valor}</span>
        </div>`

    if (recurso === 'produto') {
        const svg = gerarCamisaSVG(dados.corPrimaria || '#1b4332', dados.corSecundaria || '#ffffff', dados.padrao)
        const visual = dados.imagemUrl
            ? `<img src="${dados.imagemUrl}" alt="${dados.nome}" style="width:90px;height:90px;object-fit:contain;border-radius:8px;background:#fff;padding:6px;border:1px solid #e2e8f0;" onerror="this.outerHTML=\`${svg.replace(/"/g, '&quot;')}\`">`
            : `<div style="width:90px;height:90px;">${svg}</div>`

        const estoquesHtml = Array.isArray(dados.estoque) && dados.estoque.length > 0
            ? dados.estoque.map(e =>
                `<span style="display:inline-block;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;padding:4px 10px;border-radius:6px;font-size:0.82rem;font-weight:600;margin:3px 4px 0 0;">
                    Tam ${e.tamanho}: ${e.quantidade} un.
                </span>`
            ).join('')
            : '<span style="color:#94a3b8;font-size:0.85rem;">Sem estoque cadastrado</span>'

        return `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:5px solid #1b4332;border-radius:10px;padding:16px;margin-top:12px;">
                <div style="display:flex;align-items:center;gap:14px;margin-bottom:12px;">
                    ${visual}
                    <div>
                        <div style="margin-bottom:4px;">${badge(`Camisa #${dados.codProduto}`)} ${dados.destaque ? badge('Destaque', '#d97706') : ''}</div>
                        <h4 style="margin:4px 0;color:#0f172a;font-size:1.1rem;">${dados.nome}</h4>
                        <small style="color:#475569;">${dados.time} • Temporada ${dados.temporada}</small>
                    </div>
                </div>
                ${dados.descricao ? `<p style="font-size:0.88rem;color:#334155;background:#fff;padding:8px 10px;border-radius:6px;border:1px solid #e2e8f0;margin:0 0 10px;">${dados.descricao}</p>` : ''}
                ${linha('Preço', `<strong style="color:#15803d;font-size:1rem;">R$ ${Number(dados.preco).toFixed(2)}</strong>`)}
                ${linha('Categoria', dados.categoria?.nome || `ID ${dados.idCategoria}`)}
                ${linha('Padrão / Cores', `${dados.padrao || 'LISA'} &nbsp;<span style="display:inline-block;width:14px;height:14px;background:${dados.corPrimaria};border:1px solid #333;border-radius:3px;vertical-align:middle;"></span> <span style="display:inline-block;width:14px;height:14px;background:${dados.corSecundaria};border:1px solid #333;border-radius:3px;vertical-align:middle;"></span>`)}
                <div style="padding-top:10px;">
                    <span style="color:#64748b;font-weight:600;font-size:0.85rem;display:block;margin-bottom:4px;">Estoque Disponível:</span>
                    ${estoquesHtml}
                </div>
            </div>
        `
    }

    if (recurso === 'categoria') {
        return `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:5px solid #1b4332;border-radius:10px;padding:16px;margin-top:12px;">
                <div style="margin-bottom:8px;">${badge(`Categoria #${dados.codCategoria}`)}</div>
                <h4 style="margin:4px 0 10px;color:#0f172a;">${dados.nome}</h4>
                ${linha('Descrição', dados.descricao || 'Sem descrição')}
            </div>
        `
    }

    if (recurso === 'estoque') {
        return `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:5px solid #1b4332;border-radius:10px;padding:16px;margin-top:12px;">
                <div style="margin-bottom:8px;">${badge(`Estoque #${dados.codEstoque}`)}</div>
                ${linha('Produto', dados.produto?.nome || `Produto #${dados.idProduto}`)}
                ${linha('Tamanho', `<strong>${dados.tamanho}</strong>`)}
                ${linha('Quantidade em Estoque', `<strong style="color:#15803d;">${dados.quantidade} unidades</strong>`)}
            </div>
        `
    }

    if (recurso === 'pedido') {
        const itensHtml = (dados.itens || []).map(i =>
            `<div style="padding:4px 0;font-size:0.88rem;">• <strong>${i.quantidade}x</strong> ${i.produto?.nome || `Produto #${i.idProduto}`} (Tam: ${i.tamanho}) — R$ ${Number(i.precoUnit).toFixed(2)}</div>`
        ).join('') || '<small style="color:#94a3b8;">Nenhum item</small>'

        return `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:5px solid #1b4332;border-radius:10px;padding:16px;margin-top:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    ${badge(`Pedido #${dados.codPedido}`)}
                    ${badge(dados.status, dados.status === 'CANCELADO' ? '#b91c1c' : '#15803d')}
                </div>
                ${linha('Cliente', `${dados.cliente?.nome || `ID ${dados.idUsuario}`} (${dados.cliente?.email || '-'})`)}
                ${linha('Forma de Pagamento', dados.formaPagamento)}
                ${linha('Subtotal / Desconto', `R$ ${Number(dados.subtotal).toFixed(2)} / - R$ ${Number(dados.desconto || 0).toFixed(2)}`)}
                ${linha('Total', `<strong style="color:#15803d;font-size:1rem;">R$ ${Number(dados.total).toFixed(2)}</strong>`)}
                <div style="margin-top:10px;background:#fff;padding:10px;border-radius:6px;border:1px solid #e2e8f0;">
                    <strong style="font-size:0.85rem;color:#475569;">Itens do Pedido:</strong>
                    ${itensHtml}
                </div>
                ${dados.entrega ? `
                    <div style="margin-top:8px;background:#ecfdf5;padding:10px;border-radius:6px;border:1px solid #a7f3d0;font-size:0.85rem;">
                        <strong>Entrega #${dados.entrega.codEntrega}:</strong> ${dados.entrega.status} | Rastreio: <strong>${dados.entrega.codigoRastreio || 'Aguardando'}</strong><br>
                        Endereço: ${dados.entrega.rua}, ${dados.entrega.numero} - ${dados.entrega.bairro}, ${dados.entrega.cidade}/${dados.entrega.uf} (CEP ${dados.entrega.cep})
                    </div>
                ` : ''}
            </div>
        `
    }

    if (recurso === 'item-pedido') {
        return `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:5px solid #1b4332;border-radius:10px;padding:16px;margin-top:12px;">
                <div style="margin-bottom:8px;">${badge(`Item do Pedido #${dados.codItem}`)}</div>
                ${linha('Pedido Vinculado', `#${dados.idPedido}`)}
                ${linha('Produto', dados.produto?.nome || `Produto #${dados.idProduto}`)}
                ${linha('Tamanho', dados.tamanho)}
                ${linha('Quantidade', `${dados.quantidade} un.`)}
                ${linha('Preço Unitário', `R$ ${Number(dados.precoUnit).toFixed(2)}`)}
            </div>
        `
    }

    if (recurso === 'entrega') {
        return `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:5px solid #1b4332;border-radius:10px;padding:16px;margin-top:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    ${badge(`Entrega #${dados.codEntrega}`)}
                    ${badge(dados.status, '#0369a1')}
                </div>
                ${linha('Pedido', `#${dados.idPedido}`)}
                ${linha('Código de Rastreio', dados.codigoRastreio || 'Não informado')}
                ${linha('CEP', dados.cep)}
                ${linha('Endereço', `${dados.rua}, ${dados.numero} ${dados.complemento ? `(${dados.complemento})` : ''}`)}
                ${linha('Bairro / Cidade', `${dados.bairro} — ${dados.cidade}/${dados.uf}`)}
            </div>
        `
    }

    if (recurso === 'usuario') {
        return `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:5px solid #1b4332;border-radius:10px;padding:16px;margin-top:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    ${badge(`Usuário #${dados.codUsuario}`)}
                    ${badge(dados.perfil, dados.perfil === 'ADMIN' ? '#7c2d12' : '#1b4332')}
                </div>
                <h4 style="margin:4px 0 10px;color:#0f172a;">${dados.nome}</h4>
                ${linha('E-mail', dados.email)}
                ${linha('Telefone', dados.telefone || '-')}
                ${linha('CEP', dados.cep || '-')}
                ${linha('Endereço', `${dados.rua || '-'}, ${dados.numero || ''} ${dados.complemento ? `(${dados.complemento})` : ''}`)}
                ${linha('Cidade / UF', `${dados.bairro || '-'} — ${dados.cidade || '-'}/${dados.uf || '-'}`)}
            </div>
        `
    }

    return `<pre style="background:#f1f5f9;padding:12px;border-radius:6px;margin-top:10px;">${JSON.stringify(dados, null, 2)}</pre>`
}

async function consultarPorId(recurso, inputId, resultadoId) {
    const id = document.getElementById(inputId).value.trim()
    const box = document.getElementById(resultadoId)
    const token = localStorage.getItem('token')

    if (!id) {
        alert('Digite um ID válido para consultar!')
        return
    }

    box.innerHTML = '<p style="color:#64748b;margin-top:10px;">Consultando...</p>'

    try {
        const res = await fetch(`${API_URL}/${recurso}/${id}`, {
            headers: { 'Authorization': token }
        })
        const dados = await res.json()

        if (!res.ok) {
            box.innerHTML = `<div style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;padding:12px;border-radius:8px;margin-top:10px;"><strong>Aviso:</strong> ${dados.message || 'Registro não encontrado!'}</div>`
            return
        }

        box.innerHTML = formatarCardConsulta(recurso, dados)
    } catch (err) {
        console.error('Erro ao consultar por ID:', err)
        box.innerHTML = `<div style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;padding:12px;border-radius:8px;margin-top:10px;">Erro de conexão ao consultar o servidor.</div>`
    }
}

function limparConsulta(inputId, resultadoId) {
    document.getElementById(inputId).value = ''
    document.getElementById(resultadoId).innerHTML = ''
}

async function consultarRegistro(rota, titulo) {
    const token = localStorage.getItem('token')
    const recurso = rota.split('/')[0]

    try {
        const res = await fetch(`${API_URL}/${rota}`, {
            headers: { 'Authorization': token }
        })
        const dados = await res.json()
        if (!res.ok) return alert(dados.message || 'Registro não encontrado!')

        const antigo = document.getElementById('modal-consulta-admin')
        if (antigo) antigo.remove()

        const modal = document.createElement('div')
        modal.id = 'modal-consulta-admin'
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.6);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;'
        modal.innerHTML = `
            <div style="background:#fff;max-width:520px;width:100%;border-radius:12px;padding:20px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);max-height:85vh;overflow-y:auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <h3 style="margin:0;color:#1b4332;">Detalhes — ${titulo}</h3>
                    <button onclick="document.getElementById('modal-consulta-admin').remove()" style="background:#ef4444;color:#fff;border:none;border-radius:6px;padding:6px 12px;cursor:pointer;font-weight:bold;">Fechar ✕</button>
                </div>
                ${formatarCardConsulta(recurso, dados)}
            </div>
        `
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove()
        })
        document.body.appendChild(modal)
    } catch (err) {
        console.error(err)
        alert('Erro ao consultar registro no servidor.')
    }
}

// --- 1. CRUD PRODUTOS (ADMIN) ---
document.getElementById('form-produto').addEventListener('submit', async (e) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    const idEdicao = document.getElementById('prod-id').value

    const payload = {
        nome: document.getElementById('prod-nome').value,
        descricao: document.getElementById('prod-desc').value || null,
        time: document.getElementById('prod-time').value,
        temporada: document.getElementById('prod-temporada').value,
        preco: Number(document.getElementById('prod-preco').value),
        corPrimaria: document.getElementById('prod-cor1').value,
        corSecundaria: document.getElementById('prod-cor2').value,
        padrao: document.getElementById('prod-padrao').value,
        imagemUrl: document.getElementById('prod-img').value.trim() || null,
        idCategoria: Number(document.getElementById('prod-categoria').value)
    }

    const url = idEdicao ? `${API_URL}/produto/${idEdicao}` : `${API_URL}/produto`
    const method = idEdicao ? 'PUT' : 'POST'

    const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify(payload)
    })

    const data = await res.json()
    alert(data.message || 'Produto salvo!')
    if (res.ok) {
        cancelarEdicaoProduto()
        await carregarProdutos()
    }
})

function prepararEdicaoProduto(codProduto) {
    const prod = todosProdutos.find(p => p.codProduto === codProduto)
    if (!prod) return

    document.getElementById('prod-id').value = prod.codProduto
    document.getElementById('prod-nome').value = prod.nome
    document.getElementById('prod-desc').value = prod.descricao || ''
    document.getElementById('prod-time').value = prod.time
    document.getElementById('prod-temporada').value = prod.temporada
    document.getElementById('prod-preco').value = prod.preco
    document.getElementById('prod-cor1').value = prod.corPrimaria
    document.getElementById('prod-cor2').value = prod.corSecundaria
    document.getElementById('prod-padrao').value = prod.padrao
    document.getElementById('prod-img').value = prod.imagemUrl || ''
    document.getElementById('prod-categoria').value = prod.idCategoria

    document.getElementById('titulo-form-produto').innerText = `Editando Camisa #${prod.codProduto}`
    document.getElementById('btn-salvar-produto').innerText = 'Salvar Alterações'
    document.getElementById('btn-cancelar-edicao').classList.remove('oculto')
    document.getElementById('form-produto').scrollIntoView({ behavior: 'smooth' })
}

function cancelarEdicaoProduto() {
    document.getElementById('form-produto').reset()
    document.getElementById('prod-id').value = ''
    document.getElementById('titulo-form-produto').innerText = 'Nova Camisa'
    document.getElementById('btn-salvar-produto').innerText = 'Cadastrar Camisa'
    document.getElementById('btn-cancelar-edicao').classList.add('oculto')
}

async function excluirProduto(codProduto) {
    if (!confirm('Tem certeza que deseja excluir esta camisa?')) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/produto/${codProduto}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message)
    if (res.ok) await carregarProdutos()
}

function renderizarTabelaAdminProdutos() {
    const tbody = document.getElementById('tabela-admin-produtos')
    if (!tbody) return
    tbody.innerHTML = ''
    todosProdutos.forEach(prod => {
        const miniVisual = prod.imagemUrl
            ? `<img src="${prod.imagemUrl}" width="40" height="40" style="object-fit:contain;">`
            : `<span style="display:inline-block;width:24px;height:24px;background:${prod.corPrimaria};border:2px solid ${prod.corSecundaria};border-radius:4px;"></span>`

        tbody.innerHTML += `
            <tr>
                <td>${prod.codProduto}</td>
                <td>${miniVisual}</td>
                <td>${prod.nome}</td>
                <td>${prod.time} (${prod.temporada})</td>
                <td>R$ ${Number(prod.preco).toFixed(2)}</td>
                <td>
                    <button class="btn-primario" onclick="consultarRegistro('produto/${prod.codProduto}', 'Camisa #${prod.codProduto}')">Consultar</button>
                    <button class="btn-editar" onclick="prepararEdicaoProduto(${prod.codProduto})">Editar</button>
                    <button class="btn-excluir" onclick="excluirProduto(${prod.codProduto})">Excluir</button>
                </td>
            </tr>
        `
    })
}

// --- 2. CRUD CATEGORIAS (ADMIN) ---
document.getElementById('form-categoria').addEventListener('submit', async (e) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    const idEdicao = document.getElementById('cat-id').value

    const payload = {
        nome: document.getElementById('cat-nome').value,
        descricao: document.getElementById('cat-desc').value
    }

    const url = idEdicao ? `${API_URL}/categoria/${idEdicao}` : `${API_URL}/categoria`
    const method = idEdicao ? 'PUT' : 'POST'

    const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify(payload)
    })
    const data = await res.json()
    alert(data.message || 'Categoria salva!')
    if (res.ok) {
        cancelarEdicaoCategoria()
        await carregarCategorias()
    }
})

function prepararEdicaoCategoria(codCategoria) {
    const cat = todasCategorias.find(c => c.codCategoria === codCategoria)
    if (!cat) return
    document.getElementById('cat-id').value = cat.codCategoria
    document.getElementById('cat-nome').value = cat.nome
    document.getElementById('cat-desc').value = cat.descricao || ''
    document.getElementById('titulo-form-categoria').innerText = `Editando Categoria #${cat.codCategoria}`
    document.getElementById('btn-salvar-cat').innerText = 'Salvar Alterações'
    document.getElementById('btn-cancelar-cat').classList.remove('oculto')
}

function cancelarEdicaoCategoria() {
    document.getElementById('form-categoria').reset()
    document.getElementById('cat-id').value = ''
    document.getElementById('titulo-form-categoria').innerText = 'Nova Categoria'
    document.getElementById('btn-salvar-cat').innerText = 'Salvar Categoria'
    document.getElementById('btn-cancelar-cat').classList.add('oculto')
}

async function excluirCategoria(codCategoria) {
    if (!confirm('Excluir esta categoria?')) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/categoria/${codCategoria}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message)
    if (res.ok) await carregarCategorias()
}

function renderizarTabelaAdminCategorias() {
    const tbody = document.getElementById('tabela-admin-categorias')
    if (!tbody) return
    tbody.innerHTML = ''
    todasCategorias.forEach(cat => {
        tbody.innerHTML += `
            <tr>
                <td>${cat.codCategoria}</td>
                <td>${cat.nome}</td>
                <td>${cat.descricao || '-'}</td>
                <td>
                    <button class="btn-primario" onclick="consultarRegistro('categoria/${cat.codCategoria}', 'Categoria #${cat.codCategoria}')">Consultar</button>
                    <button class="btn-editar" onclick="prepararEdicaoCategoria(${cat.codCategoria})">Editar</button>
                    <button class="btn-excluir" onclick="excluirCategoria(${cat.codCategoria})">Excluir</button>
                </td>
            </tr>
        `
    })
}

// --- 3. CRUD ESTOQUES (ADMIN) ---
document.getElementById('form-estoque').addEventListener('submit', async (e) => {
    e.preventDefault()
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/estoque`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({
            idProduto: Number(document.getElementById('est-produto').value),
            tamanho: document.getElementById('est-tamanho').value,
            quantidade: Number(document.getElementById('est-qtd').value)
        })
    })
    const data = await res.json()
    alert(data.message || 'Estoque salvo!')
    if (res.ok) {
        e.target.reset()
        await carregarDadosAdmin()
    }
})

function renderizarTabelaAdminEstoques() {
    const tbody = document.getElementById('tabela-admin-estoques')
    if (!tbody) return
    tbody.innerHTML = ''
    todosEstoques.forEach(est => {
        tbody.innerHTML += `
            <tr>
                <td>${est.codEstoque}</td>
                <td>${est.produto?.nome || 'Produto #' + est.idProduto}</td>
                <td><strong>${est.tamanho}</strong></td>
                <td>${est.quantidade} un.</td>
                <td>
                    <button class="btn-primario" onclick="consultarRegistro('estoque/${est.codEstoque}', 'Estoque #${est.codEstoque}')">Consultar</button>
                    <button class="btn-editar" onclick="editarQuantidadeEstoque(${est.codEstoque}, ${est.quantidade})">Alterar Qtd</button>
                    <button class="btn-excluir" onclick="excluirEstoque(${est.codEstoque})">Excluir</button>
                </td>
            </tr>
        `
    })
}

async function editarQuantidadeEstoque(codEstoque, qtdAtual) {
    const novaQtd = prompt('Nova quantidade em estoque:', qtdAtual)
    if (novaQtd === null) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/estoque/${codEstoque}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({ quantidade: Number(novaQtd) })
    })
    const data = await res.json()
    alert(data.message || 'Quantidade atualizada!')
    if (res.ok) await carregarDadosAdmin()
}

async function excluirEstoque(codEstoque) {
    if (!confirm('Remover este registro de estoque?')) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/estoque/${codEstoque}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message)
    if (res.ok) await carregarDadosAdmin()
}

// --- 4. CRUD PEDIDOS, ITENS E ENTREGAS (ADMIN) ---
function renderizarTabelaAdminPedidos() {
    const tbody = document.getElementById('tabela-admin-pedidos')
    if (!tbody) return
    tbody.innerHTML = ''

    todosPedidos.forEach(ped => {
        const itensHtml = (ped.itens || []).map(i =>
            `${i.quantidade}x ${i.produto?.nome || 'Camisa'} (${i.tamanho}) 
            <button style="color:#1b4332;border:none;background:none;cursor:pointer;" title="Consultar item" onclick="consultarRegistro('item-pedido/${i.codItem}', 'Item Pedido #${i.codItem}')">[ver]</button>
            <button style="color:#d97706;border:none;background:none;cursor:pointer;" title="Editar qtd" onclick="editarItemPedido(${i.codItem}, ${i.quantidade})">[edit]</button>
            <button style="color:red;border:none;background:none;cursor:pointer;" title="Remover item" onclick="excluirItemPedido(${i.codItem})">[x]</button>`
        ).join('<br>')

        const entregaInfo = ped.entrega
            ? `Status: <strong>${ped.entrega.status}</strong><br>Rastreio: <strong>${ped.entrega.codigoRastreio || 'Sem código'}</strong>`
            : 'Sem entrega'

        tbody.innerHTML += `
            <tr>
                <td>#${ped.codPedido}</td>
                <td>${ped.cliente?.nome || 'ID ' + ped.idUsuario}</td>
                <td>${itensHtml || '-'}<br><button class="btn-editar" style="margin-top:4px;font-size:0.75rem;" onclick="adicionarItemNoPedido(${ped.codPedido})">+ Item</button></td>
                <td>R$ ${Number(ped.total).toFixed(2)}<br><small>${ped.formaPagamento}</small></td>
                <td><span class="badge">${ped.status}</span></td>
                <td>${entregaInfo}</td>
                <td>
                    <button class="btn-primario" onclick="consultarRegistro('pedido/${ped.codPedido}', 'Pedido #${ped.codPedido}')">Consultar Pedido</button><br>
                    <button class="btn-editar" onclick="atualizarStatusPedido(${ped.codPedido}, '${ped.status}')">Status Pedido</button><br>
                    ${ped.entrega
                        ? `<button class="btn-primario" onclick="consultarRegistro('entrega/${ped.entrega.codEntrega}', 'Entrega #${ped.entrega.codEntrega}')">Consultar Entrega</button>
                           <button class="btn-editar" onclick="atualizarEntrega(${ped.entrega.codEntrega}, '${ped.entrega.status}', '${ped.entrega.codigoRastreio || ''}')">Editar Entrega</button>
                           <button class="btn-excluir" onclick="excluirEntrega(${ped.entrega.codEntrega})">Excluir Entrega</button><br>`
                        : `<button class="btn-editar" onclick="criarEntrega(${ped.codPedido})">+ Gerar Entrega</button><br>`}
                    <button class="btn-excluir" onclick="excluirPedido(${ped.codPedido})">Excluir Pedido</button>
                </td>
            </tr>
        `
    })
}

async function atualizarStatusPedido(codPedido, statusAtual) {
    const novoStatus = prompt('Novo status do pedido (CONFIRMADO ou CANCELADO):', statusAtual)
    if (!novoStatus) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/pedido/${codPedido}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({ status: novoStatus.trim().toUpperCase() })
    })
    const data = await res.json()
    alert(data.message || 'Status do pedido atualizado!')
    if (res.ok) await carregarDadosAdmin()
}

async function excluirPedido(codPedido) {
    if (!confirm('Excluir este pedido permanentemente?')) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/pedido/${codPedido}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message)
    if (res.ok) await carregarDadosAdmin()
}

// CRUD ItensPedido (Admin)
async function adicionarItemNoPedido(idPedido) {
    const idProduto = prompt('ID do Produto:')
    const tamanho = prompt('Tamanho (P, M, G, GG):', 'M')
    const quantidade = prompt('Quantidade:', '1')
    if (!idProduto || !tamanho || !quantidade) return

    const prod = todosProdutos.find(p => p.codProduto === Number(idProduto))
    const precoUnit = prod ? Number(prod.preco) : Number(prompt('Preço unitário:', '199.90'))

    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/item-pedido`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({
            idPedido,
            idProduto: Number(idProduto),
            tamanho: tamanho.trim().toUpperCase(),
            quantidade: Number(quantidade),
            precoUnit
        })
    })
    const data = await res.json()
    alert(data.message || 'Item adicionado!')
    if (res.ok) await carregarDadosAdmin()
}

async function editarItemPedido(codItem, qtdAtual) {
    const novaQtd = prompt('Nova quantidade do item:', qtdAtual)
    if (novaQtd === null) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/item-pedido/${codItem}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({ quantidade: Number(novaQtd) })
    })
    const data = await res.json()
    alert(data.message || 'Item atualizado!')
    if (res.ok) await carregarDadosAdmin()
}

async function excluirItemPedido(codItem) {
    if (!confirm('Remover este item do pedido?')) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/item-pedido/${codItem}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message || 'Item removido!')
    if (res.ok) await carregarDadosAdmin()
}

// CRUD Entregas (Admin)
async function criarEntrega(idPedido) {
    const cep = prompt('CEP (8 dígitos):')
    const rua = prompt('Rua:')
    const numero = prompt('Número:')
    const bairro = prompt('Bairro:')
    const cidade = prompt('Cidade:')
    const uf = prompt('UF (ex: SC):')
    if (!cep || !rua || !numero || !bairro || !cidade || !uf) return

    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/entrega`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({ idPedido, cep, rua, numero, bairro, cidade, uf: uf.toUpperCase() })
    })
    const data = await res.json()
    alert(data.message || 'Entrega criada!')
    if (res.ok) await carregarDadosAdmin()
}

async function atualizarEntrega(codEntrega, statusAtual, rastreioAtual) {
    const novoStatus = prompt('Status da Entrega (PREPARANDO, ENVIADO, EM_TRANSITO, ENTREGUE, CANCELADO):', statusAtual)
    if (!novoStatus) return
    const novoRastreio = prompt('Código de Rastreio:', rastreioAtual)

    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/entrega/${codEntrega}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({
            status: novoStatus.trim().toUpperCase(),
            codigoRastreio: novoRastreio || null
        })
    })
    const data = await res.json()
    alert(data.message || 'Entrega atualizada!')
    if (res.ok) await carregarDadosAdmin()
}

async function excluirEntrega(codEntrega) {
    if (!confirm('Excluir este registro de entrega?')) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/entrega/${codEntrega}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message || 'Entrega excluída!')
    if (res.ok) await carregarDadosAdmin()
}

// --- 5. CRUD USUÁRIOS (ADMIN) ---
function renderizarTabelaAdminUsuarios() {
    const tbody = document.getElementById('tabela-admin-usuarios')
    if (!tbody) return
    tbody.innerHTML = ''

    todosUsuarios.forEach(u => {
        tbody.innerHTML += `
            <tr>
                <td>${u.codUsuario}</td>
                <td>${u.nome}</td>
                <td>${u.email}</td>
                <td>${u.cidade || '-'}/${u.uf || '-'}</td>
                <td><span class="badge">${u.perfil}</span></td>
                <td>
                    <button class="btn-primario" onclick="consultarRegistro('usuario/${u.codUsuario}', 'Usuário #${u.codUsuario}')">Consultar</button>
                    <button class="btn-editar" onclick="editarUsuarioAdmin(${u.codUsuario})">Editar</button>
                    <button class="btn-excluir" onclick="excluirUsuarioAdmin(${u.codUsuario})">Excluir</button>
                </td>
            </tr>
        `
    })
}

async function editarUsuarioAdmin(codUsuario) {
    const user = todosUsuarios.find(u => u.codUsuario === codUsuario)
    if (!user) return

    const novoNome = prompt('Nome do usuário:', user.nome)
    if (!novoNome) return
    const novoEmail = prompt('E-mail:', user.email)
    const novoPerfil = prompt('Perfil (CLIENTE ou ADMIN):', user.perfil)

    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/usuario/${codUsuario}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': token },
        body: JSON.stringify({
            nome: novoNome.trim(),
            email: novoEmail ? novoEmail.trim() : user.email,
            perfil: novoPerfil ? novoPerfil.trim().toUpperCase() : user.perfil
        })
    })
    const data = await res.json()
    alert(data.message || 'Usuário atualizado!')
    if (res.ok) await carregarDadosAdmin()
}

async function excluirUsuarioAdmin(codUsuario) {
    if (!confirm('Tem certeza que deseja excluir este usuário?')) return
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_URL}/usuario/${codUsuario}`, {
        method: 'DELETE',
        headers: { 'Authorization': token }
    })
    const data = await res.json()
    alert(data.message || 'Usuário excluído!')
    if (res.ok) await carregarDadosAdmin()
}