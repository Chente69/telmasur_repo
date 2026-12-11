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
exports.UsersService = void 0;
var common_1 = require("@nestjs/common");
var argon2_1 = require("@node-rs/argon2");
var UsersService = function () {
    var _classDecorators = [(0, common_1.Injectable)()];
    var _classDescriptor;
    var _classExtraInitializers = [];
    var _classThis;
    var UsersService = _classThis = /** @class */ (function () {
        function UsersService_1(prisma) {
            this.prisma = prisma;
        }
        UsersService_1.prototype.obtenerPerfil = function (usuarioId) {
            return __awaiter(this, void 0, void 0, function () {
                var user;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.prisma.usuarios.findUnique({
                                where: { id: usuarioId },
                                include: { roles_usuario: { include: { roles: true } } },
                            })];
                        case 1:
                            user = _a.sent();
                            if (!user) {
                                throw new common_1.UnauthorizedException('Usuario no encontrado');
                            }
                            if (user.debe_cambiar_contrasena) {
                                throw new common_1.UnauthorizedException('El usuario debe cambiar su contraseA?a antes de acceder al perfil');
                            }
                            return [2 /*return*/, {
                                    id: user.id,
                                    primerNombre: user.primer_nombre,
                                    SegundoNombre: user.segundo_nombre,
                                    primerApellido: user.primer_apellido,
                                    segundoApellido: user.segundo_apellido,
                                    email: user.email,
                                    esActivo: user.esta_activo,
                                    debeCambiarContrasena: user.debe_cambiar_contrasena,
                                    roles: user.roles_usuario.map(function (ru) { var _a; return (_a = ru.roles) === null || _a === void 0 ? void 0 : _a.nombre; }).filter(Boolean),
                                }];
                    }
                });
            });
        };
        UsersService_1.prototype.cambiarPassword = function (usuarioId, oldPassword, newPassword) {
            return __awaiter(this, void 0, void 0, function () {
                var user, passwordValida, claveHash;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.prisma.usuarios.findUnique({ where: { id: usuarioId } })];
                        case 1:
                            user = _a.sent();
                            if (!user)
                                throw new common_1.UnauthorizedException('Usuario no encontrado');
                            return [4 /*yield*/, this.validarClave(oldPassword, user.clave)];
                        case 2:
                            passwordValida = _a.sent();
                            if (!passwordValida)
                                throw new common_1.UnauthorizedException('La contraseA?a actual es incorrecta');
                            return [4 /*yield*/, (0, argon2_1.hash)(newPassword)];
                        case 3:
                            claveHash = _a.sent();
                            return [4 /*yield*/, this.prisma.usuarios.update({
                                    where: { id: usuarioId },
                                    data: { clave: claveHash, debe_cambiar_contrasena: false },
                                })];
                        case 4:
                            _a.sent();
                            return [2 /*return*/, { mensaje: 'ContraseA?a actualizada exitosamente' }];
                    }
                });
            });
        };
        UsersService_1.prototype.asignarRoles = function (usuarioId, rolIds) {
            return __awaiter(this, void 0, void 0, function () {
                var roles;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.prisma.roles.findMany({ where: { id: { in: rolIds } } })];
                        case 1:
                            roles = _a.sent();
                            if (roles.length !== rolIds.length) {
                                throw new common_1.UnauthorizedException('Uno o mA?s roles no existen');
                            }
                            return [4 /*yield*/, this.prisma.roles_usuario.deleteMany({ where: { usuario_id: usuarioId } })];
                        case 2:
                            _a.sent();
                            if (!(rolIds.length > 0)) return [3 /*break*/, 4];
                            return [4 /*yield*/, this.prisma.roles_usuario.createMany({
                                    data: rolIds.map(function (roleId) { return ({ usuario_id: usuarioId, role_id: roleId }); }),
                                })];
                        case 3:
                            _a.sent();
                            _a.label = 4;
                        case 4: return [2 /*return*/, this.prisma.roles_usuario.findMany({
                                where: { usuario_id: usuarioId },
                                include: { roles: true },
                            })];
                    }
                });
            });
        };
        UsersService_1.prototype.agregarRol = function (usuarioId, rolId) {
            return __awaiter(this, void 0, void 0, function () {
                var role, alreadyHas;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.prisma.roles.findUnique({ where: { id: rolId } })];
                        case 1:
                            role = _a.sent();
                            if (!role)
                                throw new common_1.UnauthorizedException('Rol no existe');
                            return [4 /*yield*/, this.prisma.roles_usuario.findFirst({
                                    where: { usuario_id: usuarioId, role_id: rolId },
                                })];
                        case 2:
                            alreadyHas = _a.sent();
                            if (alreadyHas)
                                return [2 /*return*/, { mensaje: 'El usuario ya tiene este rol' }];
                            return [4 /*yield*/, this.prisma.roles_usuario.create({ data: { usuario_id: usuarioId, role_id: rolId } })];
                        case 3:
                            _a.sent();
                            return [2 /*return*/, { mensaje: 'Rol asignado exitosamente' }];
                    }
                });
            });
        };
        UsersService_1.prototype.quitarRol = function (usuarioId, rolId) {
            return __awaiter(this, void 0, void 0, function () {
                var tieneRol;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.prisma.roles_usuario.findFirst({
                                where: { usuario_id: usuarioId, role_id: rolId },
                            })];
                        case 1:
                            tieneRol = _a.sent();
                            if (!tieneRol)
                                throw new common_1.UnauthorizedException('El usuario no tiene este rol');
                            return [4 /*yield*/, this.prisma.roles_usuario.delete({
                                    where: { usuario_id_role_id: { usuario_id: usuarioId, role_id: rolId } },
                                })];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, { mensaje: 'Rol quitado exitosamente' }];
                    }
                });
            });
        };
        UsersService_1.prototype.listarUsuarios = function () {
            return __awaiter(this, arguments, void 0, function (pagina, porPagina, buscar) {
                var where, skip, _a, data, total;
                if (pagina === void 0) { pagina = 1; }
                if (porPagina === void 0) { porPagina = 20; }
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0:
                            where = { esta_activo: true };
                            if (buscar) {
                                where.OR = [
                                    { primer_nombre: { contains: buscar } },
                                    { segundo_nombre: { contains: buscar } },
                                    { primer_apellido: { contains: buscar } },
                                    { segundo_apellido: { contains: buscar } },
                                    { email: { contains: buscar } },
                                ];
                            }
                            skip = (pagina - 1) * porPagina;
                            return [4 /*yield*/, Promise.all([
                                    this.prisma.usuarios.findMany({
                                        where: where,
                                        select: {
                                            id: true,
                                            primer_nombre: true,
                                            segundo_nombre: true,
                                            primer_apellido: true,
                                            segundo_apellido: true,
                                            email: true,
                                            esta_activo: true,
                                            debe_cambiar_contrasena: true,
                                        },
                                        skip: skip,
                                        take: porPagina,
                                        orderBy: { email: 'asc' },
                                    }),
                                    this.prisma.usuarios.count({ where: where }),
                                ])];
                        case 1:
                            _a = _b.sent(), data = _a[0], total = _a[1];
                            return [2 /*return*/, {
                                    data: data,
                                    meta: { total: total, pagina: pagina, porPagina: porPagina, totalPages: Math.ceil(total / porPagina) },
                                }];
                    }
                });
            });
        };
        UsersService_1.prototype.obtenerUsuario = function (id) {
            return __awaiter(this, void 0, void 0, function () {
                var user;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.prisma.usuarios.findUnique({
                                where: { id: id },
                                include: { roles_usuario: { include: { roles: true } } },
                            })];
                        case 1:
                            user = _a.sent();
                            if (!user)
                                throw new common_1.UnauthorizedException('Usuario no encontrado');
                            return [2 /*return*/, {
                                    id: user.id,
                                    primerNombre: user.primer_nombre,
                                    SegundoNombre: user.segundo_nombre,
                                    primerApellido: user.primer_apellido,
                                    segundoApellido: user.segundo_apellido,
                                    email: user.email,
                                    estaActivo: user.esta_activo,
                                    debeCambiarContrasena: user.debe_cambiar_contrasena,
                                    roles: user.roles_usuario.map(function (ru) { var _a; return (_a = ru.roles) === null || _a === void 0 ? void 0 : _a.nombre; }).filter(Boolean),
                                }];
                    }
                });
            });
        };
        UsersService_1.prototype.crearUsuario = function (createDto) {
            return __awaiter(this, void 0, void 0, function () {
                var emailExistente, rolIds, rolesValidos, claveHash, usuario;
                var _a, _b, _c;
                return __generator(this, function (_d) {
                    switch (_d.label) {
                        case 0: return [4 /*yield*/, this.prisma.usuarios.findFirst({ where: { email: createDto.email } })];
                        case 1:
                            emailExistente = _d.sent();
                            if (emailExistente)
                                throw new common_1.UnauthorizedException('El email ya estA? registrado');
                            rolIds = (_a = createDto.rolIds) !== null && _a !== void 0 ? _a : [];
                            if (!(rolIds.length > 0)) return [3 /*break*/, 3];
                            return [4 /*yield*/, this.prisma.roles.findMany({ where: { id: { in: rolIds } } })];
                        case 2:
                            rolesValidos = _d.sent();
                            if (rolesValidos.length !== rolIds.length) {
                                throw new common_1.UnauthorizedException('Uno o mA?s roles no existen');
                            }
                            _d.label = 3;
                        case 3: return [4 /*yield*/, (0, argon2_1.hash)(createDto.clave)];
                        case 4:
                            claveHash = _d.sent();
                            return [4 /*yield*/, this.prisma.usuarios.create({
                                    data: {
                                        primer_nombre: createDto.primerNombre,
                                        segundo_nombre: (_b = createDto.segundoNombre) !== null && _b !== void 0 ? _b : null,
                                        primer_apellido: createDto.primerApellido,
                                        segundo_apellido: (_c = createDto.segundoApellido) !== null && _c !== void 0 ? _c : null,
                                        email: createDto.email,
                                        clave: claveHash,
                                        esta_activo: true,
                                        debe_cambiar_contrasena: true,
                                    },
                                })];
                        case 5:
                            usuario = _d.sent();
                            if (!(rolIds.length > 0)) return [3 /*break*/, 7];
                            return [4 /*yield*/, this.prisma.roles_usuario.createMany({
                                    data: rolIds.map(function (roleId) { return ({ usuario_id: usuario.id, role_id: roleId }); }),
                                })];
                        case 6:
                            _d.sent();
                            _d.label = 7;
                        case 7: return [2 /*return*/, {
                                id: usuario.id,
                                mensaje: 'Usuario creado exitosamente. Se requiere cambio de contraseA?a inicial.',
                                debeCambiarContrasena: true,
                            }];
                    }
                });
            });
        };
        UsersService_1.prototype.actualizarUsuario = function (id, updateDto) {
            return __awaiter(this, void 0, void 0, function () {
                var usuarioExistente, datosActualizacion, emailExistente, _a, usuario;
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0: return [4 /*yield*/, this.prisma.usuarios.findUnique({ where: { id: id } })];
                        case 1:
                            usuarioExistente = _b.sent();
                            if (!usuarioExistente)
                                throw new common_1.UnauthorizedException('Usuario no encontrado');
                            datosActualizacion = {};
                            if (updateDto.primerNombre !== undefined)
                                datosActualizacion.primer_nombre = updateDto.primerNombre;
                            if (updateDto.segundoNombre !== undefined)
                                datosActualizacion.segundo_nombre = updateDto.segundoNombre;
                            if (updateDto.primerApellido !== undefined)
                                datosActualizacion.primer_apellido = updateDto.primerApellido;
                            if (updateDto.segundoApellido !== undefined)
                                datosActualizacion.segundo_apellido = updateDto.segundoApellido;
                            if (!(updateDto.email !== undefined)) return [3 /*break*/, 3];
                            return [4 /*yield*/, this.prisma.usuarios.findFirst({
                                    where: { email: updateDto.email, NOT: { id: id } },
                                })];
                        case 2:
                            emailExistente = _b.sent();
                            if (emailExistente)
                                throw new common_1.UnauthorizedException('El email ya estA? registrado por otro usuario');
                            datosActualizacion.email = updateDto.email;
                            _b.label = 3;
                        case 3:
                            if (!(updateDto.clave !== undefined)) return [3 /*break*/, 5];
                            _a = datosActualizacion;
                            return [4 /*yield*/, (0, argon2_1.hash)(updateDto.clave)];
                        case 4:
                            _a.clave = _b.sent();
                            _b.label = 5;
                        case 5:
                            if (updateDto.estaActivo !== undefined)
                                datosActualizacion.esta_activo = updateDto.estaActivo;
                            return [4 /*yield*/, this.prisma.usuarios.update({ where: { id: id }, data: datosActualizacion })];
                        case 6:
                            usuario = _b.sent();
                            return [2 /*return*/, { id: usuario.id, mensaje: 'Usuario actualizado exitosamente' }];
                    }
                });
            });
        };
        UsersService_1.prototype.eliminarUsuario = function (id) {
            return __awaiter(this, void 0, void 0, function () {
                var usuario;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.prisma.usuarios.findUnique({ where: { id: id } })];
                        case 1:
                            usuario = _a.sent();
                            if (!usuario)
                                throw new common_1.UnauthorizedException('Usuario no encontrado');
                            return [4 /*yield*/, this.prisma.usuarios.delete({ where: { id: id } })];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, { mensaje: 'Usuario eliminado exitosamente' }];
                    }
                });
            });
        };
        UsersService_1.prototype.validarClave = function (password, hashAlmacenado) {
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
        return UsersService_1;
    }());
    __setFunctionName(_classThis, "UsersService");
    (function () {
        var _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        UsersService = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return UsersService = _classThis;
}();
exports.UsersService = UsersService;
