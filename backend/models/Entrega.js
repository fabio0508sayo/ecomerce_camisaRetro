const { DataTypes } = require('sequelize')
const db = require('../db/conn')

// Tabela 7 de 7 - uma entrega por pedido, com o endereço copiado na hora da compra
const Entrega = db.define('entrega', {
    codEntrega: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    idPedido: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    status: {
        type: DataTypes.ENUM('AGUARDANDO_ENVIO', 'EM_TRANSITO', 'ENTREGUE', 'CANCELADO'),
        allowNull: false,
        defaultValue: 'AGUARDANDO_ENVIO'
    },
    codigoRastreio: { type: DataTypes.STRING(20), allowNull: true },
    cep: { type: DataTypes.STRING(8), allowNull: false },
    rua: { type: DataTypes.STRING(120), allowNull: false },
    numero: { type: DataTypes.STRING(10), allowNull: false },
    complemento: { type: DataTypes.STRING(60), allowNull: true },
    bairro: { type: DataTypes.STRING(80), allowNull: false },
    cidade: { type: DataTypes.STRING(80), allowNull: false },
    uf: { type: DataTypes.STRING(2), allowNull: false },
    dataPrevista: { type: DataTypes.DATEONLY, allowNull: true },
    dataEntrega: { type: DataTypes.DATE, allowNull: true }
}, {
    timestamps: false,
    tableName: 'entregas'
})

module.exports = Entrega