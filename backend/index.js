const express = require('express')
const app = express()
const cors = require('cors')
const conn = require('./db/conn')
require('./models/rel')

const authMiddleware = require('./middleware/middleware')
const authController = require('./controller/auth.controller')
const usuarioController = require('./controller/usuario.controller')
const categoriaController = require('./controller/categoria.controller')
const produtoController = require('./controller/produto.controller')
const estoqueController = require('./controller/estoque.controller')
const pedidoController = require('./controller/pedido.controller')
const itemPedidoController = require('./controller/itemPedido.controller')
const entregaController = require('./controller/entrega.controller')

const PORT = 3000
const hostname = 'localhost'

app.use(express.urlencoded({ extended: true }))
app.use(express.json())
app.use(cors())

// Rotas Públicas
app.post('/usuario', usuarioController.cadastrar)
app.post('/login', authController.login)

app.get('/produtos', produtoController.listar)
app.get('/produto/:id', produtoController.consultar)
app.get('/produto/nome/:nome', produtoController.consultarNome)

app.get('/categorias', categoriaController.listar)
app.get('/categoria/:id', categoriaController.consultar)
app.get('/categoria/nome/:nome', categoriaController.consultarNome)

app.get('/', (req, res) => {
    res.status(200).json({ message: 'Aplicação do E-commerce Rodando!' })
})

app.use(authMiddleware)

// Rotas Privadas - Usuário
app.get('/usuarios', usuarioController.listar)
app.get('/usuario/:id', usuarioController.consultar)
app.get('/usuario/nome/:nome', usuarioController.consultarNome)
app.put('/usuario/:id', usuarioController.atualizar)
app.patch('/usuario/:id', usuarioController.atualizar)
app.delete('/usuario/:id', usuarioController.excluir)

// Rotas Privadas - Categoria
app.post('/categoria', categoriaController.cadastrar)
app.put('/categoria/:id', categoriaController.atualizar)
app.patch('/categoria/:id', categoriaController.atualizar)
app.delete('/categoria/:id', categoriaController.excluir)

// Rotas Privadas - Produto
app.post('/produto', produtoController.cadastrar)
app.put('/produto/:id', produtoController.atualizar)
app.patch('/produto/:id', produtoController.atualizar)
app.delete('/produto/:id', produtoController.excluir)

// Rotas Privadas - Estoque
app.post('/estoque', estoqueController.cadastrar)
app.get('/estoques', estoqueController.listar)
app.get('/estoque/:id', estoqueController.consultar)
app.put('/estoque/:id', estoqueController.atualizar)
app.patch('/estoque/:id', estoqueController.atualizar)
app.delete('/estoque/:id', estoqueController.excluir)

// Rotas Privadas - Pedido
app.post('/pedido', pedidoController.cadastrar)
app.get('/pedidos', pedidoController.listar)
app.get('/pedido/:id', pedidoController.consultar)
app.put('/pedido/:id', pedidoController.atualizar)
app.patch('/pedido/:id', pedidoController.atualizar)
app.delete('/pedido/:id', pedidoController.excluir)

// Rotas Privadas - Item Pedido
app.post('/item-pedido', itemPedidoController.cadastrar)
app.get('/itens-pedido', itemPedidoController.listar)
app.get('/item-pedido/:id', itemPedidoController.consultar)
app.put('/item-pedido/:id', itemPedidoController.atualizar)
app.patch('/item-pedido/:id', itemPedidoController.atualizar)
app.delete('/item-pedido/:id', itemPedidoController.excluir)

// Rotas Privadas - Entrega
app.post('/entrega', entregaController.cadastrar)
app.get('/entregas', entregaController.listar)
app.get('/entrega/:id', entregaController.consultar)
app.put('/entrega/:id', entregaController.atualizar)
app.patch('/entrega/:id', entregaController.atualizar)
app.delete('/entrega/:id', entregaController.excluir)

conn.sync()
    .then(() => {
        app.listen(PORT, hostname, () => {
            console.log(`Servidor rodando em http://${hostname}:${PORT}`)
        })
    })
    .catch((err) => {
        console.error('Erro ao conectar com o banco de dados!', err)
    })