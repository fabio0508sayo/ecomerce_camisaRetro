const { DataTypes } = require('sequelize')
const db = require('../db/conn')

// Tabela 4 de 7 - uma linha por camisa + tamanho
const Estoque = db.define('estoque', {
    codEstoque: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    idProduto: { type: DataTypes.INTEGER, allowNull: false },
    tamanho: { type: DataTypes.ENUM('P', 'M', 'G', 'GG'), allowNull: false },
    quantidade: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } }
}, {
    timestamps: false,
    tableName: 'estoques',
    indexes: [{ unique: true, fields: ['idProduto', 'tamanho'] }]
})

module.exports = Estoque