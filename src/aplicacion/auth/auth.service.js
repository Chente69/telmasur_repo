"use strict";
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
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
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
var common_1 = require("@nestjs/common");
var node_crypto_1 = require("node:crypto");
var jose_1 = require("jose");
var argon2_1 = require("@node-rs/argon2");
var AuthService = function () {
    var _classDecorators = [(0, common_1.Injectable)()];
    var _classDescriptor;
    var _classExtraInitializers = [];
    var _classThis;
    var AuthService = _classThis = /** @class */ (function () {
        function AuthService_1(prisma) {
            this.prisma = prisma;
        }
        AuthService_1.prototype.login = function (loginDto) {
            return __awaiter(this, void 0, void 0, function () {
                var email, password, user, passwordValida, accessToken, refreshToken;
                var _a, _b, _c;
                return __generator(this, function (_d) {
                    switch (_d.label) {
                        case 0:
                            email = loginDto.email, password = loginDto.password;
                            return [4 /*yield*/, this.prisma.usuarios.findUnique({
                                    where: { email: email },
                                    include: { roles_usuario: { include: { roles: true } } },
                                })];
                        case 1:
                            user = _d.sent();
                            if (!user) {
                                throw new common_1.UnauthorizedException('Credenciales inválidas');
                            }
                            return [4 /*yield*/, this.validarClave(password, user.clave)];
                        case 2:
                            passwordValida = _d.sent();
                            if (!passwordValida) {
                                throw new common_1.UnauthorizedException('Credenciales inválidas');
                            }
                            if (!user.esta_activo) {
                                throw new common_1.UnauthorizedException('Cuenta desactivada');
                            }
                            return [4 /*yield*/, this.generarAcceso(user.id, user.email)];
                        case 3:
                            accessToken = _d.sent();
                            return [4 /*yield*/, this.generarRefreshToken(user.id)];
                        case 4:
                            refreshToken = _d.sent();
                            return [2 /*return*/, {
                                    accessToken: accessToken,
                                    refreshToken: refreshToken,
                                    user: {
                                        id: user.id,
                                        email: user.email,
                                        role: (_c = (_b = (_a = user.roles_usuario) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.roles) === null || _c === void 0 ? void 0 : _c.nombre,
                                    },
                                }];
                    }
                });
            });
        };
        AuthService_1.prototype.iniciarSesion = function (credenciales) {
            return __awaiter(this, void 0, void 0, function () {
                var correo, contrasena, user, passwordValida, accessToken, refreshToken, csrf, sesion;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            correo = credenciales.correo, contrasena = credenciales.contrasena;
                            return [4 /*yield*/, this.prisma.usuarios.findUnique({
                                    where: { email: correo },
                                    include: { roles_usuario: { include: { roles: true } } },
                                })];
                        case 1:
                            user = _a.sent();
                            if (!user) {
                                throw new common_1.UnauthorizedException('Credenciales inválidas');
                            }
                            return [4 /*yield*/, this.validarClave(contrasena, user.clave)];
                        case 2:
                            passwordValida = _a.sent();
                            if (!passwordValida) {
                                throw new common_1.UnauthorizedException('Credenciales inválidas');
                            }
                            if (!user.esta_activo) {
                                throw new common_1.UnauthorizedException('Cuenta desactivada');
                            }
                            return [4 /*yield*/, this.generarAcceso(user.id, user.email)];
                        case 3:
                            accessToken = _a.sent();
                            return [4 /*yield*/, this.generarRefreshToken(user.id)];
                        case 4:
                            refreshToken = _a.sent();
                            csrf = (0, node_crypto_1.randomUUID)();
                            sesion = {
                                token_acceso: accessToken,
                                tipo_token: 'Bearer',
                                expira_en: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
                                csrf_token: csrf,
                                usuario: {
                                    id: user.id,
                                    correo: user.email,
                                    primer_nombre: user.primer_nombre,
                                    segundo_nombre: user.segundo_nombre,
                                    primer_apellido: user.primer_apellido,
                                    segundo_apellido: user.segundo_apellido,
                                    esta_activo: user.esta_activo,
                                    debe_cambiar_contrasena: user.debe_cambiar_contrasena,
                                    roles: user.roles_usuario.map(function (ru) { var _a; return (_a = ru.roles) === null || _a === void 0 ? void 0 : _a.nombre; }).filter(Boolean),
                                },
                            };
                            return [2 /*return*/, sesion];
                    }
                });
            });
        };
        AuthService_1.prototype.renovarSesion = function (csrfToken, refreshToken) {
            return __awaiter(this, void 0, void 0, function () {
                var token, payload, secreto, _a, usuarioId, familiaId, tokenHash, newRefreshToken, accessToken;
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0:
                            // Validar CSRF token
                            if (!csrfToken) {
                                throw new common_1.UnauthorizedException('Token CSRF inválido');
                            }
                            token = refreshToken || this.obtenerRefreshTokenDeCookie();
                            if (!token) {
                                throw new common_1.UnauthorizedException('No hay token de refresco activo');
                            }
                            _b.label = 1;
                        case 1:
                            _b.trys.push([1, 3, , 4]);
                            secreto = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod');
                            return [4 /*yield*/, (0, jose_1.jwtVerify)(token, secreto)];
                        case 2:
                            payload = _b.sent();
                            return [3 /*break*/, 4];
                        case 3:
                            _a = _b.sent();
                            throw new common_1.UnauthorizedException('Token de refresco inválido');
                        case 4:
                            usuarioId = payload.sub;
                            familiaId = payload.familia_id;
                            if (!usuarioId) {
                                throw new common_1.UnauthorizedException('Token de refresco inválido');
                            }
                            tokenHash = this.hashToken(token);
                            return [4 /*yield*/, this.prisma.tokens_renovacion.updateMany({
                                    where: {
                                        token_hash: tokenHash,
                                        familia_id: String(familiaId),
                                        consumido_en: null,
                                        revocado_en: null,
                                    },
                                    data: { consumido_en: new Date(), motivo_revocacion: 'Renovación' },
                                })];
                        case 5:
                            _b.sent();
                            return [4 /*yield*/, this.generarRefreshToken(Number(usuarioId), String(familiaId))];
                        case 6:
                            newRefreshToken = _b.sent();
                            return [4 /*yield*/, this.generarAcceso(Number(usuarioId), '')];
                        case 7:
                            accessToken = _b.sent();
                            return [2 /*return*/, {
                                    token_acceso: accessToken,
                                }];
                    }
                });
            });
        };
        AuthService_1.prototype.cerrarSesion = function (csrfToken, refreshToken) {
            return __awaiter(this, void 0, void 0, function () {
                var token, tokenHash, familiaId, secreto, payload, _a;
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0:
                            token = refreshToken || this.obtenerRefreshTokenDeCookie();
                            if (!token) return [3 /*break*/, 6];
                            tokenHash = this.hashToken(token);
                            familiaId = void 0;
                            _b.label = 1;
                        case 1:
                            _b.trys.push([1, 3, , 4]);
                            secreto = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod');
                            return [4 /*yield*/, (0, jose_1.jwtVerify)(token, secreto)];
                        case 2:
                            payload = _b.sent();
                            familiaId = payload.familia_id || 'familia-id-desconocida';
                            return [3 /*break*/, 4];
                        case 3:
                            _a = _b.sent();
                            familiaId = 'familia-id-desconocida';
                            return [3 /*break*/, 4];
                        case 4: return [4 /*yield*/, this.prisma.tokens_renovacion.updateMany({
                                where: {
                                    token_hash: tokenHash,
                                    familia_id: String(familiaId),
                                    consumido_en: null,
                                    revocado_en: null,
                                },
                                data: { consumido_en: new Date(), motivo_revocacion: 'Cierre de sesión' },
                            })];
                        case 5:
                            _b.sent();
                            _b.label = 6;
                        case 6: 
                        // También limpiar el token del cliente (esto es del lado del servidor)
                        // El cliente debe borrar las cookies csrf_token y renovacion
                        return [2 /*return*/];
                    }
                });
            });
        };
        AuthService_1.prototype.obtenerRefreshTokenDeCookie = function () {
            // En un entorno real, leería de las cookies de la request
            // Por ahora retornamos null - esto requiere integración con Fastify cookies
            return null;
        };
        AuthService_1.prototype.validarClave = function (password, hashAlmacenado) {
            return __awaiter(this, void 0, void 0, function () {
                var _a;
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0:
                            _b.trys.push([0, 2, , 3]);
                            return [4 /*yield*/, (0, argon2_1.verify)(hashAlmacenado, password)];
                        case 1: return [2 /*return*/, _b.sent()];
                        case 2:
                            _a = _b.sent();
                            return [2 /*return*/, false];
                        case 3: return [2 /*return*/];
                    }
                });
            });
        };
        AuthService_1.prototype.generarAcceso = function (usuarioId, email) {
            return __awaiter(this, void 0, void 0, function () {
                var secreto;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            secreto = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod');
                            return [4 /*yield*/, new jose_1.SignJWT({
                                    sub: usuarioId.toString(),
                                    email: email,
                                    tipo: 'acceso',
                                })
                                    .setProtectedHeader({ alg: 'HS256' })
                                    .setIssuedAt()
                                    .setExpirationTime('15m')
                                    .sign(secreto)];
                        case 1: return [2 /*return*/, _a.sent()];
                    }
                });
            });
        };
        AuthService_1.prototype.generarRefreshToken = function (usuarioId, familiaId) {
            return __awaiter(this, void 0, void 0, function () {
                var secreto, familia, token, hashToken;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            secreto = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod');
                            familia = familiaId || (0, node_crypto_1.randomUUID)();
                            return [4 /*yield*/, new jose_1.SignJWT({
                                    sub: usuarioId.toString(),
                                    familia_id: familia,
                                    tipo: 'refresh',
                                })
                                    .setProtectedHeader({ alg: 'HS256' })
                                    .setIssuedAt()
                                    .setExpirationTime('30d')
                                    .sign(secreto)];
                        case 1:
                            token = _a.sent();
                            hashToken = this.hashToken(token);
                            return [4 /*yield*/, this.prisma.tokens_renovacion.create({
                                    data: {
                                        usuario_id: usuarioId,
                                        familia_id: familia,
                                        token_hash: hashToken,
                                        expira_en: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                                    },
                                })];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, token];
                    }
                });
            });
        };
        AuthService_1.prototype.hashToken = function (token) {
            var buf = (0, node_crypto_1.createHash)('sha256').update(token).digest();
            return buf.toString('hex');
        };
        return AuthService_1;
    }());
    __setFunctionName(_classThis, "AuthService");
    (function () {
        var _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        AuthService = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return AuthService = _classThis;
}();
exports.AuthService = AuthService;
