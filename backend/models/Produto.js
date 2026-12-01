const { DataTypes } = require('sequelize')
const db = require('../db/conn')

// Tabela 3 de 7
// Sem foto cadastrada, o frontend desenha a camisa em SVG usando corPrimaria, corSecundaria e padrao.
const Produto = db.define('produto', {
    codProduto: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nome: { type: DataTypes.STRING(80), allowNull: false },
    descricao: { type: DataTypes.TEXT, allowNull: true },
    time: { type: DataTypes.STRING(60), allowNull: false },
    temporada: { type: DataTypes.STRING(9), allowNull: false }, // "1970" ou "1994/95"
    preco: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    corPrimaria: { type: DataTypes.STRING(7), allowNull: false, defaultValue: '#cccccc' },
    corSecundaria: { type: DataTypes.STRING(7), allowNull: false, defaultValue: '#222222' },
    padrao: {
        type: DataTypes.ENUM('LISA', 'LISTRAS', 'FAIXAS', 'DIAGONAL', 'FAIXA_H', 'FAIXA_V', 'METADES'),
        allowNull: false,
        defaultValue: 'LISA'
    },
    imagemUrl: { type: DataTypes.STRING(255), allowNull: true },
    destaque: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    idCategoria: { type: DataTypes.INTEGER, allowNull: false }
}, {
    timestamps: false,
    tableName: 'produtos'
})

module.exports = Produto