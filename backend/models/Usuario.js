const { DataTypes } = require('sequelize')
const db = require('../db/conn')

// Tabela 1 de 7
const Usuario = db.define('usuario', {
    codUsuario: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nome: { type: DataTypes.STRING(80), allowNull: false },
    email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    senha: { type: DataTypes.STRING(100), allowNull: false }, // hash bcrypt
    cpf: { type: DataTypes.STRING(100), allowNull: false, unique: true }, // só dígitos
    telefone: { type: DataTypes.STRING(20), allowNull: false },
    cep: { type: DataTypes.STRING(8), allowNull: false },
    rua: { type: DataTypes.STRING(120), allowNull: false },
    numero: { type: DataTypes.STRING(10), allowNull: false },
    complemento: { type: DataTypes.STRING(60), allowNull: true },
    bairro: { type: DataTypes.STRING(80), allowNull: false },
    cidade: { type: DataTypes.STRING(80), allowNull: false },
    uf: { type: DataTypes.STRING(2), allowNull: false },
    perfil: { type: DataTypes.ENUM('CLIENTE', 'ADMIN'), allowNull: false, defaultValue: 'CLIENTE' },
    criadoEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, {
    timestamps: false,
    tableName: 'usuarios'
})

module.exports = Usuario