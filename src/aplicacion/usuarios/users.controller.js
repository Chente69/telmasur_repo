"use strict";
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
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
exports.UsersController = void 0;
var common_1 = require("@nestjs/common");
var auth_guard_js_1 = require("../auth/auth.guard.js");
var role_guard_js_1 = require("../auth/role.guard.js");
var roles_decorator_js_1 = require("../auth/roles.decorator.js");
var UsersController = function () {
    var _classDecorators = [(0, common_1.Controller)('usuarios'), (0, common_1.UseGuards)(auth_guard_js_1.AuthGuard, role_guard_js_1.RoleGuard), (0, roles_decorator_js_1.Roles)('ADMIN')];
    var _classDescriptor;
    var _classExtraInitializers = [];
    var _classThis;
    var _instanceExtraInitializers = [];
    var _listarUsuarios_decorators;
    var _obtenerUsuario_decorators;
    var _crearUsuario_decorators;
    var _actualizarUsuario_decorators;
    var _eliminarUsuario_decorators;
    var _asignarRoles_decorators;
    var _agregarRol_decorators;
    var _quitarRol_decorators;
    var UsersController = _classThis = /** @class */ (function () {
        function UsersController_1(usersService) {
            this.usersService = (__runInitializers(this, _instanceExtraInitializers), usersService);
        }
        UsersController_1.prototype.listarUsuarios = function (pagina, porPagina, buscar) {
            return __awaiter(this, void 0, void 0, function () {
                var paginaNum, porPaginaNum;
                return __generator(this, function (_a) {
                    paginaNum = pagina ? Number(pagina) : 1;
                    porPaginaNum = porPagina ? Number(porPagina) : 20;
                    return [2 /*return*/, this.usersService.listarUsuarios(paginaNum, porPaginaNum, buscar)];
                });
            });
        };
        UsersController_1.prototype.obtenerUsuario = function (id) {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    return [2 /*return*/, this.usersService.obtenerUsuario(Number(id))];
                });
            });
        };
        UsersController_1.prototype.crearUsuario = function (createDto) {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    return [2 /*return*/, this.usersService.crearUsuario(createDto)];
                });
            });
        };
        UsersController_1.prototype.actualizarUsuario = function (id, updateDto) {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    return [2 /*return*/, this.usersService.actualizarUsuario(Number(id), updateDto)];
                });
            });
        };
        UsersController_1.prototype.eliminarUsuario = function (id, req) {
            return __awaiter(this, void 0, void 0, function () {
                var _a;
                return __generator(this, function (_b) {
                    if (Number(id) === ((_a = req.user) === null || _a === void 0 ? void 0 : _a.id)) {
                        throw new common_1.ForbiddenException('No se puede eliminar su propio usuario');
                    }
                    return [2 /*return*/, this.usersService.eliminarUsuario(Number(id))];
                });
            });
        };
        UsersController_1.prototype.asignarRoles = function (req, rolIds) {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    return [2 /*return*/, this.usersService.asignarRoles(req.user.id, rolIds)];
                });
            });
        };
        UsersController_1.prototype.agregarRol = function (req, rolId) {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    return [2 /*return*/, this.usersService.agregarRol(req.user.id, Number(rolId))];
                });
            });
        };
        UsersController_1.prototype.quitarRol = function (req, rolId) {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    return [2 /*return*/, this.usersService.quitarRol(req.user.id, Number(rolId))];
                });
            });
        };
        return UsersController_1;
    }());
    __setFunctionName(_classThis, "UsersController");
    (function () {
        var _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        _listarUsuarios_decorators = [(0, common_1.Get)(), (0, common_1.HttpCode)(common_1.HttpStatus.OK)];
        _obtenerUsuario_decorators = [(0, common_1.Get)(':id'), (0, common_1.HttpCode)(common_1.HttpStatus.OK)];
        _crearUsuario_decorators = [(0, common_1.Post)(), (0, common_1.HttpCode)(common_1.HttpStatus.CREATED)];
        _actualizarUsuario_decorators = [(0, common_1.Put)(':id'), (0, common_1.HttpCode)(common_1.HttpStatus.OK)];
        _eliminarUsuario_decorators = [(0, common_1.Delete)(':id'), (0, common_1.HttpCode)(common_1.HttpStatus.OK)];
        _asignarRoles_decorators = [(0, common_1.Put)('roles'), (0, common_1.HttpCode)(common_1.HttpStatus.OK)];
        _agregarRol_decorators = [(0, common_1.Post)('roles/:rol_id'), (0, common_1.HttpCode)(common_1.HttpStatus.OK)];
        _quitarRol_decorators = [(0, common_1.Delete)('roles/:rol_id'), (0, common_1.HttpCode)(common_1.HttpStatus.OK)];
        __esDecorate(_classThis, null, _listarUsuarios_decorators, { kind: "method", name: "listarUsuarios", static: false, private: false, access: { has: function (obj) { return "listarUsuarios" in obj; }, get: function (obj) { return obj.listarUsuarios; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _obtenerUsuario_decorators, { kind: "method", name: "obtenerUsuario", static: false, private: false, access: { has: function (obj) { return "obtenerUsuario" in obj; }, get: function (obj) { return obj.obtenerUsuario; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _crearUsuario_decorators, { kind: "method", name: "crearUsuario", static: false, private: false, access: { has: function (obj) { return "crearUsuario" in obj; }, get: function (obj) { return obj.crearUsuario; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _actualizarUsuario_decorators, { kind: "method", name: "actualizarUsuario", static: false, private: false, access: { has: function (obj) { return "actualizarUsuario" in obj; }, get: function (obj) { return obj.actualizarUsuario; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _eliminarUsuario_decorators, { kind: "method", name: "eliminarUsuario", static: false, private: false, access: { has: function (obj) { return "eliminarUsuario" in obj; }, get: function (obj) { return obj.eliminarUsuario; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _asignarRoles_decorators, { kind: "method", name: "asignarRoles", static: false, private: false, access: { has: function (obj) { return "asignarRoles" in obj; }, get: function (obj) { return obj.asignarRoles; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _agregarRol_decorators, { kind: "method", name: "agregarRol", static: false, private: false, access: { has: function (obj) { return "agregarRol" in obj; }, get: function (obj) { return obj.agregarRol; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(_classThis, null, _quitarRol_decorators, { kind: "method", name: "quitarRol", static: false, private: false, access: { has: function (obj) { return "quitarRol" in obj; }, get: function (obj) { return obj.quitarRol; } }, metadata: _metadata }, null, _instanceExtraInitializers);
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        UsersController = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return UsersController = _classThis;
}();
exports.UsersController = UsersController;
