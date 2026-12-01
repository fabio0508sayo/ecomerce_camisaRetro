const { DataTypes } = require('sequelize')
const db = require('../db/conn')

// Tabela 5 de 7
const Pedido = db.define('pedido', {
    codPedido: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    idUsuario: { type: DataTypes.INTEGER, allowNull: false },
    subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    percentualDesconto: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    desconto: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    frete: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    formaPagamento: { type: DataTypes.ENUM('PIX', 'CARTAO', 'BOLETO'), allowNull: false },
    status: { type: DataTypes.ENUM('CONFIRMADO', 'CANCELADO'), allowNull: false, defaultValue: 'CONFIRMADO' },
    criadoEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
    timestamps: false,
    tableName: 'pedidos'
})

module.exports = Pedido