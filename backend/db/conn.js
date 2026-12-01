const {Sequelize}=require('sequelize')

const db = new Sequelize('ecomerce_futebol','root','senai',{
    dialect:'mysql',
    port:3306,
    host:'localhost'
})
module.exports=db
