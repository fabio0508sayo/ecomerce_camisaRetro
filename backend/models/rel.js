const Usuario = require('./Usuario')
const Categoria = require('./Categoria')
const Produto = require('./Produto')
const Estoque = require('./Estoque')
const Pedido = require('./Pedido')
const ItemPedido = require('./ItemPedido')
const Entrega = require('./Entrega')

// Categoria 1 --- N Produto
Categoria.hasMany(Produto, { foreignKey: 'idCategoria', as: 'produtos' })
Produto.belongsTo(Categoria, { foreignKey: 'idCategoria', as: 'categoria' })

// Produto 1 --- N Estoque (um por tamanho)
Produto.hasMany(Estoque, { foreignKey: 'idProduto', as: 'estoque', onDelete: 'CASCADE' })
Estoque.belongsTo(Produto, { foreignKey: 'idProduto', as: 'produto' })

// Usuario 1 --- N Pedido
Usuario.hasMany(Pedido, { foreignKey: 'idUsuario', as: 'pedidos' })
Pedido.belongsTo(Usuario, { foreignKey: 'idUsuario', as: 'cliente' })

// Pedido 1 --- N ItemPedido
Pedido.hasMany(ItemPedido, { foreignKey: 'idPedido', as: 'itens', onDelete: 'CASCADE' })
ItemPedido.belongsTo(Pedido, { foreignKey: 'idPedido', as: 'pedido' })

// Produto 1 --- N ItemPedido (RESTRICT: produto já vendido não pode ser apagado)
Produto.hasMany(ItemPedido, { foreignKey: 'idProduto', as: 'vendas', onDelete: 'RESTRICT' })
ItemPedido.belongsTo(Produto, { foreignKey: 'idProduto', as: 'produto' })

// Pedido 1 --- 1 Entrega
Pedido.hasOne(Entrega, { foreignKey: 'idPedido', as: 'entrega', onDelete: 'CASCADE' })
Entrega.belongsTo(Pedido, { foreignKey: 'idPedido', as: 'pedido' })

module.exports = { Usuario, Categoria, Produto, Estoque, Pedido, ItemPedido, Entrega }