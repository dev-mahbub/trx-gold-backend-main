"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.join((process.cwd(), ".env")) });
exports.default = {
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
