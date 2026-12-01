const { Op } = require('sequelize')
const bcrypt = require('bcrypt')
const cryptoJs = require('crypto-js')
const Usuario = require('../models/Usuario')
const Pedido = require('../models/Pedido')

const key = 'segredo'

const validarCPF = (cpf) => {
    cpf = String(cpf).replace(/[^\d]+/g, '')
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

const descriptografarSeguro = (valor) => {
    if (!valor) return ''
    try {
        const bytes = cryptoJs.AES.decrypt(valor, key)
        const texto = bytes.toString(cryptoJs.enc.Utf8)
        return texto || valor
    } catch (e) {
        return valor
    }
}

const formatarUsuario = (usuario) => ({
    codUsuario: usuario.codUsuario,
    nome: usuario.nome,
    email: usuario.email,
    cpf: descriptografarSeguro(usuario.cpf),
    telefone: usuario.telefone,
    cep: usuario.cep,
    rua: usuario.rua,
    numero: usuario.numero,
    complemento: usuario.complemento,
    bairro: usuario.bairro,
    cidade: usuario.cidade,
    uf: usuario.uf,
    perfil: usuario.perfil,
    criadoEm: usuario.criadoEm
})

const cadastrar = async (req, res) => {
    const valores = req.body

    if (!valores.nome || !valores.email || !valores.senha || !valores.telefone || !valores.cpf || !valores.cep || !valores.rua || !valores.numero || !valores.bairro || !valores.cidade || !valores.uf) {
        return res.status(400).json({ message: 'Todos os campos são obrigatórios!' })
    }

    const cpfLimpo = String(valores.cpf).replace(/\D/g, '')
    if (!validarCPF(cpfLimpo)) {
        return res.status(400).json({ message: 'CPF inválido! Verifique os dígitos informados.' })
    }

    const emailPadrao = valores.email.trim().toLowerCase()

    try {
        const emailExiste = await Usuario.findOne({ where: { email: emailPadrao } })
        if (emailExiste) {
            return res.status(400).json({ message: 'Este e-mail já está cadastrado!' })
        }

        const todosUsuarios = await Usuario.findAll()
        const cpfExiste = todosUsuarios.some(u => descriptografarSeguro(u.cpf) === cpfLimpo)
        if (cpfExiste) {
            return res.status(400).json({ message: 'Este CPF já está cadastrado!' })
        }

        const cpfCripto = cryptoJs.AES.encrypt(cpfLimpo, key).toString()
        const senhaHash = await bcrypt.hash(valores.senha, 10)

        const novoUsuario = await Usuario.create({
            nome: valores.nome.trim(),
            email: emailPadrao,
            senha: senhaHash,
            cpf: cpfCripto,
            telefone: valores.telefone.trim(),
            cep: valores.cep.trim(),
            rua: valores.rua.trim(),
            numero: valores.numero.trim(),
            bairro: valores.bairro.trim(),
            complemento: valores.complemento || null,
            cidade: valores.cidade.trim(),
            uf: valores.uf.trim().toUpperCase(),
            perfil: valores.perfil || 'CLIENTE',
            criadoEm: valores.criadoEm || new Date()
        })

        return res.status(201).json({
            message: 'Usuário cadastrado com sucesso!',
            dados: formatarUsuario(novoUsuario)
        })

    } catch (err) {
        console.error('Não foi possível cadastrar o Usuário:', err)
        return res.status(500).json({ message: 'Não foi possível cadastrar o Usuário.' })
    }
}

const listar = async (req, res) => {
    try {
        const dados = await Usuario.findAll({ order: [['codUsuario', 'DESC']] })
        return res.status(200).json(dados.map(formatarUsuario))
    } catch (err) {
        console.error('Não foi possível listar os Usuários:', err)
        return res.status(500).json({ message: 'Não foi possível listar os Usuários.' })
    }
}

const consultar = async (req, res) => {
    const id = req.params.id
    try {
        const usuario = await Usuario.findByPk(id)
        if (!usuario) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }
        return res.status(200).json(formatarUsuario(usuario))
    } catch (err) {
        console.error('Erro ao consultar usuário:', err)
        return res.status(500).json({ message: 'Erro ao consultar usuário!' })
    }
}

const consultarNome = async (req, res) => {
    const nome = req.params.nome
    try {
        const usuarios = await Usuario.findAll({
            where: { nome: { [Op.like]: `%${nome}%` } }
        })
        if (!usuarios || usuarios.length === 0) {
            return res.status(404).json({ message: 'Usuário não encontrado!' })
        }
        return res.status(200).json(usuarios.map(formatarUsuario))
    } catch (err) {
        console.error('Erro ao consultar usuário:', err)
        return res.status(500).json({ message: 'Erro ao consultar usuário!' })
    }
}

const atualizar = async (req, res) => {
    const id = req.params.id
    const valores = req.body

    try {
        const dados = await Usuario.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Usuário não encontrado no banco de dados!' })
        }

        if (valores.senha && valores.senha.trim() !== '') {
            valores.senha = await bcrypt.hash(valores.senha, 10)
        } else {
            delete valores.senha
        }

        if (valores.cpf && valores.cpf.trim() !== '') {
            const cpfLimpo = String(valores.cpf).replace(/\D/g, '')
            if (!validarCPF(cpfLimpo)) {
                return res.status(400).json({ message: 'CPF inválido! Verifique os dígitos informados.' })
            }
            valores.cpf = cryptoJs.AES.encrypt(cpfLimpo, key).toString()
        } else {
            delete valores.cpf
        }

        if (valores.email) {
            valores.email = valores.email.trim().toLowerCase()
        }

        if (valores.uf) {
            valores.uf = valores.uf.trim().toUpperCase()
        }

        await dados.update(valores)
        return res.status(200).json({
            message: 'Usuário atualizado com sucesso!',
            dados: formatarUsuario(dados)
        })

    } catch (err) {
        console.error('Não foi possível atualizar o Usuário:', err)
        return res.status(500).json({ message: 'Não foi possível atualizar o Usuário.' })
    }
}

const excluir = async (req, res) => {
    const id = req.params.id
    try {
        const dados = await Usuario.findByPk(id)
        if (!dados) {
            return res.status(404).json({ message: 'Usuário não encontrado no banco de dados!' })
        }

        const temPedidos = await Pedido.findOne({ where: { idUsuario: id } })
        if (temPedidos) {
            return res.status(400).json({
                message: 'Não é possível excluir este usuário porque ele possui pedidos registrados!'
            })
        }

        await dados.destroy()
        return res.status(200).json({ message: 'Usuário excluído com sucesso!' })
    } catch (err) {
        console.error('Não foi possível excluir o Usuário:', err)
        return res.status(500).json({ message: 'Não foi possível excluir o Usuário.' })
    }
}

module.exports = { cadastrar, listar, consultar, consultarNome, excluir, atualizar }