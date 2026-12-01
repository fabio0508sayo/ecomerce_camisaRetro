const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")
const Usuario = require("../models/Usuario")

const SEGREDO_JWT = process.env.JWT_SECRET || "segredo_retrofutebol_2026"

const login = async (req, res) => {
	const { email, senha } = req.body

	try {
		if (!email || !senha) {
			return res.status(401).json({ message: "Credenciais Inválidas" })
		}

		const usuario = await Usuario.findOne({ where: { email } })
		if (!usuario) {
			return res.status(401).json({ message: "Credenciais Inválidas" })
		}

		const senhaValida = await bcrypt.compare(senha, usuario.senha)
		if (!senhaValida) {
			return res.status(401).json({ message: "Credenciais Inválidas" })
		}

		const token = jwt.sign(
			{
				codUsuario: usuario.codUsuario,
				perfil: usuario.perfil
			},
			SEGREDO_JWT,
			{ expiresIn: "3h" }
		)

		return res.status(200).json({
			token,
			codUsuario: usuario.codUsuario,
			nome: usuario.nome,
			perfil: usuario.perfil
		})
	} catch (error) {
		console.error(error)
		return res.status(500).json({ message: "Erro ao autenticar" })
	}
}

module.exports = { login }