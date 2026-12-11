"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONTRASENAS_COMUNES = void 0;
/**
 * Lista inicial de contraseñas comunes.
 *
 * La política (`spec.md` §10) exige rechazar contraseñas presentes en una
 * lista de las más comunes. Esta lista es deliberadamente corta y ampliable:
 * no sustituye a una lista completa, pero cubre los casos evidentes y deja el
 * punto único donde crecerla.
 */
exports.CONTRASENAS_COMUNES = new Set([
    '123456',
    '123456789',
    '12345678',
    '1234567890',
    '12345',
    '111111',
    '000000',
    '121212',
    '123123',
    '123321',
    '112233',
    '654321',
    '555555',
    '666666',
    'password',
    'password1',
    'password123',
    'passw0rd',
    'qwerty',
    'qwerty123',
    'qwertyuiop',
    '1q2w3e4r',
    '1qaz2wsx',
    '123qwe',
    'abc123',
    'asdfghjkl',
    'zxcvbnm',
    'admin',
    'admin123',
    'administrador',
    'usuario',
    'letmein',
    'welcome',
    'monkey',
    'dragon',
    'football',
    'iloveyou',
    'master',
    'sunshine',
    'princess',
    'login',
    'starwars',
    'superman',
    'contrasena',
    'contraseña',
    'telmasur',
]);
