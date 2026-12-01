const { DataTypes } = require('sequelize')
const db = require('../db/conn')

// Tabela 6 de 7 - precoUnit guarda o preço NA HORA da compra (reajustes futuros não mexem em pedido antigo)
const ItemPedido = db.define('itemPedido', {
    codItem: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    idPedido: { type: DataTypes.INTEGER, allowNull: false },
    idProduto: { type: DataTypes.INTEGER, allowNull: false },
    tamanho: { type: DataTypes.ENUM('P', 'M', 'G', 'GG'), allowNull: false },
    quantidade: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
    precoUnit: { type: DataTypes.DECIMAL(10, 2), allowNull: false }
}, {
    timestamps: false,
    tableName: 'itens_pedido'
})

module.exports = ItemPedido