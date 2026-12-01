const jwt = require("jsonwebtoken")

const SEGREDO_JWT = process.env.JWT_SECRET || "segredo_retrofutebol_2026"

const authMiddleware = (req, res, next) => {
	let token = req.headers["authorization"]

	try {
		if (!token) return res.status(401).json({ message: "Token Inválido" })

		if (token.startsWith("Bearer ")) {
			token = token.slice(7)
		}

		const decoded = jwt.verify(token, SEGREDO_JWT)
		req.usuario = decoded
		next()
	} catch (error) {
		return res.status(401).json({ message: "Token Expirado ou Inválido" })
	}
}

module.exports = authMiddleware