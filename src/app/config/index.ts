import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join((process.cwd(), ".env")) });

export default {
  NODE_ENV: process.env.NODE_ENV,
  port: process.env.PORT,
  database_url: process.env.DATABASE_URL,
  bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS,
  jwt_access_secret: process.env.JWT_ACCESS_SECRET,
  jwt_code_secret: process.env.JWT_CODE_SECRET,
  client_url: process.env.CLIENT_URL,
  email_service_key_verification: process.env.EMAIL_SERVICE_KEY_VERIFICATION,
  email_template_key_verification: process.env.EMAIL_TEMPLATE_KEY_VERIFICATION,
  email_public_key: process.env.EMAIL_PUBLIC_KEY,
};
