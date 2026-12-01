const conn = require("./db/conn")
const { Categoria, Entrega, Estoque, ItemPedido,Pedido,Produto } = require("./models/rel")

const syncDatabase = async () => {
	try {
		await conn.sync({ force: true })
	} catch (error) {
		console.error(error)
	} finally {
		await conn.close()
	}
}

syncDatabase()