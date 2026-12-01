const Entrega = require('../models/Entrega')
const Pedido = require('../models/Pedido')

const gerarCodigoRastreio = () => {
    const numeros = Math.floor(100000000 + Math.random() * 900000000)
    return `RF${numeros}BR`
}

const cadastrar = async (req, res) => {
    const valores = req.body

    if (!valores.idPedido || !valores.cep || !valores.rua || !valores.numero || !valores.bairro || !valores.cidade || !valores.uf) {
        return res.status(400).json({ message: 'Os campos obrigatórios devem ser preenchidos!' })
    }

    try {
        const pedidoExiste = await Pedido.findByPk(valores.idPedido)
        if (!pedidoExiste) {
            return res.status(404).json({ message: 'Pedido não encontrado!' })
        }

        const entregaExistente = await Entrega.findOne({
            where: { idPedido: valores.idPedido }
        })
        if (entregaExistente) {
            return res.status(400).json({ message: 'Este pedido já possui uma entrega cadastrada!' })
        }

        // Não força status padrão para deixar o Sequelize usar o defaultValue do Model Entrega.js
        const dadosEntrega = {
            idPedido: valores.idPedido,
            codigoRastreio: valores.codigoRastreio?.trim() || gerarCodigoRastreio(),
            cep: valores.cep.trim(),
            rua: valores.rua.trim(),
            numero: valores.numero.trim(),
            complemento: valores.complemento || null,
            bairro: valores.bairro.trim(),
            cidade: valores.cidade.trim(),
            uf: valores.uf.trim().toUpperCase(),
            dataPrevista: valores.dataPrevista || null,
            dataEntrega: valores.dataEntrega || null
        }

        if (valores.status) {
            dadosEntrega.status = valores.status
        }

        const novaEntrega = await Entrega.create(dadosEntrega)

        return res.status(201).json({
            message: 'Entrega cadastrada com sucesso!',
            dados: novaEntrega
        })

    } catch (err) {
        console.error('Erro ao cadastrar Entrega:', err)
        return res.status(500).json({ message: 'Não foi possível cadastrar a Entrega.' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Entrega.findAll({
            include: [{ model: Pedido, as: 'pedido' }],
            order: [['codEntrega', 'DESC']]
        })
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao listar Entregas:', err)
        return res.status(500).json({ message: 'Não foi possível listar as Entregas.' })
    }
}

const consultar = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await Entrega.findByPk(id, {
            include: [{ model: Pedido, as: 'pedido' }]
        })
        if (!dados) {
            return res.status(404).json({ message: 'Entrega não encontrada!' })
        }
        return res.status(200).json(dados)
    } catch (err) {
        console.error('Erro ao consultar Entrega:', err)
        return res.status(500).json({ message: 'Erro ao consultar Entrega!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const valores = req.body

    try {
        const dados = await Entrega.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Entrega não encontrada!' })
        }

        if (valores.uf) {
            valores.uf = valores.uf.trim().toUpperCase()
        }

        if (valores.status === 'ENTREGUE' && !valores.dataEntrega && !dados.dataEntrega) {
            valores.dataEntrega = new Date()
        }

        if (valores.status === 'ENVIADO' && !valores.codigoRastreio && !dados.codigoRastreio) {
            valores.codigoRastreio = gerarCodigoRastreio()
        }

        await dados.update(valores)
        return res.status(200).json(dados)

    } catch (err) {
        console.error('Erro ao atualizar Entrega:', err)
        return res.status(500).json({ message: 'Não foi possível atualizar a Entrega.' })
    }
}

const excluir = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await Entrega.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Entrega não encontrada!' })
        }

        await dados.destroy()
        return res.status(200).json({ message: 'Entrega excluída com sucesso!' })
    } catch (err) {
        console.error('Erro ao excluir Entrega:', err)
        return res.status(500).json({ message: 'Não foi possível excluir a Entrega.' })
    }
}

module.exports = { cadastrar, listar, consultar, excluir, atualizar }