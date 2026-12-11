"use strict";
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LONGITUD_MAXIMA_CONTRASENA = exports.LONGITUD_MINIMA_CONTRASENA = void 0;
exports.validarContrasena = validarContrasena;
var contrasenas_comunes_js_1 = require("./contrasenas-comunes.js");
exports.LONGITUD_MINIMA_CONTRASENA = 8;
exports.LONGITUD_MAXIMA_CONTRASENA = 120;
function normalizar(valor) {
    return valor.trim().toLowerCase();
}
/**
 * Aplica la política de contraseñas de `spec.md` §10 y devuelve la lista de
 * criterios incumplidos. Una contraseña válida devuelve un arreglo vacío.
 */
function validarContrasena(contrasena, contexto) {
    var incumplimientos = [];
    var longitud = __spreadArray([], contrasena, true).length;
    if (longitud < exports.LONGITUD_MINIMA_CONTRASENA) {
        incumplimientos.push('longitud_minima');
    }
    if (longitud > exports.LONGITUD_MAXIMA_CONTRASENA) {
        incumplimientos.push('longitud_maxima');
    }
    if (!/\p{Ll}/u.test(contrasena)) {
        incumplimientos.push('sin_minuscula');
    }
    if (!/\p{Lu}/u.test(contrasena)) {
        incumplimientos.push('sin_mayuscula');
    }
    if (!/\p{Nd}/u.test(contrasena)) {
        incumplimientos.push('sin_digito');
    }
    var normalizada = normalizar(contrasena);
    var datosPersonales = __spreadArray([contexto.correo], contexto.nombres, true).map(normalizar)
        .filter(function (valor) { return valor.length > 0; });
    if (datosPersonales.includes(normalizada)) {
        incumplimientos.push('igual_a_datos_personales');
    }
    if (contrasenas_comunes_js_1.CONTRASENAS_COMUNES.has(normalizada)) {
        incumplimientos.push('demasiado_comun');
    }
    return incumplimientos;
}
