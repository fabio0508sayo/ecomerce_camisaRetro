const { DataTypes } = require('sequelize')
const db = require('../db/conn')

// Tabela 2 de 7
const Categoria = db.define('categoria', {
    codCategoria: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nome: { type: DataTypes.STRING(60), allowNull: false, unique: true },
    descricao: { type: DataTypes.STRING(200), allowNull: true }
}, {
    timestamps: false,
    tableName: 'categorias'
})

module.exports = Categoria