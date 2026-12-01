const Estoque = require('../models/Estoque')
const Produto = require('../models/Produto')

const cadastrar = async (req, res) => {
    const { idProduto, tamanho, quantidade } = req.body

    if (!idProduto || !tamanho || quantidade === undefined) {
        return res.status(400).json({ message: 'Todos os campos são obrigatórios!' })
    }

    const qtdNumerica = Number(quantidade)
    if (isNaN(qtdNumerica) || qtdNumerica < 0) {
        return res.status(400).json({ message: 'A quantidade deve ser maior ou igual a zero!' })
    }

    const tamanhoPadrao = tamanho.trim().toUpperCase()

    try {
        const produtoExiste = await Produto.findByPk(idProduto)
        if (!produtoExiste) {
            return res.status(404).json({ message: 'Produto não encontrado!' })
        }

        const estoqueExistente = await Estoque.findOne({
            where: { idProduto, tamanho: tamanhoPadrao }
        })

        if (estoqueExistente) {
            estoqueExistente.quantidade += qtdNumerica
            await estoqueExistente.save()
            return res.status(200).json({
                message: `Estoque atualizado! Novo saldo (${tamanhoPadrao}): ${estoqueExistente.quantidade} un.`,
                dados: estoqueExistente
            })
        }

        const novoEstoque = await Estoque.create({
            idProduto,
            tamanho: tamanhoPadrao,
            quantidade: qtdNumerica
        })

        return res.status(201).json({
            message: 'Estoque cadastrado com sucesso!',
            dados: novoEstoque
        })

    } catch (err) {
        console.error('Erro ao cadastrar Estoque:', err)
        return res.status(500).json({ message: 'Não foi possível cadastrar o Estoque.' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Estoque.findAll({
            include: [{
                model: Produto,
                as: 'produto',
                attributes: ['codProduto', 'nome', 'time', 'preco']
            }],
            order: [['idProduto', 'ASC'], ['tamanho', 'ASC']]
        })
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar Estoques:', err)
        return res.status(500).json({ message: 'Não foi possível listar os Estoques.' })
    }
}

const consultar = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await Estoque.findByPk(id, {
            include: [{ model: Produto, as: 'produto' }]
        })
        if (!dados) {
            return res.status(404).json({ message: 'Estoque não encontrado!' })
        }
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar Estoque:', err)
        return res.status(500).json({ message: 'Erro ao consultar Estoque!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const { idProduto, tamanho, quantidade } = req.body

    try {
        const dados = await Estoque.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Estoque não encontrado!' })
        }

        if (quantidade !== undefined) {
            const qtdNumerica = Number(quantidade)
            if (isNaN(qtdNumerica) || qtdNumerica < 0) {
                return res.status(400).json({ message: 'A quantidade não pode ser negativa!' })
            }
            dados.quantidade = qtdNumerica
        }

        if (tamanho) dados.tamanho = tamanho.trim().toUpperCase()
        if (idProduto) dados.idProduto = idProduto

        await dados.save()
        return res.status(200).json(dados)

    } catch (err) {
        console.error('Erro ao atualizar Estoque:', err)
        return res.status(500).json({ message: 'Não foi possível atualizar o Estoque.' })
    }
}

const excluir = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await Estoque.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Estoque não encontrado!' })
        }

        await dados.destroy()
        return res.status(200).json({ message: 'Estoque excluído com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir Estoque:', err)
        return res.status(500).json({ message: 'Não foi possível excluir o Estoque.' })
    }
}

module.exports = { cadastrar, listar, consultar, excluir, atualizar }