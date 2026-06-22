import bcrypt from "bcryptjs"

export const hashPassword = async(pass) => {
  return await bcrypt.hash(pass,12)
}

export const checkHash = async(pass, hashPass) => {
 return await bcrypt.compare(pass, hashPass)
}