const {Sequelize}=require('sequelize')

const db = new Sequelize('ecomerce_futebol','root','senai',{
    dialect:'mysql',
    dialectOptions: {
        allowPublicKeyRetrieval: true
    },
    host:'localhost'
})
module.exports=db
