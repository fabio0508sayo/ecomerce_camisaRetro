const ItemPedido = require('../models/ItemPedido')
const Pedido = require('../models/Pedido')
const Produto = require('../models/Produto')
const Estoque = require('../models/Estoque')

// Função auxiliar para recalcular o valorTotal do Pedido sempre que um item muda
const recalcularTotalPedido = async (idPedido) => {
    const itens = await ItemPedido.findAll({ where: { idPedido } })
    const novoTotal = itens.reduce((soma, item) => {
        return soma + (Number(item.quantidade) * Number(item.precoUnit))
    }, 0)

    await Pedido.update({ valorTotal: novoTotal.toFixed(2) }, { where: { codPedido: idPedido } })
}

const cadastrar = async (req, res) => {
    const { idPedido, idProduto, tamanho, quantidade, precoUnit } = req.body

    if (!idPedido || !idProduto || !tamanho || !quantidade) {
        return res.status(400).json({ message: 'idPedido, idProduto, tamanho e quantidade são obrigatórios!' })
    }

    const qtdNumerica = Number(quantidade)
    if (isNaN(qtdNumerica) || qtdNumerica <= 0) {
        return res.status(400).json({ message: 'A quantidade deve ser maior que zero!' })
    }

    const tamanhoPadrao = tamanho.trim().toUpperCase()

    try {
        // 1. Verifica se o Pedido e o Produto existem
        const pedido = await Pedido.findByPk(idPedido)
        if (!pedido) {
            return res.status(404).json({ message: 'Pedido não encontrado!' })
        }

        const produto = await Produto.findByPk(idProduto)
        if (!produto) {
            return res.status(404).json({ message: 'Produto não encontrado!' })
        }

        // 2. Verifica se há saldo disponível no Estoque para esse produto + tamanho
        const registroEstoque = await Estoque.findOne({
            where: { idProduto, tamanho: tamanhoPadrao }
        })

        if (!registroEstoque || registroEstoque.quantidade < qtdNumerica) {
            const disponivel = registroEstoque ? registroEstoque.quantidade : 0
            return res.status(400).json({
                message: `Estoque insuficiente para ${produto.nome} (${tamanhoPadrao}). Disponível: ${disponivel} un.`
            })
        }

        // Usa o precoUnit enviado ou puxa automaticamente do cadastro do Produto
        const precoFinal = precoUnit !== undefined ? Number(precoUnit) : Number(produto.preco)

        // 3. Se o mesmo produto + tamanho já estiver no mesmo pedido, apenas soma a quantidade
        const itemExistente = await ItemPedido.findOne({
            where: { idPedido, idProduto, tamanho: tamanhoPadrao }
        })

        let itemSalvo
        if (itemExistente) {
            itemExistente.quantidade += qtdNumerica
            itemExistente.precoUnit = precoFinal
            await itemExistente.save()
            itemSalvo = itemExistente
        } else {
            itemSalvo = await ItemPedido.create({
                idPedido,
                idProduto,
                tamanho: tamanhoPadrao,
                quantidade: qtdNumerica,
                precoUnit: precoFinal
            })
        }

        // 4. Dá baixa no Estoque e recalcula o total do Pedido
        registroEstoque.quantidade -= qtdNumerica
        await registroEstoque.save()
        await recalcularTotalPedido(idPedido)

        return res.status(201).json({
            message: 'Item adicionado ao pedido com sucesso!',
            dados: itemSalvo
        })

    } catch (err) {
        console.error('Não foi possível cadastrar o Item do pedido:', err)
        return res.status(500).json({ message: 'Não foi possível cadastrar o Item do pedido.' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await ItemPedido.findAll({
            include: [
                { model: Produto, attributes: ['codProduto', 'nome', 'time', 'imagemUrl'] },
                { model: Pedido, attributes: ['codPedido', 'status', 'dataPedido'] }
            ],
            order: [['codItem', 'DESC']]
        })
        return res.status(200).json(dados)
    } catch (err) {
        // Fallback caso a associação no Sequelize use alias diferente
        try {
            const dadosSimples = await ItemPedido.findAll()
            return res.status(200).json(dadosSimples)
        } catch (erroFinal) {
            console.error('Não foi possível listar os Itens do pedido:', erroFinal)
            return res.status(500).json({ message: 'Não foi possível listar os Itens do pedido.' })
        }
    }
}

const consultar = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await ItemPedido.findByPk(id, {
            include: [{ model: Produto }]
        })
        if (!dados) {
            return res.status(404).json({ message: 'Item do pedido não encontrado!' })
        }
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar Item do pedido:', err)
        return res.status(500).json({ message: 'Erro ao consultar Item do pedido!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const { quantidade, precoUnit, tamanho } = req.body

    try {
        const item = await ItemPedido.findByPk(id)
        if (!item) {
            return res.status(404).json({ message: 'Item do pedido não encontrado no banco de dados!' })
        }

        // Se alterou a quantidade, ajusta a diferença no Estoque
        if (quantidade !== undefined) {
            const novaQtd = Number(quantidade)
            if (isNaN(novaQtd) || novaQtd <= 0) {
                return res.status(400).json({ message: 'A quantidade deve ser maior que zero!' })
            }

            const diferenca = novaQtd - item.quantidade
            if (diferenca !== 0) {
                const estoque = await Estoque.findOne({
                    where: { idProduto: item.idProduto, tamanho: item.tamanho }
                })

                if (diferenca > 0 && (!estoque || estoque.quantidade < diferenca)) {
                    return res.status(400).json({ message: 'Estoque insuficiente para aumentar a quantidade!' })
                }

                if (estoque) {
                    estoque.quantidade -= diferenca // Se diferenca for negativa, devolve ao estoque
                    await estoque.save()
                }
            }
            item.quantidade = novaQtd
        }

        if (precoUnit !== undefined) item.precoUnit = Number(precoUnit)
        if (tamanho) item.tamanho = tamanho.trim().toUpperCase()

        await item.save()
        await recalcularTotalPedido(item.idPedido)

        return res.status(200).json(item)

    } catch (err) {
        console.error('Não foi possível atualizar o Item do pedido:', err)
        return res.status(500).json({ message: 'Não foi possível atualizar o Item do pedido.' })
    }
}

const excluir = async (req, res) => {
    const id = req.params.id
    try {
        const item = await ItemPedido.findByPk(id)
        if (!item) {
            return res.status(404).json({ message: 'Item do pedido não encontrado no banco de dados!' })
        }

        const idPedido = item.idPedido

        // Devolve a quantidade removida de volta para o Estoque
        const estoque = await Estoque.findOne({
            where: { idProduto: item.idProduto, tamanho: item.tamanho }
        })
        if (estoque) {
            estoque.quantidade += item.quantidade
            await estoque.save()
        }

        await item.destroy()
        await recalcularTotalPedido(idPedido)

        return res.status(200).json({ message: 'Item excluído e devolvido ao estoque com sucesso!' })
    } catch (err) {
        console.error('Não foi possível excluir o Item do pedido:', err)
        return res.status(500).json({ message: 'Não foi possível excluir o Item do pedido.' })
    }
}

module.exports = { cadastrar, listar, consultar, excluir, atualizar }