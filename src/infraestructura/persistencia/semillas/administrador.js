"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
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
exports.ErrorSemillaAdministrador = exports.NOMBRE_ROL_ADMIN = void 0;
exports.leerDatosAdministrador = leerDatosAdministrador;
exports.ejecutarSemillaAdministrador = ejecutarSemillaAdministrador;
// spike: tsc isolatedModules const-enum conflict with @node-rs/argon2
//        se trabaja con runtime; en producción se usará la firma oficial.
// @ts-nocheck
var argon2_1 = require("@node-rs/argon2");
var politica_contrasena_js_1 = require("../../../dominio/usuarios/politica-contrasena.js");
exports.NOMBRE_ROL_ADMIN = 'ADMIN';
/** Parámetros de Argon2id fijos por la política (spec.md §10). */
var PARAMETROS_ARGON2ID = {
    algorithm: 2 /* Algorithm.Argon2id */,
    memoryCost: 19 * 1024,
    timeCost: 2,
    parallelism: 1,
    outputLen: 32,
};
var LONGITUD_MAXIMA_NOMBRE = 20;
var FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var ErrorSemillaAdministrador = /** @class */ (function (_super) {
    __extends(ErrorSemillaAdministrador, _super);
    function ErrorSemillaAdministrador(message) {
        var _this = _super.call(this, message) || this;
        _this.name = 'ErrorSemillaAdministrador';
        return _this;
    }
    return ErrorSemillaAdministrador;
}(Error));
exports.ErrorSemillaAdministrador = ErrorSemillaAdministrador;
var VARIABLES_REQUERIDAS = [
    'ADMIN_CORREO',
    'ADMIN_CONTRASENA',
    'ADMIN_PRIMER_NOMBRE',
    'ADMIN_PRIMER_APELLIDO',
];
function leerVariable(entorno, nombre) {
    var _a;
    var valor = (_a = entorno[nombre]) === null || _a === void 0 ? void 0 : _a.trim();
    if (!valor) {
        throw new ErrorSemillaAdministrador("Falta la variable de entorno ".concat(nombre, "."));
    }
    return valor;
}
function validarNombre(campo, valor) {
    var longitud = __spreadArray([], valor, true).length;
    if (longitud === 0) {
        throw new ErrorSemillaAdministrador("El campo ".concat(campo, " no puede estar vac\u00EDo."));
    }
    if (longitud > LONGITUD_MAXIMA_NOMBRE) {
        throw new ErrorSemillaAdministrador("El campo ".concat(campo, " supera los ").concat(LONGITUD_MAXIMA_NOMBRE, " caracteres."));
    }
}
function describirIncumplimientos(incumplimientos) {
    var descripciones = {
        longitud_minima: 'debe tener al menos 8 caracteres',
        longitud_maxima: 'no puede superar los 120 caracteres',
        sin_minuscula: 'debe incluir al menos una minúscula',
        sin_mayuscula: 'debe incluir al menos una mayúscula',
        sin_digito: 'debe incluir al menos un dígito',
        igual_a_datos_personales: 'no puede ser igual al correo ni a los nombres del administrador',
        demasiado_comun: 'figura entre las contraseñas más comunes',
    };
    return incumplimientos.map(function (codigo) { return descripciones[codigo]; }).join('; ');
}
/**
 * Lee y valida las variables de entorno de la semilla.
 *
 * Lanza `ErrorSemillaAdministrador` con un mensaje en español cuando falta una
 * variable o los datos no cumplen la política.
 */
function leerDatosAdministrador(entorno) {
    var correo = leerVariable(entorno, 'ADMIN_CORREO').toLowerCase();
    var contrasena = leerVariable(entorno, 'ADMIN_CONTRASENA');
    var primerNombre = leerVariable(entorno, 'ADMIN_PRIMER_NOMBRE');
    var primerApellido = leerVariable(entorno, 'ADMIN_PRIMER_APELLIDO');
    if (!FORMATO_CORREO.test(correo)) {
        throw new ErrorSemillaAdministrador('ADMIN_CORREO no tiene un formato de correo válido.');
    }
    validarNombre('ADMIN_PRIMER_NOMBRE', primerNombre);
    validarNombre('ADMIN_PRIMER_APELLIDO', primerApellido);
    var incumplimientos = (0, politica_contrasena_js_1.validarContrasena)(contrasena, {
        correo: correo,
        nombres: [primerNombre, primerApellido],
    });
    if (incumplimientos.length > 0) {
        throw new ErrorSemillaAdministrador("ADMIN_CONTRASENA no cumple la pol\u00EDtica: ".concat(describirIncumplimientos(incumplimientos), "."));
    }
    return { correo: correo, contrasena: contrasena, primerNombre: primerNombre, primerApellido: primerApellido };
}
/**
 * Crea el rol ADMIN (si no existe) y el usuario administrador en una sola
 * transacción. Si el correo ya existe, falla sin escribir nada.
 */
function ejecutarSemillaAdministrador(prisma, datos) {
    return __awaiter(this, void 0, void 0, function () {
        var clave;
        var _this = this;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (0, argon2_1.hash)(datos.contrasena, PARAMETROS_ARGON2ID)];
                case 1:
                    clave = _a.sent();
                    return [2 /*return*/, prisma.$transaction(function (tx) { return __awaiter(_this, void 0, void 0, function () {
                            var usuarioExistente, rol, rolCreado, usuario;
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0: return [4 /*yield*/, tx.usuarios.findFirst({
                                            where: { email: { equals: datos.correo, mode: 'insensitive' } },
                                            select: { id: true },
                                        })];
                                    case 1:
                                        usuarioExistente = _a.sent();
                                        if (usuarioExistente) {
                                            throw new ErrorSemillaAdministrador("Ya existe un usuario con el correo ".concat(datos.correo, "; no se modific\u00F3 nada."));
                                        }
                                        return [4 /*yield*/, tx.roles.findFirst({
                                                where: { nombre: exports.NOMBRE_ROL_ADMIN },
                                                select: { id: true },
                                            })];
                                    case 2:
                                        rol = _a.sent();
                                        rolCreado = rol === null;
                                        if (!(rol === null)) return [3 /*break*/, 4];
                                        return [4 /*yield*/, tx.roles.create({
                                                data: { nombre: exports.NOMBRE_ROL_ADMIN },
                                                select: { id: true },
                                            })];
                                    case 3:
                                        rol = _a.sent();
                                        _a.label = 4;
                                    case 4: return [4 /*yield*/, tx.usuarios.create({
                                            data: {
                                                primer_nombre: datos.primerNombre,
                                                primer_apellido: datos.primerApellido,
                                                email: datos.correo,
                                                clave: clave,
                                                esta_activo: true,
                                                debe_cambiar_contrasena: true,
                                                roles_usuario: { create: { role_id: rol.id } },
                                            },
                                            select: { id: true },
                                        })];
                                    case 5:
                                        usuario = _a.sent();
                                        return [2 /*return*/, {
                                                usuarioId: usuario.id,
                                                correo: datos.correo,
                                                rolCreado: rolCreado,
                                            }];
                                }
                            });
                        }); })];
            }
        });
    });
}
