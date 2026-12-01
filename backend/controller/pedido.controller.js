const Pedido = require('../models/Pedido')
const Usuario = require('../models/Usuario')
const ItemPedido = require('../models/ItemPedido')
const Produto = require('../models/Produto')
const Estoque = require('../models/Estoque')
const Entrega = require('../models/Entrega')

// Devolve os produtos ao estoque caso o pedido seja cancelado ou excluído
const devolverAoEstoque = async (idPedido) => {
    const itens = await ItemPedido.findAll({ where: { idPedido } })

    for (const item of itens) {
        const estoque = await Estoque.findOne({
            where: { idProduto: item.idProduto, tamanho: item.tamanho }
        })

        if (estoque) {
            estoque.quantidade += Number(item.quantidade)
            await estoque.save()
        }
    }
}

const cadastrar = async (req, res) => {
    const valores = req.body

    if (!valores.idUsuario || valores.subtotal === undefined || !valores.formaPagamento) {
        return res.status(400).json({ message: 'Preencha usuário, subtotal e forma de pagamento!' })
    }

    try {
        const usuario = await Usuario.findByPk(valores.idUsuario)
        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }

        const subtotal = Number(valores.subtotal) || 0
        const percentualDesconto = Number(valores.percentualDesconto) || 0
        const desconto = valores.desconto !== undefined
            ? Number(valores.desconto)
            : Number(((subtotal * percentualDesconto) / 100).toFixed(2))
        const frete = Number(valores.frete) || 0
        const total = valores.total !== undefined
            ? Number(valores.total)
            : Number((subtotal - desconto + frete).toFixed(2))

        // Cria o pedido já com 'CONFIRMADO' por padrão (batendo com o ENUM do banco)
        const novoPedido = await Pedido.create({
            idUsuario: valores.idUsuario,
            subtotal,
            percentualDesconto,
            desconto,
            frete,
            total,
            formaPagamento: valores.formaPagamento,
            status: valores.status || 'CONFIRMADO',
            criadoEm: valores.criadoEm || new Date()
        })

        // Se os itens vierem juntos no checkout, salva e já abate do estoque
        if (Array.isArray(valores.itens) && valores.itens.length > 0) {
            for (const item of valores.itens) {
                const tamanho = String(item.tamanho).trim().toUpperCase()
                const qtd = Number(item.quantidade)

                const estoque = await Estoque.findOne({
                    where: { idProduto: item.idProduto, tamanho }
                })

                if (!estoque || estoque.quantidade < qtd) {
                    await devolverAoEstoque(novoPedido.codPedido)
                    await ItemPedido.destroy({ where: { idPedido: novoPedido.codPedido } })
                    await novoPedido.destroy()

                    return res.status(400).json({
                        message: `Estoque insuficiente para o produto ${item.idProduto} (${tamanho}).`
                    })
                }

                await ItemPedido.create({
                    idPedido: novoPedido.codPedido,
                    idProduto: item.idProduto,
                    tamanho,
                    quantidade: qtd,
                    precoUnit: Number(item.precoUnit)
                })

                estoque.quantidade -= qtd
                await estoque.save()
            }
        }

        return res.status(201).json({
            message: 'Pedido cadastrado com sucesso!',
            codPedido: novoPedido.codPedido,
            dados: novoPedido
        })

    } catch (err) {
        console.error('Erro ao cadastrar pedido:', err)
        return res.status(500).json({ message: 'Erro ao cadastrar o pedido.' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Pedido.findAll({
            include: [
                { model: Usuario, attributes: ['codUsuario', 'nome', 'email'] },
                { model: ItemPedido, include: [{ model: Produto, attributes: ['nome', 'time', 'imagemUrl'] }] },
                { model: Entrega }
            ],
            order: [['codPedido', 'DESC']]
        })
        return res.status(200).json(dados)
    } catch (err) {
        // Caso alguma associação tenha nome diferente, busca a lista simples
        try {
            const dados = await Pedido.findAll({ order: [['codPedido', 'DESC']] })
            return res.status(200).json(dados)
        } catch (erro) {
            console.error('Erro ao listar pedidos:', erro)
            return res.status(500).json({ message: 'Erro ao listar os pedidos.' })
        }
    }
}

const consultar = async (req, res) => {
    const id = req.params.id

    try {
        const dados = await Pedido.findByPk(id, {
            include: [
                { model: Usuario, attributes: ['codUsuario', 'nome', 'email'] },
                { model: ItemPedido, include: [{ model: Produto }] },
                { model: Entrega }
            ]
        })

        if (!dados) {
            return res.status(404).json({ message: 'Pedido não encontrado!' })
        }

        return res.status(200).json(dados)
    } catch (err) {
        try {
            const dados = await Pedido.findByPk(id)
            if (!dados) return res.status(404).json({ message: 'Pedido não encontrado!' })
            return res.status(200).json(dados)
        } catch (erro) {
            console.error('Erro ao consultar pedido:', erro)
            return res.status(500).json({ message: 'Erro ao consultar o pedido!' })
        }
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const valores = req.body

    try {
        const pedido = await Pedido.findByPk(id)
        if (!pedido) {
            return res.status(404).json({ message: 'Pedido não encontrado!' })
        }

        // Se o pedido foi cancelado agora, devolve os itens ao estoque
        if (valores.status === 'CANCELADO' && pedido.status !== 'CANCELADO') {
            await devolverAoEstoque(id)
        }

        await pedido.update(valores)
        return res.status(200).json(pedido)

    } catch (err) {
        console.error('Erro ao atualizar pedido:', err)
        return res.status(500).json({ message: 'Erro ao atualizar o pedido.' })
    }
}

const excluir = async (req, res) => {
    const id = req.params.id

    try {
        const pedido = await Pedido.findByPk(id)
        if (!pedido) {
            return res.status(404).json({ message: 'Pedido não encontrado!' })
        }

        if (pedido.status !== 'CANCELADO') {
            await devolverAoEstoque(id)
        }

        await ItemPedido.destroy({ where: { idPedido: id } })
        await Entrega.destroy({ where: { idPedido: id } })
        await pedido.destroy()

        return res.status(200).json({ message: 'Pedido excluído com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir pedido:', err)
        return res.status(500).json({ message: 'Erro ao excluir o pedido.' })
    }
}

module.exports = { cadastrar, listar, consultar, excluir, atualizar }