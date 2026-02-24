const db = require("../config/db");
const bcrypt = require("bcryptjs");
const { response } = require("express");
const jwt = require("jsonwebtoken");

exports.login = (req,res) => {
    const {email,password} = req.body;

    if(!email || !password){
        return res.status(400).json({
            message : "email and password are requide"
        });
    }   
    const sql = `
    select u.id, u.name, u.email, u.password, r.name as role
    from users u 
    join roles r ON u.role_id = r.id
    where u.email = ?`;

    db.query(sql, [email], async(err,results) => {
        if(err){
            return res.status(500).json({
                message: "database error"
            });
        }

        if(results.length === 0){
            return res.status(401).json({
                message:"Invalid Input"
            });
        }

        const user = results[0];

        const isMatch = await bcrypt.compare(password, user.password);

        if(!isMatch){
            return res.status(401).json({
                message:"invalid input"
            })
        }

        const token = jwt.sign(
            {
                id : user.id,
                role : user.role
            },
            process.env.JWT_SECRET ,
            {expiresIn:"1h"}
        );

        res.status(200).json({
            message: "Login Successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    });
};