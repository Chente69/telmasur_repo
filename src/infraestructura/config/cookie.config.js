"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cookieSettings = void 0;
exports.cookieSettings = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
};
