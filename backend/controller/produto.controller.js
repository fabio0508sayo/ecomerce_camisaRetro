const { Op } = require('sequelize')
const Produto = require('../models/Produto')
const Categoria = require('../models/Categoria')
const Estoque = require('../models/Estoque')
const ItemPedido = require('../models/ItemPedido')

const cadastrar = async (req, res) => {
    const valores = req.body

    if (!valores.nome || !valores.time || !valores.temporada || valores.preco === undefined || !valores.idCategoria) {
        return res.status(400).json({ message: 'Nome, time, temporada, preço e categoria são obrigatórios!' })
    }

    const precoNumerico = Number(valores.preco)
    if (isNaN(precoNumerico) || precoNumerico < 0) {
        return res.status(400).json({ message: 'O preço deve ser um valor numérico válido!' })
    }

    try {
        const categoriaExiste = await Categoria.findByPk(valores.idCategoria)
        if (!categoriaExiste) {
            return res.status(404).json({ message: 'Categoria não encontrada!' })
        }

        const novoProduto = await Produto.create({
            nome: valores.nome.trim(),
            descricao: valores.descricao || null,
            time: valores.time.trim(),
            temporada: String(valores.temporada).trim(),
            preco: precoNumerico,
            corPrimaria: valores.corPrimaria || null,
            corSecundaria: valores.corSecundaria || null,
            padrao: valores.padrao || null,
            imagemUrl: valores.imagemUrl || null,
            destaque: Boolean(valores.destaque),
            idCategoria: valores.idCategoria
        })

        return res.status(201).json({
            message: 'Produto cadastrado com sucesso!',
            dados: novoProduto
        })

    } catch (err) {
        console.error('Erro ao cadastrar Produto:', err)
        return res.status(500).json({ message: 'Não foi possível cadastrar o Produto.' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Produto.findAll({
            include: [
                { model: Categoria, as: 'categoria', attributes: ['codCategoria', 'nome'] },
                { model: Estoque, as: 'estoque', attributes: ['codEstoque', 'tamanho', 'quantidade'] }
            ],
            order: [['destaque', 'DESC'], ['codProduto', 'DESC']]
        })
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar Produtos:', err)
        return res.status(500).json({ message: 'Não foi possível listar os Produtos.' })
    }
}

const consultar = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await Produto.findByPk(id, {
            include: [
                { model: Categoria, as: 'categoria' },
                { model: Estoque, as: 'estoque' }
            ]
        })
        if (!dados) {
            return res.status(404).json({ message: 'Produto não encontrado!' })
        }
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar Produto:', err)
        return res.status(500).json({ message: 'Erro ao consultar Produto!' })
    }
}

const consultarNome = async (req, res) => {
    const nome = req.params.nome
    try {
        const dados = await Produto.findAll({
            where: {
                [Op.or]: [
                    { nome: { [Op.like]: `%${nome}%` } },
                    { time: { [Op.like]: `%${nome}%` } }
                ]
            },
            include: [
                { model: Categoria, as: 'categoria' },
                { model: Estoque, as: 'estoque' }
            ]
        })
        if (!dados || dados.length === 0) {
            return res.status(404).json({ message: 'Nenhum produto encontrado!' })
        }
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar Produto por nome:', err)
        return res.status(500).json({ message: 'Erro ao consultar Produto!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const valores = req.body

    try {
        const dados = await Produto.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Produto não encontrado!' })
        }

        if (valores.preco !== undefined) {
            const precoNumerico = Number(valores.preco)
            if (isNaN(precoNumerico) || precoNumerico < 0) {
                return res.status(400).json({ message: 'O preço deve ser um valor numérico válido!' })
            }
            valores.preco = precoNumerico
        }

        await dados.update(valores)
        return res.status(200).json(dados)

    } catch (err) {
        console.error('Erro ao atualizar Produto:', err)
        return res.status(500).json({ message: 'Não foi possível atualizar o Produto.' })
    }
}

const excluir = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await Produto.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Produto não encontrado!' })
        }

        const emPedidos = await ItemPedido.findOne({ where: { idProduto: id } })
        if (emPedidos) {
            return res.status(400).json({
                message: 'Não é possível excluir este produto porque ele já faz parte de pedidos realizados!'
            })
        }

        await Estoque.destroy({ where: { idProduto: id } })
        await dados.destroy()

        return res.status(200).json({ message: 'Produto excluído com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir Produto:', err)
        return res.status(500).json({ message: 'Não foi possível excluir o Produto.' })
    }
}

module.exports = { cadastrar, listar, consultar, consultarNome, excluir, atualizar }